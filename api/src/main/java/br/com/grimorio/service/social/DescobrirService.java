package br.com.grimorio.service.social;

import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Membro;
import br.com.grimorio.model.Papel;
import br.com.grimorio.model.PedidoEntrada;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.BloqueioRepo;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.ConviteRepo;
import br.com.grimorio.repo.MensagemChatRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.PedidoEntradaRepo;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.CorteDeTexto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
public class DescobrirService {
    public static final long NINGUEM = 0L;
    public static final int MENSAGEM_MAX = 500;
    private static final int PEDIDOS_POR_DIA = 20;

    private final CampanhaRepo campanhas;
    private final MembroRepo membros;
    private final PedidoEntradaRepo pedidos;
    private final UsuarioRepo usuarios;
    private final BloqueioRepo bloqueios;
    private final CampanhaService camp;
    private final Notificador avisos;
    private final ConviteRepo convites;
    private final MensagemChatRepo mensagens;
    private final AmizadeService amizade;

    public DescobrirService(CampanhaRepo campanhas, MembroRepo membros, PedidoEntradaRepo pedidos, UsuarioRepo usuarios,
                            BloqueioRepo bloqueios, CampanhaService camp, Notificador avisos, ConviteRepo convites,
                            MensagemChatRepo mensagens, AmizadeService amizade) {
        this.convites = convites;
        this.mensagens = mensagens;
        this.amizade = amizade;
        this.campanhas = campanhas;
        this.membros = membros;
        this.pedidos = pedidos;
        this.usuarios = usuarios;
        this.bloqueios = bloqueios;
        this.camp = camp;
        this.avisos = avisos;
    }

    /* ---------- LISTA ---------- */

    public static int jogadores(List<Membro> l) {
        return (int) l.stream().filter(m -> m.getPapel() == Papel.JOGADOR).count();
    }

