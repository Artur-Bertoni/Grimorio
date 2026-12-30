package br.com.grimorio.service.social;

import br.com.grimorio.model.Amizade;
import br.com.grimorio.model.Grupo;
import br.com.grimorio.model.GrupoMembro;
import br.com.grimorio.model.MensagemGrupo;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.AmizadeRepo;
import br.com.grimorio.repo.BloqueioRepo;
import br.com.grimorio.repo.GrupoMembroRepo;
import br.com.grimorio.repo.GrupoRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.MensagemGrupoRepo;
import br.com.grimorio.repo.UsuarioRepo;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.text.Collator;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class GrupoService {
    public static final int MAX_MEMBROS = 20;
    public static final int NOME_MAX = 80;
    private static final int POR_PAGINA = 50;
    private static final Duration GUARDA = Duration.ofDays(365);
    private static final String ULTIMA = "ultima";
    private static final String SO_QUEM_ADMINISTRA = "só quem administra o grupo pode fazer isso";

    private final GrupoRepo grupos;
    private final GrupoMembroRepo membros;
    private final MensagemGrupoRepo mensagens;
    private final UsuarioRepo usuarios;
    private final AmizadeRepo amizades;
    private final BloqueioRepo bloqueios;
    private final MembroRepo mesas;
    private final PerfilService perfis;
    private final Notificador avisos;
    private final AtomicLong ultimaLimpeza = new AtomicLong();

    public GrupoService(GrupoRepo grupos, GrupoMembroRepo membros, MensagemGrupoRepo mensagens, UsuarioRepo usuarios,
                        AmizadeRepo amizades, BloqueioRepo bloqueios, MembroRepo mesas, PerfilService perfis, Notificador avisos) {
        this.grupos = grupos;
        this.membros = membros;
        this.mensagens = mensagens;
        this.usuarios = usuarios;
        this.amizades = amizades;
        this.bloqueios = bloqueios;
        this.mesas = mesas;
        this.perfis = perfis;
        this.avisos = avisos;
    }

    /* ---------- LISTA ---------- */

    @Transactional(readOnly = true)
    public List<Map<String, Object>> lista(Long eu) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (GrupoMembro gm : membros.findByUsuarioId(eu)) {
            Grupo g = grupos.findById(gm.getGrupoId()).orElse(null);
            if (g == null) continue;
            Map<String, Object> m = resumo(g);
            m.put("naoLidas", mensagens.naoLidas(g.getId(), gm.getLidaAte(), eu));
            m.put(ULTIMA, mensagens.findFirstByGrupoIdOrderByIdDesc(g.getId())
                    .map(x -> x.getCriadoEm().toEpochMilli()).orElse(g.getCriadoEm().toEpochMilli()));
            out.add(m);
        }
        out.sort((a, b) -> Long.compare((Long) b.get(ULTIMA), (Long) a.get(ULTIMA)));
        return out;
    }

    private Map<String, Object> resumo(Grupo g) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", g.getId());
        m.put("nome", g.getNome());
        m.put("foto", versao(g));
        m.put("dono", g.getDonoId());
        m.put("membros", membros.countByGrupoId(g.getId()));
        return m;
    }

    private static String versao(Grupo g) {
        return g.getFoto() == null ? null : g.getFoto().substring(0, 12);
    }

    /* ---------- QUEM PODE ENTRAR ---------- */

    private Set<Long> conhecidos(Long eu) {
        Set<Long> ids = new LinkedHashSet<>();
        for (Amizade a : amizades.deQuem(eu)) if (a.aceita()) ids.add(a.outro(eu));
        ids.addAll(mesas.colegasDeMesa(eu));
        ids.remove(eu);
        return ids;
    }

    private boolean podeAdicionar(Long eu, Usuario alvo, Set<Long> conhecidos) {
        return alvo.isAtivo() && conhecidos.contains(alvo.getId()) && !bloqueios.algumEntre(eu, alvo.getId());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> candidatos(Long eu) {
        Set<Long> ids = conhecidos(eu);
        List<Map<String, Object>> out = new ArrayList<>();
        for (Usuario u : usuarios.findAllById(ids))
            if (podeAdicionar(eu, u, ids)) out.add(PerfilService.cartao(u));
        Collator pt = Collator.getInstance(Locale.of("pt", "BR"));
        out.sort((x, y) -> pt.compare(String.valueOf(x.get("nome")), String.valueOf(y.get("nome"))));
        return out;
    }

    private List<Long> confereNovos(Long eu, Collection<Long> pedidos, Set<Long> jaDentro) {
        Set<Long> conhecidos = conhecidos(eu);
        List<Long> novos = new ArrayList<>();
        Set<Long> unicos = new LinkedHashSet<>(pedidos == null ? List.of() : pedidos);
        unicos.removeAll(jaDentro);
        for (Usuario u : usuarios.findAllById(unicos)) {
            if (!podeAdicionar(eu, u, conhecidos))
                throw new IllegalArgumentException("só entram amigos e quem divide mesa com você");
            novos.add(u.getId());
        }
        if (novos.size() != unicos.size()) throw new IllegalArgumentException("não achei essa conta");
        if (jaDentro.size() + novos.size() > MAX_MEMBROS)
            throw new IllegalArgumentException("o grupo tem no máximo " + MAX_MEMBROS + " pessoas");
        return novos;
    }

    private static String nomeValido(String nome) {
        String n = nome == null ? "" : nome.strip();
        if (n.isEmpty()) throw new IllegalArgumentException("dê um nome ao grupo");
        if (n.codePointCount(0, n.length()) > NOME_MAX) throw new IllegalArgumentException("o nome passa de " + NOME_MAX + " caracteres");
        return n;
    }

    /* ---------- CRIAR E MUDAR ---------- */

    @Transactional
    public Map<String, Object> criar(Long eu, String nome, Collection<Long> ids) {
        String n = nomeValido(nome);
        List<Long> novos = confereNovos(eu, ids, Set.of(eu));
        if (novos.isEmpty()) throw new IllegalArgumentException("escolha quem entra no grupo");
        Grupo g = grupos.save(new Grupo(n, eu));
        membros.save(new GrupoMembro(g.getId(), eu));
        for (Long u : novos) membros.save(new GrupoMembro(g.getId(), u));
        List<Long> todos = new ArrayList<>(novos);
        todos.add(eu);
        avisos.grupoMudou(todos, g.getId());
        return resumo(g);
    }

    private Grupo doGrupo(Long eu, Long gid) {
        Grupo g = grupos.findById(gid).orElseThrow(PerfilService.NaoAchado::new);
        if (membros.findByGrupoIdAndUsuarioId(gid, eu).isEmpty()) throw new PerfilService.NaoAchado();
        return g;
    }

    private Grupo administrado(Long eu, Long gid) {
        Grupo g = doGrupo(eu, gid);
        if (!Objects.equals(g.getDonoId(), eu)) throw new IllegalArgumentException(SO_QUEM_ADMINISTRA);
        return g;
    }

    private List<Long> idsDosMembros(Long gid) {
        return membros.findByGrupoIdOrderByDesdeAscIdAsc(gid).stream().map(GrupoMembro::getUsuarioId).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> detalhe(Long eu, Long gid) {
        Grupo g = doGrupo(eu, gid);
        List<Long> ids = idsDosMembros(gid);
        Map<Long, Usuario> contas = new HashMap<>();
        usuarios.findAllById(ids).forEach(u -> contas.put(u.getId(), u));
        List<Map<String, Object>> lista = new ArrayList<>();
        for (Long id : ids) {
            Usuario u = contas.get(id);
            if (u != null) lista.add(PerfilService.cartao(u));
        }
        Map<String, Object> m = resumo(g);
        m.put("pessoas", lista);
        return m;
    }

    @Transactional
    public Map<String, Object> renomear(Long eu, Long gid, String nome) {
        Grupo g = administrado(eu, gid);
        g.setNome(nomeValido(nome));
        grupos.save(g);
        avisos.grupoMudou(idsDosMembros(gid), gid);
        return resumo(g);
    }

    @Transactional
    public Map<String, Object> adicionar(Long eu, Long gid, Collection<Long> ids) {
        Grupo g = administrado(eu, gid);
        List<Long> novos = confereNovos(eu, ids, new LinkedHashSet<>(idsDosMembros(gid)));
        for (Long u : novos) membros.save(new GrupoMembro(gid, u));
        avisos.grupoMudou(idsDosMembros(gid), gid);
        return resumo(g);
    }

    @Transactional
    public void remover(Long eu, Long gid, Long uid) {
        administrado(eu, gid);
        if (Objects.equals(uid, eu)) throw new IllegalArgumentException("para sair, use Sair do grupo");
        GrupoMembro gm = membros.findByGrupoIdAndUsuarioId(gid, uid).orElseThrow(PerfilService.NaoAchado::new);
        membros.delete(gm);
        List<Long> avisar = new ArrayList<>(idsDosMembros(gid));
        avisar.add(uid);
        avisos.grupoMudou(avisar, gid);
    }

    @Transactional
    public void passarAdministracao(Long eu, Long gid, Long uid) {
        Grupo g = administrado(eu, gid);
        if (membros.findByGrupoIdAndUsuarioId(gid, uid).isEmpty()) throw new IllegalArgumentException("essa pessoa não está no grupo");
        g.setDonoId(uid);
        grupos.save(g);
        avisos.grupoMudou(idsDosMembros(gid), gid);
    }

    @Transactional
    public void sair(Long eu, Long gid) {
        doGrupo(eu, gid);
        tiraDoGrupo(gid, eu);
        List<Long> avisar = new ArrayList<>(idsDosMembros(gid));
        avisar.add(eu);
        avisos.grupoMudou(avisar, gid);
    }

    @Transactional
    public void saiDeTodos(Long uid) {
        for (GrupoMembro gm : membros.findByUsuarioId(uid)) tiraDoGrupo(gm.getGrupoId(), uid);
        mensagens.apagaDe(uid);
    }

    private void tiraDoGrupo(Long gid, Long uid) {
        membros.findByGrupoIdAndUsuarioId(gid, uid).ifPresent(membros::delete);
        membros.flush();
        Grupo g = grupos.findById(gid).orElse(null);
        if (g == null) return;
        List<GrupoMembro> resto = membros.findByGrupoIdOrderByDesdeAscIdAsc(gid);
        if (resto.isEmpty()) {
            mensagens.apagaDoGrupo(gid);
            String foto = g.getFoto();
            grupos.delete(g);
            grupos.flush();
            soltaFoto(foto);
        } else if (Objects.equals(g.getDonoId(), uid)) {
            g.setDonoId(resto.getFirst().getUsuarioId());
            grupos.save(g);
        }
    }

    /* ---------- FOTO ---------- */

    @Transactional
    public String trocarFoto(Long eu, Long gid, String nome, byte[] bytes) throws IOException {
        Grupo g = administrado(eu, gid);
        String hash = perfis.guardaImagem(PerfilService.GRUPO, nome, bytes);
        String antiga = g.getFoto();
        g.setFoto(hash);
        grupos.saveAndFlush(g);
        if (!Objects.equals(antiga, hash)) soltaFoto(antiga);
        avisos.grupoMudou(idsDosMembros(gid), gid);
        return versao(g);
    }

    @Transactional
    public void tirarFoto(Long eu, Long gid) {
        Grupo g = administrado(eu, gid);
        String antiga = g.getFoto();
        g.setFoto(null);
        grupos.saveAndFlush(g);
        soltaFoto(antiga);
        avisos.grupoMudou(idsDosMembros(gid), gid);
    }

    private void soltaFoto(String hash) {
        if (hash != null && !grupos.existsByFoto(hash)) perfis.apagaImagem(PerfilService.GRUPO, hash);
    }

    @Transactional(readOnly = true)
    public Optional<PerfilService.Foto> foto(Long eu, Long gid) throws IOException {
        Grupo g = doGrupo(eu, gid);
        if (g.getFoto() == null) return Optional.empty();
        return perfis.leImagem(PerfilService.GRUPO, g.getFoto());
    }

    /* ---------- MENSAGENS ---------- */

    @Transactional
    public Map<String, Object> conversa(Long eu, Long gid, Long antes) {
        doGrupo(eu, gid);
        limpaAntigas();
        List<MensagemGrupo> l = new ArrayList<>(mensagens.doGrupo(gid, antes == null ? Long.MAX_VALUE : antes,
                PageRequest.of(0, POR_PAGINA + 1)));
        boolean mais = l.size() > POR_PAGINA;
        if (mais) l = l.subList(0, POR_PAGINA);
        Collections.reverse(l);
        Map<Long, String> nomes = new HashMap<>();
        usuarios.findAllById(l.stream().map(MensagemGrupo::getDeId).distinct().toList())
                .forEach(u -> nomes.put(u.getId(), u.nomeVisivel()));
        if (antes == null) marcaAte(eu, gid);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("mensagens", l.stream().map(m -> mapa(m, nomes.get(m.getDeId()))).toList());
        r.put("mais", mais);
        return r;
    }

    @Transactional
    public Map<String, Object> enviar(Usuario eu, Long gid, String texto) {
        Grupo g = doGrupo(eu.getId(), gid);
        MensagemGrupo m = mensagens.save(new MensagemGrupo(gid, eu.getId(), AmizadeService.textoValido(texto)));
        marcaAte(eu.getId(), gid);
        Map<String, Object> x = mapa(m, eu.nomeVisivel());
        avisos.mensagemDeGrupo(eu, gid, g.getNome(), idsDosMembros(gid), x);
        return x;
    }

    @Transactional
    public Map<String, Object> editar(Usuario eu, Long gid, Long id, String texto) {
        doGrupo(eu.getId(), gid);
        MensagemGrupo m = mensagens.findById(id).filter(x -> Objects.equals(x.getGrupoId(), gid))
                .orElseThrow(PerfilService.NaoAchado::new);
        AmizadeService.confereEdicao(eu.getId(), m.getDeId(), m.getCriadoEm());
        String t = AmizadeService.textoValido(texto);
        Map<String, Object> x;
        if (t.equals(m.getTexto())) {
            x = mapa(m, eu.nomeVisivel());
        } else {
            m.edita(t);
            mensagens.save(m);
            x = mapa(m, eu.nomeVisivel());
            avisos.mensagemDeGrupoEditada(gid, idsDosMembros(gid), x);
        }
        return x;
    }

    @Transactional
    public void marcarLida(Long eu, Long gid) {
        doGrupo(eu, gid);
        marcaAte(eu, gid);
    }

    private void marcaAte(Long eu, Long gid) {
        long ultima = mensagens.findFirstByGrupoIdOrderByIdDesc(gid).map(MensagemGrupo::getId).orElse(0L);
        membros.findByGrupoIdAndUsuarioId(gid, eu).ifPresent(gm -> {
            if (gm.getLidaAte() < ultima) {
                gm.setLidaAte(ultima);
                membros.save(gm);
            }
        });
    }

    private void limpaAntigas() {
        long agora = System.currentTimeMillis();
        long antes = ultimaLimpeza.get();
        if (agora - antes < Duration.ofHours(12).toMillis() || !ultimaLimpeza.compareAndSet(antes, agora)) return;
        mensagens.apagaAntes(Instant.now().minus(GUARDA));
    }

    private static Map<String, Object> mapa(MensagemGrupo m, String nome) {
        Map<String, Object> x = new LinkedHashMap<>();
        x.put("id", m.getId());
        x.put("de", m.getDeId());
        x.put("nome", nome == null ? "Alguém" : nome);
        x.put("texto", m.getTexto());
        x.put("em", m.getCriadoEm().toEpochMilli());
        if (m.getEditadaEm() != null) x.put("editada", true);
        return x;
    }
}
