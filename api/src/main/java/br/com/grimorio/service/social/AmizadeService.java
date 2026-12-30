package br.com.grimorio.service.social;

import br.com.grimorio.model.Amizade;
import br.com.grimorio.model.Bloqueio;
import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.MensagemChat;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.AmizadeRepo;
import br.com.grimorio.repo.BloqueioRepo;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.MensagemChatRepo;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.CorteDeTexto;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class AmizadeService {
    public static final int TEXTO_MAX = 2000;
    public static final int NOTA_MAX = 300;
    public static final Duration PRAZO_DE_EDICAO = Duration.ofMinutes(15);
    private static final int PARECIDOS = 3;
    private static final int POR_PAGINA = 50;
    private static final Duration GUARDA = Duration.ofDays(365);
    private static final String ERRO_CONTA = "não achei essa conta";

    private final AmizadeRepo amizades;
    private final BloqueioRepo bloqueios;
    private final MensagemChatRepo mensagens;
    private final UsuarioRepo usuarios;
    private final PerfilService perfis;
    private final Notificador avisos;
    private final ContaEventos eventos;
    private final CampanhaRepo campanhas;
    private final MembroRepo membros;
    private final AtomicLong ultimaLimpeza = new AtomicLong();

    public AmizadeService(AmizadeRepo amizades, BloqueioRepo bloqueios, MensagemChatRepo mensagens, UsuarioRepo usuarios,
                          PerfilService perfis, Notificador avisos, ContaEventos eventos, CampanhaRepo campanhas,
                          MembroRepo membros) {
        this.campanhas = campanhas;
        this.membros = membros;
        this.amizades = amizades;
        this.bloqueios = bloqueios;
        this.mensagens = mensagens;
        this.usuarios = usuarios;
        this.perfis = perfis;
        this.avisos = avisos;
        this.eventos = eventos;
    }

    /* ---------- LISTA ---------- */

    @Transactional(readOnly = true)
    public Map<String, Object> lista(Long eu) {
        List<Amizade> todas = amizades.deQuem(eu);
        Map<Long, Usuario> contas = new HashMap<>();
        List<Long> ids = new ArrayList<>(todas.stream().map(a -> a.outro(eu)).toList());
        List<Bloqueio> meusBloqueios = bloqueios.findByQuemIdOrderByCriadoEmDesc(eu);
        ids.addAll(meusBloqueios.stream().map(Bloqueio::getAlvoId).toList());
        usuarios.findAllById(ids).forEach(u -> contas.put(u.getId(), u));
        Map<Long, Long> naoLidas = new HashMap<>();
        for (Object[] r : mensagens.naoLidasPorAutor(eu)) naoLidas.put((Long) r[0], (Long) r[1]);

        List<Map<String, Object>> amigos = new ArrayList<>();
        List<Map<String, Object>> recebidos = new ArrayList<>();
        List<Map<String, Object>> enviados = new ArrayList<>();
        for (Amizade a : todas) {
            Usuario u = contas.get(a.outro(eu));
            if (u == null || !u.isAtivo()) continue;
            Map<String, Object> m = PerfilService.cartao(u);
            if (a.aceita()) {
                m.put("naoLidas", naoLidas.getOrDefault(u.getId(), 0L));
                m.put("online", eventos.conectado(u.getId()));
                amigos.add(m);
            } else if (Objects.equals(a.getParaId(), eu)) {
                m.put("em", a.getCriadoEm().toEpochMilli());
                if (a.getNota() != null) m.put("nota", a.getNota());
                recebidos.add(m);
            } else {
                enviados.add(m);
            }
        }
        java.text.Collator pt = java.text.Collator.getInstance(java.util.Locale.of("pt", "BR"));
        amigos.sort((x, y) -> pt.compare(String.valueOf(x.get("nome")), String.valueOf(y.get("nome"))));
        List<Map<String, Object>> bloqueados = new ArrayList<>();
        for (Bloqueio b : meusBloqueios) {
            Usuario u = contas.get(b.getAlvoId());
            if (u != null) bloqueados.add(PerfilService.cartao(u));
        }
        List<Map<String, Object>> conversas = new ArrayList<>();
        java.util.Set<Long> conhecidos = new java.util.HashSet<>(todas.stream().filter(Amizade::aceita).map(a -> a.outro(eu)).toList());
        List<Long> outros = mensagens.comQuemConversei(eu).stream().filter(o -> !conhecidos.contains(o) && !Objects.equals(o, eu)).toList();
        for (Usuario u : usuarios.findAllById(outros)) {
            boolean comAdmin = perfis.falaComAdmin(eu, u.getId());
            if (!u.isAtivo() || (!comAdmin && bloqueios.algumEntre(eu, u.getId()))) continue;
            Map<String, Object> m = PerfilService.cartao(u);
            m.put("naoLidas", naoLidas.getOrDefault(u.getId(), 0L));
            m.put("podeEscrever", comAdmin || perfis.dividemMesa(eu, u.getId()));
            conversas.add(m);
        }
        conversas.sort((x, y) -> pt.compare(String.valueOf(x.get("nome")), String.valueOf(y.get("nome"))));
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("amigos", amigos);
        r.put("outras", conversas);
        r.put("recebidos", recebidos);
        r.put("enviados", enviados);
        r.put("bloqueados", bloqueados);
        return r;
    }

    /* ---------- PEDIDOS ---------- */

    @Transactional(readOnly = true)
    public List<Map<String, Object>> busca(Long eu, String q) {
        String t = q == null ? "" : q.strip().toLowerCase();
        if (t.length() < 3 || t.length() > 40) return List.of();
        String limpo = t.replaceAll("[^a-z0-9._-]", "");
        if (limpo.length() < 3) return List.of();
        String like = limpo.replace("_", "\\_");
        String comeco = limpo.substring(0, 3).replace("_", "\\_");
        Map<Long, Usuario> achados = new LinkedHashMap<>();
        org.springframework.data.domain.PageRequest vinte = org.springframework.data.domain.PageRequest.of(0, 20);
        usuarios.loginsParecidos("%" + like + "%", vinte).forEach(u -> achados.put(u.getId(), u));
        usuarios.loginsParecidos(comeco + "%", vinte).forEach(u -> achados.putIfAbsent(u.getId(), u));
        return achados.values().stream()
                .filter(u -> !Objects.equals(u.getId(), eu) && !bloqueios.algumEntre(eu, u.getId()))
                .sorted(java.util.Comparator.comparingInt((Usuario u) -> distancia(u.getLogin(), limpo))
                        .thenComparingInt(u -> u.getLogin().length()))
                .limit(PARECIDOS)
                .map(u -> {
                    Map<String, Object> m = PerfilService.cartao(u);
                    if (!perfis.podeVer(eu, u.getId())) m.put("foto", null);
                    m.put("exato", u.getLogin().equalsIgnoreCase(limpo));
                    return m;
                })
                .toList();
    }

    static int distancia(String a, String b) {
        int[] ant = new int[b.length() + 1];
        int[] cur = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) ant[j] = j;
        for (int i = 1; i <= a.length(); i++) {
            cur[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int custo = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                cur[j] = Math.min(Math.min(cur[j - 1] + 1, ant[j] + 1), ant[j - 1] + custo);
            }
            int[] x = ant;
            ant = cur;
            cur = x;
        }
        return ant[b.length()];
    }

    @Transactional
    public String pedir(Usuario eu, String login, Long id, String nota) {
        Usuario alvo = (id != null ? usuarios.findById(id) : usuarios.findByLoginIgnoreCase(login == null ? "" : login.trim()))
                .filter(Usuario::isAtivo).orElseThrow(() -> new IllegalArgumentException(ERRO_CONTA));
        if (Objects.equals(alvo.getId(), eu.getId())) throw new IllegalArgumentException("essa conta é a sua");
        if (id != null && !perfis.podeVer(eu.getId(), alvo.getId())) throw new IllegalArgumentException(ERRO_CONTA);
        if (bloqueios.algumEntre(eu.getId(), alvo.getId())) throw new IllegalArgumentException("não dá para adicionar essa conta");
        List<Amizade> ja = amizades.entre(eu.getId(), alvo.getId());
        for (Amizade a : ja) {
            if (a.aceita()) return "amigo";
            if (Objects.equals(a.getDeId(), alvo.getId())) {
                aceita(a);
                avisos.amizadeMudou(alvo.getId());
                return "amigo";
            }
            return "enviado";
        }
        String n = nota == null ? "" : nota.strip();
        amizades.save(new Amizade(eu.getId(), alvo.getId(), n.isEmpty() ? null : CorteDeTexto.corta(n, NOTA_MAX)));
        avisos.amizadePedida(eu, alvo.getId());
        return "enviado";
    }

    private void aceita(Amizade a) {
        a.setEstado(Amizade.ACEITA);
        a.setAceitaEm(Instant.now());
        a.setVisto(true);
        amizades.save(a);
    }

    @Transactional
    public void aceitar(Long eu, Long de) {
        Amizade a = amizades.findByDeIdAndParaId(de, eu).filter(x -> !x.aceita())
                .orElseThrow(() -> new IllegalArgumentException("esse pedido não existe mais"));
        aceita(a);
        avisos.amizadeMudou(de);
    }

    @Transactional
    public void desfazer(Long eu, Long outro) {
        List<Amizade> l = amizades.entre(eu, outro);
        amizades.deleteAll(l);
        if (!l.isEmpty()) avisos.amizadeMudou(outro);
    }

    @Transactional
    public void bloquear(Long eu, Long alvo) {
        if (Objects.equals(eu, alvo)) throw new IllegalArgumentException("essa conta é a sua");
        if (usuarios.findById(alvo).isEmpty()) throw new IllegalArgumentException(ERRO_CONTA);
        desfazer(eu, alvo);
        if (bloqueios.findByQuemIdAndAlvoId(eu, alvo).isEmpty()) bloqueios.save(new Bloqueio(eu, alvo));
    }

    @Transactional
    public void desbloquear(Long eu, Long alvo) {
        bloqueios.findByQuemIdAndAlvoId(eu, alvo).ifPresent(bloqueios::delete);
    }

    @Transactional
    public void marcarVistos(Long eu, List<Long> de) {
        if (de == null) return;
        for (Long d : de) amizades.findByDeIdAndParaId(d, eu).ifPresent(a -> { a.setVisto(true); amizades.save(a); });
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> recebidosNaoVistos(Long eu) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Amizade a : amizades.findByParaIdAndEstadoAndVistoFalse(eu, Amizade.PENDENTE)) {
            usuarios.findById(a.getDeId()).filter(Usuario::isAtivo).ifPresent(u -> {
                Map<String, Object> m = PerfilService.cartao(u);
                if (a.getNota() != null) m.put("nota", a.getNota());
                out.add(m);
            });
        }
        return out;
    }

    public boolean amigos(Long a, Long b) {
        return amizades.entre(a, b).stream().anyMatch(Amizade::aceita);
    }

    /* ---------- CHAT ---------- */

    private boolean podeEscrever(Long eu, Long outro) {
        if (perfis.falaComAdmin(eu, outro)) return usuarios.existsById(outro);
        return !bloqueios.algumEntre(eu, outro) && (amigos(eu, outro) || perfis.dividemMesa(eu, outro));
    }

    private void exigeConversa(Long eu, Long outro) {
        if (perfis.falaComAdmin(eu, outro) && usuarios.existsById(outro)) return;
        if (bloqueios.algumEntre(eu, outro) || !(amigos(eu, outro) || perfis.dividemMesa(eu, outro) || mensagens.temConvite(eu, outro)))
            throw new IllegalArgumentException("só dá para conversar com amigos e com quem divide mesa");
    }

    @Transactional
    public Map<String, Object> conversa(Long eu, Long outro, Long antes) {
        exigeConversa(eu, outro);
        limpaAntigas();
        List<MensagemChat> l = new ArrayList<>(mensagens.conversa(eu, outro, antes == null ? Long.MAX_VALUE : antes,
                PageRequest.of(0, POR_PAGINA + 1)));
        boolean mais = l.size() > POR_PAGINA;
        if (mais) l = l.subList(0, POR_PAGINA);
        java.util.Collections.reverse(l);
        if (antes == null && mensagens.marcaLidas(eu, outro) > 0) eventos.avisar(eu, Map.of("tipo", "lidas", "com", outro));
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("mensagens", l.stream().map(m -> mapa(m, eu)).toList());
        r.put("mais", mais);
        r.put("podeEscrever", podeEscrever(eu, outro));
        return r;
    }

    @Transactional
    public Map<String, Object> enviar(Usuario eu, Long outro, String texto) {
        if (!podeEscrever(eu.getId(), outro))
            throw new IllegalArgumentException("só dá para escrever para amigos e para quem divide mesa");
        MensagemChat m = mensagens.save(new MensagemChat(eu.getId(), outro, textoValido(texto)));
        Map<String, Object> x = mapa(m, outro);
        avisos.mensagem(eu, outro, x);
        return x;
    }

    static String textoValido(String texto) {
        String t = texto == null ? "" : texto.strip();
        if (t.isEmpty()) throw new IllegalArgumentException("escreva a mensagem");
        if (t.codePointCount(0, t.length()) > TEXTO_MAX) throw new IllegalArgumentException("a mensagem passa de " + TEXTO_MAX + " caracteres");
        return CorteDeTexto.corta(t, TEXTO_MAX);
    }

    static void confereEdicao(Long eu, Long autor, Instant quando) {
        if (!Objects.equals(eu, autor)) throw new PerfilService.NaoAchado();
        if (quando.plus(PRAZO_DE_EDICAO).isBefore(Instant.now()))
            throw new IllegalArgumentException("só dá para editar nos primeiros " + PRAZO_DE_EDICAO.toMinutes() + " minutos");
    }

    @Transactional
    public Map<String, Object> editar(Long eu, Long outro, Long id, String texto) {
        MensagemChat m = mensagens.findById(id).filter(x -> Objects.equals(x.getParaId(), outro) && x.getCampanhaId() == null)
                .orElseThrow(PerfilService.NaoAchado::new);
        confereEdicao(eu, m.getDeId(), m.getCriadoEm());
        if (!podeEscrever(eu, outro))
            throw new IllegalArgumentException("só dá para escrever para amigos e para quem divide mesa");
        String t = textoValido(texto);
        if (!t.equals(m.getTexto())) {
            m.edita(t);
            mensagens.save(m);
            avisos.mensagemEditada(eu, outro, mapa(m, outro));
        }
        return mapa(m, outro);
    }

    @Transactional
    public void marcarLidas(Long eu, Long outro) {
        if (mensagens.marcaLidas(eu, outro) > 0) eventos.avisar(eu, Map.of("tipo", "lidas", "com", outro));
    }

    private void limpaAntigas() {
        long agora = System.currentTimeMillis();
        long antes = ultimaLimpeza.get();
        if (agora - antes < Duration.ofHours(12).toMillis() || !ultimaLimpeza.compareAndSet(antes, agora)) return;
        mensagens.apagaAntes(Instant.now().minus(GUARDA));
    }

    /* ---------- CONVITE NA CONVERSA ---------- */

    @Transactional
    public Map<String, Object> enviaConvite(Usuario mestre, Usuario alvo, Campanha c) {
        MensagemChat m = mensagens.save(new MensagemChat(mestre.getId(), alvo.getId(), "Convite para " + c.getNome(), c.getId()));
        Map<String, Object> x = mapa(m, alvo.getId());
        avisos.mensagem(mestre, alvo.getId(), x);
        return x;
    }

    private Map<String, Object> mapa(MensagemChat m, Long quemLe) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("id", m.getId());
        x.put("de", m.getDeId());
        x.put("texto", m.getTexto());
        x.put("em", m.getCriadoEm().toEpochMilli());
        x.put("lida", m.isLida());
        if (m.getEditadaEm() != null) x.put("editada", true);
        if (m.getCampanhaId() != null) x.put("convite", cartaoDoConvite(m.getCampanhaId(), quemLe));
        return x;
    }

    private Map<String, Object> cartaoDoConvite(Long cid, Long quemLe) {
        Map<String, Object> c = new LinkedHashMap<>();
        c.put("id", cid);
        Campanha camp = campanhas.findById(cid).orElse(null);
        if (camp == null || camp.isArquivada()) {
            c.put("fora", true);
            return c;
        }
        c.put("nome", camp.getNome());
        c.put("sistema", camp.getSistema() == null ? "" : camp.getSistema());
        c.put("capa", camp.getCapa() != null && !camp.getCapa().isBlank());
        c.put("tema", camp.temaDaDivulgacao());
        c.put("membro", membros.findByCampanhaIdAndUsuarioId(cid, quemLe).isPresent());
        return c;
    }
}