    public static boolean lotada(Campanha c, int jogadores) {
        return c.getVagas() > 0 && jogadores >= c.getVagas();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> lista(Long eu, String busca, String sistema) {
        String q = normal(busca);
        String s = normal(sistema);
        Set<Long> minhas = new HashSet<>();
        for (Membro m : membros.findByUsuarioId(eu)) minhas.add(m.getCampanhaId());
        Set<Long> pedi = new HashSet<>();
        for (PedidoEntrada p : pedidos.findByUsuarioIdAndEstado(eu, PedidoEntrada.PENDENTE)) pedi.add(p.getCampanhaId());
        Map<Long, Usuario> donos = new HashMap<>();
        List<Campanha> publicas = campanhas.findByPublicaTrueAndArquivadaFalse();
        usuarios.findAllById(publicas.stream().map(Campanha::getDonoId).distinct().toList()).forEach(u -> donos.put(u.getId(), u));
        List<Map<String, Object>> out = new ArrayList<>();
        for (Campanha c : publicas) {
            Usuario dono = donos.get(c.getDonoId());
            if (dono == null || !dono.isAtivo() || dono.estaBloqueada() || bloqueios.findByQuemIdAndAlvoId(c.getDonoId(), eu).isPresent()) continue;
            if (!s.isEmpty() && !normal(c.getSistema()).contains(s)) continue;
            if (!q.isEmpty() && !(normal(c.getNome()) + " " + normal(c.getResumoPublico()) + " " + normal(c.getSistema())).contains(q)) continue;
            int j = jogadores(membros.findByCampanhaIdOrderByPapelAscIdAsc(c.getId()));
            boolean cheia = lotada(c, j);
            boolean membro = minhas.contains(c.getId());
            if (cheia && c.isEscondeLotada() && !membro) continue;
            out.add(cartao(c, dono, j, membro, pedi.contains(c.getId())));
        }
        out.sort(Comparator.comparing((Map<String, Object> m) -> (Boolean) m.get("lotada"))
                .thenComparing(m -> -((Number) m.get("recente")).longValue()));
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> detalhe(Long eu, Long cid, String k) {
        Campanha c = acessivel(eu, cid, k);
        Usuario dono = usuarios.findById(c.getDonoId()).filter(u -> u.isAtivo() && !u.estaBloqueada()).orElseThrow(PerfilService.NaoAchado::new);
        if (bloqueios.findByQuemIdAndAlvoId(c.getDonoId(), eu).isPresent()) throw new PerfilService.NaoAchado();
        int j = jogadores(membros.findByCampanhaIdOrderByPapelAscIdAsc(cid));
        boolean membro = membros.findByCampanhaIdAndUsuarioId(cid, eu).isPresent();
        boolean pedi = pedidos.findFirstByCampanhaIdAndUsuarioIdAndEstado(cid, eu, PedidoEntrada.PENDENTE).isPresent();
        Map<String, Object> m = cartao(c, dono, j, membro, pedi);
        m.put("convidado", !membro && convidado(eu, cid));
        m.put("aberta", c.isPublica());
        return m;
    }

    /* ---------- SEM CONTA ---------- */

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listaPublica() {
        return lista(NINGUEM, "", "").stream().map(DescobrirService::semMestre).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> detalhePublico(Long cid) {
        return semMestre(detalhe(NINGUEM, cid, null));
    }

    private static Map<String, Object> semMestre(Map<String, Object> cartao) {
        Map<String, Object> m = new LinkedHashMap<>(cartao);
        m.remove("recente");
        m.put("mestre", null);
        return m;
    }

    public Campanha capaPublica(Long eu, Long cid, String k) {
        Campanha c = acessivel(eu, cid, k);
        if (c.getCapa() == null || c.getCapa().isBlank()) throw new PerfilService.NaoAchado();
        return c;
    }

    private Campanha acessivel(Long eu, Long cid, String k) {
        Campanha c = campanhas.findById(cid).orElseThrow(PerfilService.NaoAchado::new);
        if (c.isArquivada()) throw new PerfilService.NaoAchado();
        if (c.isPublica() || membros.findByCampanhaIdAndUsuarioId(cid, eu).isPresent()) return c;
        if (k != null && !k.isBlank() && convites.findByToken(k.strip()).filter(x -> Objects.equals(x.getCampanhaId(), cid)).isPresent()) return c;
        if (convidado(eu, cid)) return c;
        throw new PerfilService.NaoAchado();
    }

    private boolean convidado(Long eu, Long cid) {
        for (Long de : mensagens.quemConvidou(eu, cid))
            if (membros.findByCampanhaIdAndUsuarioId(cid, de).filter(m -> m.getPapel() == Papel.MESTRE).isPresent()) return true;
        return false;
    }

    /* ---------- CONVITES ---------- */

    @Transactional
    public Map<String, Object> convidar(Usuario eu, Long cid, Long id, String login) {
        camp.exigeMestre(cid, eu.getId());
        Campanha c = camp.porId(cid);
        Usuario alvo = (id != null ? usuarios.findById(id) : usuarios.findByLoginIgnoreCase(login == null ? "" : login.strip()))
                .filter(Usuario::isAtivo).orElseThrow(() -> new IllegalArgumentException("não achei essa conta"));
        if (Objects.equals(alvo.getId(), eu.getId())) throw new IllegalArgumentException("você já está nesta campanha");
        if (bloqueios.algumEntre(eu.getId(), alvo.getId())) throw new IllegalArgumentException("não achei essa conta");
        if (membros.findByCampanhaIdAndUsuarioId(cid, alvo.getId()).isPresent())
            throw new IllegalArgumentException(alvo.getNome() + " já está nesta campanha");
        Map<String, Object> m = amizade.enviaConvite(eu, alvo, c);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("ok", true);
        r.put("para", PerfilService.cartao(alvo));
        r.put("mensagem", m);
        return r;
    }

    @Transactional
    public Map<String, Object> entrar(Long eu, Long cid) {
        Campanha c = campanhas.findById(cid).filter(x -> !x.isArquivada()).orElseThrow(PerfilService.NaoAchado::new);
        if (membros.findByCampanhaIdAndUsuarioId(cid, eu).isEmpty()) {
            if (!convidado(eu, cid)) throw new PerfilService.NaoAchado();
            membros.save(new Membro(cid, eu, Papel.JOGADOR));
            pedidos.findFirstByCampanhaIdAndUsuarioIdAndEstado(cid, eu, PedidoEntrada.PENDENTE).ifPresent(pedidos::delete);
        }
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", c.getId());
        r.put("nome", c.getNome());
        return r;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> campanhaDoLink(String token) {
        Long cid = convites.findByToken(token == null ? "" : token.strip()).map(x -> x.getCampanhaId())
                .orElseThrow(() -> new IllegalArgumentException("esse link de convite não vale mais"));
        return Map.of("campanhaId", cid);
    }

    private static Map<String, Object> cartao(Campanha c, Usuario dono, int jogadores, boolean membro, boolean pedi) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("nome", c.getNome());
        m.put("sistema", c.getSistema() == null ? "" : c.getSistema());
        m.put("resumo", c.getResumoPublico() == null ? "" : c.getResumoPublico());
        m.put("frequencia", c.getFrequencia() == null ? "" : c.getFrequencia());
        m.put("capa", c.getCapa() != null && !c.getCapa().isBlank());
        m.put("tema", c.temaDaDivulgacao());
        m.put("vagas", c.getVagas());
        m.put("jogadores", jogadores);
        m.put("lotada", lotada(c, jogadores));
        m.put("mestre", PerfilService.cartao(dono));
        m.put("situacao", membro ? "membro" : pedi ? "pedido" : "");
        Instant r = c.getAcessadaEm() != null ? c.getAcessadaEm() : c.getCriadoEm();
        m.put("recente", r.toEpochMilli());
        return m;
    }

    private static String normal(String s) {
        if (s == null) return "";
        return java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFD).replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT).strip();
    }

    /* ---------- PEDIDOS ---------- */

    @Transactional
    public Map<String, Object> pedir(Usuario eu, Long cid, String mensagem, String k) {
        Campanha c = acessivel(eu.getId(), cid, k);
        if (membros.findByCampanhaIdAndUsuarioId(cid, eu.getId()).isPresent())
            throw new IllegalArgumentException("você já está nesta campanha");
        if (bloqueios.algumEntre(eu.getId(), c.getDonoId())) throw new PerfilService.NaoAchado();
        if (pedidos.findFirstByCampanhaIdAndUsuarioIdAndEstado(cid, eu.getId(), PedidoEntrada.PENDENTE).isPresent())
            throw new IllegalArgumentException("você já pediu para entrar; aguarde a resposta");
        if (lotada(c, jogadores(membros.findByCampanhaIdOrderByPapelAscIdAsc(cid))))
            throw new IllegalArgumentException("esta campanha está sem vagas");
        if (pedidos.countByUsuarioIdAndCriadoEmAfter(eu.getId(), Instant.now().minus(Duration.ofDays(1))) >= PEDIDOS_POR_DIA)
            throw new IllegalArgumentException("muitos pedidos hoje; tente amanhã");
        String msg = mensagem == null ? "" : mensagem.strip();
        if (msg.codePointCount(0, msg.length()) > MENSAGEM_MAX)
            throw new IllegalArgumentException("a mensagem passa de " + MENSAGEM_MAX + " caracteres");
        PedidoEntrada p = new PedidoEntrada();
        p.setCampanhaId(cid);
        p.setUsuarioId(eu.getId());
        p.setMensagem(msg.isEmpty() ? null : CorteDeTexto.corta(msg, MENSAGEM_MAX));
        pedidos.save(p);
        for (Membro m : membros.findByCampanhaIdOrderByPapelAscIdAsc(cid)) {
            if (m.getPapel() != Papel.MESTRE) continue;
            usuarios.findById(m.getUsuarioId()).filter(Usuario::isAtivo)
                    .ifPresent(mestre -> avisos.pedidoDeEntrada(mestre, eu, c, p.getMensagem()));
        }
        return Map.of("ok", true, "situacao", "pedido");
    }

    @Transactional
    public void cancelar(Long eu, Long cid) {
        pedidos.findFirstByCampanhaIdAndUsuarioIdAndEstado(cid, eu, PedidoEntrada.PENDENTE).ifPresent(pedidos::delete);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> pendentes(Long cid, Long mestre) {
        camp.exigeMestre(cid, mestre);
        List<PedidoEntrada> l = pedidos.findByCampanhaIdAndEstadoOrderByCriadoEmAsc(cid, PedidoEntrada.PENDENTE);
        Map<Long, Usuario> contas = new HashMap<>();
        usuarios.findAllById(l.stream().map(PedidoEntrada::getUsuarioId).toList()).forEach(u -> contas.put(u.getId(), u));
        List<Map<String, Object>> out = new ArrayList<>();
        for (PedidoEntrada p : l) {
            Usuario u = contas.get(p.getUsuarioId());
            if (u == null || !u.isAtivo()) continue;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", p.getId());
            m.put("usuario", PerfilService.cartao(u));
            m.put("mensagem", p.getMensagem() == null ? "" : p.getMensagem());
            m.put("em", p.getCriadoEm().toEpochMilli());
            out.add(m);
        }
        return out;
    }

    @Transactional
    public void decidir(Long cid, Long mestre, Long pid, boolean aceitar) {
        camp.exigeMestre(cid, mestre);
        PedidoEntrada p = pedidos.findById(pid).filter(x -> Objects.equals(x.getCampanhaId(), cid) && x.pendente())
                .orElseThrow(() -> new IllegalArgumentException("esse pedido já foi respondido"));
        Campanha c = camp.porId(cid);
        if (aceitar) {
            if (lotada(c, jogadores(membros.findByCampanhaIdOrderByPapelAscIdAsc(cid))))
                throw new IllegalArgumentException("a campanha está sem vagas; aumente as vagas antes de aceitar");
            if (membros.findByCampanhaIdAndUsuarioId(cid, p.getUsuarioId()).isEmpty())
                membros.save(new Membro(cid, p.getUsuarioId(), Papel.JOGADOR));
        }
        p.setEstado(aceitar ? PedidoEntrada.ACEITO : PedidoEntrada.RECUSADO);
        p.setDecididoEm(Instant.now());
        p.setVistoPessoa(false);
        pedidos.save(p);
        avisos.pedidoDecidido(p.getUsuarioId(), c, aceitar);
    }

    /* ---------- PENDÊNCIAS ---------- */

    @Transactional(readOnly = true)
    public List<Map<String, Object>> pedidosNaoVistos(Long eu) {
        List<Long> mestro = membros.findByUsuarioId(eu).stream().filter(m -> m.getPapel() == Papel.MESTRE)
                .map(Membro::getCampanhaId).toList();
        if (mestro.isEmpty()) return List.of();
        List<Map<String, Object>> out = new ArrayList<>();
        for (PedidoEntrada p : pedidos.findByCampanhaIdInAndEstadoAndVistoMestreFalse(mestro, PedidoEntrada.PENDENTE)) {
            Usuario u = usuarios.findById(p.getUsuarioId()).filter(Usuario::isAtivo).orElse(null);
            Campanha c = campanhas.findById(p.getCampanhaId()).orElse(null);
            if (u == null || c == null) continue;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", p.getId());
            m.put("campanhaId", c.getId());
            m.put("campanha", c.getNome());
            m.put("usuario", PerfilService.cartao(u));
            m.put("mensagem", p.getMensagem() == null ? "" : p.getMensagem());
            out.add(m);
        }
        return out;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> decididosNaoVistos(Long eu) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (PedidoEntrada p : pedidos.findByUsuarioIdAndVistoPessoaFalse(eu)) {
            campanhas.findById(p.getCampanhaId()).ifPresent(c -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", p.getId());
                m.put("campanhaId", c.getId());
                m.put("campanha", c.getNome());
                m.put("aceito", PedidoEntrada.ACEITO.equals(p.getEstado()));
                out.add(m);
            });
        }
        return out;
    }

    @Transactional
    public void marcarVistos(Long eu, List<Long> doMestre, List<Long> meus) {
        Set<Long> mestro = new HashSet<>(membros.findByUsuarioId(eu).stream().filter(m -> m.getPapel() == Papel.MESTRE)
                .map(Membro::getCampanhaId).toList());
        if (doMestre != null) for (Long id : doMestre) pedidos.findById(id)
                .filter(p -> mestro.contains(p.getCampanhaId())).ifPresent(p -> { p.setVistoMestre(true); pedidos.save(p); });
        if (meus != null) for (Long id : meus) pedidos.findById(id)
                .filter(p -> Objects.equals(p.getUsuarioId(), eu)).ifPresent(p -> { p.setVistoPessoa(true); pedidos.save(p); });
    }

    @Transactional(readOnly = true)
    public long pendentesDe(Long cid) {
        return pedidos.countByCampanhaIdAndEstado(cid, PedidoEntrada.PENDENTE);
    }
}
