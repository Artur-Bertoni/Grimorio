package br.com.grimorio.service.social;

import br.com.grimorio.model.Amizade;
import br.com.grimorio.model.Bloqueio;
import br.com.grimorio.model.MensagemChat;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.AmizadeRepo;
import br.com.grimorio.repo.BloqueioRepo;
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
    private final AtomicLong ultimaLimpeza = new AtomicLong();

    public AmizadeService(AmizadeRepo amizades, BloqueioRepo bloqueios, MensagemChatRepo mensagens, UsuarioRepo usuarios,
                          PerfilService perfis, Notificador avisos, ContaEventos eventos) {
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
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("amigos", amigos);
        r.put("recebidos", recebidos);
        r.put("enviados", enviados);
        r.put("bloqueados", bloqueados);
        return r;
    }

    /* ---------- PEDIDOS ---------- */

    @Transactional
    public String pedir(Usuario eu, String login, Long id) {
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
        amizades.save(new Amizade(eu.getId(), alvo.getId()));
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
            usuarios.findById(a.getDeId()).filter(Usuario::isAtivo).ifPresent(u -> out.add(PerfilService.cartao(u)));
        }
        return out;
    }

    public boolean amigos(Long a, Long b) {
        return amizades.entre(a, b).stream().anyMatch(Amizade::aceita);
    }

    /* ---------- CHAT ---------- */

    private void exigeConversa(Long eu, Long outro) {
        if (!amigos(eu, outro) || bloqueios.algumEntre(eu, outro))
            throw new IllegalArgumentException("só dá para conversar com amigos");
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
        r.put("mensagens", l.stream().map(AmizadeService::mapa).toList());
        r.put("mais", mais);
        return r;
    }

    @Transactional
    public Map<String, Object> enviar(Usuario eu, Long outro, String texto) {
        exigeConversa(eu.getId(), outro);
        String t = texto == null ? "" : texto.strip();
        if (t.isEmpty()) throw new IllegalArgumentException("escreva a mensagem");
        if (t.codePointCount(0, t.length()) > TEXTO_MAX) throw new IllegalArgumentException("a mensagem passa de " + TEXTO_MAX + " caracteres");
        MensagemChat m = mensagens.save(new MensagemChat(eu.getId(), outro, CorteDeTexto.corta(t, TEXTO_MAX)));
        Map<String, Object> x = mapa(m);
        avisos.mensagem(eu, outro, x);
        return x;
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

    private static Map<String, Object> mapa(MensagemChat m) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("id", m.getId());
        x.put("de", m.getDeId());
        x.put("texto", m.getTexto());
        x.put("em", m.getCriadoEm().toEpochMilli());
        x.put("lida", m.isLida());
        return x;
    }
}
