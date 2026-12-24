package br.com.grimorio.service;

import br.com.grimorio.model.*;
import br.com.grimorio.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;

@Service
public class CampanhaService {
    private final CampanhaRepo campanhas;
    private final MembroRepo membros;
    private final ConviteRepo convites;
    private final UsuarioRepo usuarios;
    private final DocumentoRepo documentos;

    private static final SecureRandom SORTE = new SecureRandom();

    public CampanhaService(CampanhaRepo campanhas, MembroRepo membros,
                           ConviteRepo convites, UsuarioRepo usuarios, DocumentoRepo documentos) {
        this.campanhas = campanhas;
        this.membros = membros;
        this.convites = convites;
        this.usuarios = usuarios;
        this.documentos = documentos;
    }

    public static class SemAcessoException extends RuntimeException {
        public SemAcessoException(String m) { super(m); }
    }

    public Campanha porId(Long id) {
        return campanhas.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("campanha não encontrada"));
    }

    public Optional<Papel> papelDe(Long campanhaId, Long usuarioId) {
        return membros.findByCampanhaIdAndUsuarioId(campanhaId, usuarioId).map(Membro::getPapel);
    }

    public Papel exigeMembro(Long campanhaId, Long usuarioId) {
        return papelDe(campanhaId, usuarioId)
                .orElseThrow(() -> new SemAcessoException("você não participa desta campanha"));
    }

    public void exigeMestre(Long campanhaId, Long usuarioId) {
        if (exigeMembro(campanhaId, usuarioId) != Papel.MESTRE)
            throw new SemAcessoException("só o mestre da campanha pode fazer isso");
    }

    @Transactional
    public void marcarAcesso(Long campanhaId) {
        Instant agora = Instant.now();
        campanhas.marcaAcesso(campanhaId, agora, agora.minusSeconds(600));
    }

    public void exigeDono(Long campanhaId, Long usuarioId) {
        Campanha c = porId(campanhaId);
        if (!Objects.equals(c.getDonoId(), usuarioId))
            throw new SemAcessoException("só quem criou a campanha pode fazer isso");
    }

    @Transactional
    public List<Map<String, Object>> minhas(Long usuarioId) {
        List<Membro> meus = membros.findByUsuarioId(usuarioId);
        if (meus.isEmpty()) return List.of();
        Map<Long, Papel> papeis = new LinkedHashMap<>();
        for (Membro m : meus) papeis.put(m.getCampanhaId(), m.getPapel());
        List<Map<String, Object>> out = new ArrayList<>();
        for (Campanha c : campanhas.findByIdInOrderByNomeAsc(new ArrayList<>(papeis.keySet()))) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("nome", c.getNome());
            m.put("sistema", c.getSistema());
            m.put("descricao", c.getDescricao());
            m.put("tema", c.getTema());
            m.put("capa", c.getCapa() == null ? "" : c.getCapa());
            m.put("rolagensAbertas", c.isRolagensAbertas());
            m.put("arquivada", c.isArquivada());
            m.put("dono", Objects.equals(c.getDonoId(), usuarioId));
            m.put("papel", papeis.get(c.getId()).name());
            m.put("sessao", sessaoDoCartao(c, papeis.get(c.getId())));
            m.put("publica", c.isPublica());
            if (papeis.get(c.getId()) == Papel.MESTRE) {
                m.put("vagas", c.getVagas());
                m.put("resumoPublico", c.getResumoPublico() == null ? "" : c.getResumoPublico());
                m.put("frequencia", c.getFrequencia() == null ? "" : c.getFrequencia());
                m.put("escondeLotada", c.isEscondeLotada());
                m.put("jogadores", membros.findByCampanhaIdOrderByPapelAscIdAsc(c.getId()).stream().filter(x -> x.getPapel() == Papel.JOGADOR).count());
            }
            out.add(m);
        }
        return out;
    }

    private String sessaoDoCartao(Campanha c, Papel papel) {
        boolean mestre = papel == Papel.MESTRE;
        String s = mestre ? c.getSessaoGuia() : c.getSessaoMesa();
        if (s != null) return s;
        String conteudo = documentos.findByCampanhaIdAndChave(c.getId(), mestre ? DocumentoService.GUIA : DocumentoService.MESA)
                .map(Documento::getConteudo).orElse("");
        s = mestre ? UltimaSessao.doGuia(conteudo) : UltimaSessao.daMesa(conteudo);
        if (mestre) c.setSessaoGuia(s);
        else c.setSessaoMesa(s);
        return s;
    }

    @Transactional
    public Campanha criar(Long donoId, String nome, String sistema) {
        String n = nome == null ? "" : nome.trim();
        if (n.length() < 2) throw new IllegalArgumentException("de um nome a campanha");
        Campanha c = new Campanha();
        c.setNome(n);
        c.setSistema(sistema == null ? "" : sistema.trim());
        c.setDonoId(donoId);
        c.setCriadoEm(Instant.now());
        campanhas.save(c);
        membros.save(new Membro(c.getId(), donoId, Papel.MESTRE));
        return c;
    }

    public record Edicao(String nome, String sistema, String descricao, String tema,
                         Boolean arquivada, String capa, Boolean rolagensAbertas) { }

    public record Divulgacao(Boolean publica, Integer vagas, String resumo, String frequencia, Boolean escondeLotada) { }

    public static class PrecisaDeEmail extends RuntimeException {
        public PrecisaDeEmail() { super("para abrir a campanha no Descobrir, confirme um e-mail em Configurações › Conta"); }
    }

    @Transactional
    public void divulgar(Long campanhaId, Long usuarioId, Divulgacao d, boolean emailValido) {
        exigeMestre(campanhaId, usuarioId);
        Campanha c = porId(campanhaId);
        if (d.resumo() != null) {
            String r = d.resumo().strip();
            if (r.codePointCount(0, r.length()) > 1500) throw new IllegalArgumentException("o resumo passa de 1500 caracteres");
            c.setResumoPublico(r.isEmpty() ? null : r);
        }
        if (d.frequencia() != null) {
            String f = d.frequencia().strip();
            c.setFrequencia(f.isEmpty() ? null : CorteDeTexto.corta(f, 120));
        }
        if (d.vagas() != null) c.setVagas(Math.clamp(d.vagas(), 0, 99));
        if (d.escondeLotada() != null) c.setEscondeLotada(d.escondeLotada());
        if (d.publica() != null) {
            if (d.publica() && !c.isPublica()) {
                if (!emailValido) throw new PrecisaDeEmail();
                if (c.getResumoPublico() == null) throw new IllegalArgumentException("escreva um resumo antes de abrir a campanha");
                if (c.getVagas() < 1) throw new IllegalArgumentException("diga quantas vagas a campanha tem");
                if (c.isArquivada()) throw new IllegalArgumentException("uma campanha arquivada não aparece no Descobrir");
            }
            c.setPublica(d.publica());
        }
        campanhas.save(c);
    }

    @Transactional
    public void editar(Long campanhaId, Long usuarioId, Edicao e) {
        exigeMestre(campanhaId, usuarioId);
        Campanha c = porId(campanhaId);
        if (e.nome() != null && !e.nome().isBlank()) c.setNome(e.nome().trim());
        if (e.sistema() != null) c.setSistema(e.sistema().trim());
        if (e.descricao() != null) c.setDescricao(e.descricao().trim());
        if (e.tema() != null && !e.tema().isBlank()) c.setTema(e.tema().trim());
        if (e.arquivada() != null) c.setArquivada(e.arquivada());
        if (e.capa() != null) c.setCapa(capaValida(e.capa()));
        if (e.rolagensAbertas() != null) c.setRolagensAbertas(e.rolagensAbertas());
        campanhas.save(c);
    }

    static String capaValida(String capa) {
        String s = capa.trim();
        if (s.isEmpty()) return "";
        if (!s.startsWith("img/") || s.contains("..") || s.contains("\\") || s.length() > 300)
            throw new IllegalArgumentException("a capa precisa ser uma imagem da campanha");
        return s;
    }

    // ---------- membros ----------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> membrosDe(Long campanhaId, Long usuarioId) {
        exigeMembro(campanhaId, usuarioId);
        Campanha c = porId(campanhaId);
        List<Membro> lista = new ArrayList<>(membros.findByCampanhaIdOrderByPapelAscIdAsc(campanhaId));
        lista.sort(Comparator.comparing(Membro::getPapel).thenComparing(Membro::getId));
        Map<Long, Usuario> contas = new HashMap<>();
        usuarios.findAllById(lista.stream().map(Membro::getUsuarioId).toList()).forEach(u -> contas.put(u.getId(), u));
        List<Map<String, Object>> out = new ArrayList<>();
        for (Membro m : lista) {
            Usuario u = contas.get(m.getUsuarioId());
            if (u == null) continue;
            Map<String, Object> x = new LinkedHashMap<>();
            x.put("usuarioId", u.getId());
            x.put("login", u.getLogin());
            x.put("nome", u.getNome());
            x.put("papel", m.getPapel().name());
            x.put("dono", Objects.equals(c.getDonoId(), u.getId()));
            x.put("foto", br.com.grimorio.service.social.PerfilService.versao(u));
            out.add(x);
        }
        return out;
    }

    @Transactional
    public void trocarPapel(Long campanhaId, Long quem, Long alvoId, Papel papel) {
        exigeMestre(campanhaId, quem);
        Campanha c = porId(campanhaId);
        if (Objects.equals(c.getDonoId(), alvoId))
            throw new IllegalArgumentException("o dono da campanha continua mestre");
        Membro m = membros.findByCampanhaIdAndUsuarioId(campanhaId, alvoId)
                .orElseThrow(() -> new IllegalArgumentException("essa pessoa não está na campanha"));
        m.setPapel(papel);
        membros.save(m);
    }

    @Transactional
    public void remover(Long campanhaId, Long quem, Long alvoId) {
        exigeMestre(campanhaId, quem);
        Campanha c = porId(campanhaId);
        if (Objects.equals(c.getDonoId(), alvoId))
            throw new IllegalArgumentException("o dono não pode ser removido da própria campanha");
        membros.findByCampanhaIdAndUsuarioId(campanhaId, alvoId).ifPresent(membros::delete);
    }

    @Transactional
    public void sair(Long campanhaId, Long usuarioId) {
        Campanha c = porId(campanhaId);
        if (Objects.equals(c.getDonoId(), usuarioId))
            throw new IllegalArgumentException("o dono não pode sair da própria campanha; arquive ou apague");
        membros.findByCampanhaIdAndUsuarioId(campanhaId, usuarioId).ifPresent(membros::delete);
    }

    // ---------- convites ----------

    @Transactional
    public Convite criarConvite(Long campanhaId, Long quem, Papel papel, String rotulo,
                                int usosMax, Integer diasValidade) {
        exigeMestre(campanhaId, quem);
        Convite c = new Convite();
        c.setCampanhaId(campanhaId);
        c.setPapel(papel == null ? Papel.JOGADOR : papel);
        c.setRotulo(rotulo == null ? "" : rotulo.trim());
        c.setUsosMax(Math.clamp(usosMax, 1, 50));
        if (diasValidade != null && diasValidade > 0)
            c.setExpiraEm(Instant.now().plusSeconds(86400L * diasValidade));
        c.setToken(token());
        return convites.save(c);
    }

    @Transactional(readOnly = true)
    public List<Convite> convitesDe(Long campanhaId, Long quem) {
        exigeMestre(campanhaId, quem);
        return convites.findByCampanhaIdOrderByCriadoEmDesc(campanhaId);
    }

    @Transactional
    public void apagarConvite(Long campanhaId, Long quem, Long conviteId) {
        exigeMestre(campanhaId, quem);
        convites.findById(conviteId)
                .filter(c -> Objects.equals(c.getCampanhaId(), campanhaId))
                .ifPresent(convites::delete);
    }

    @Transactional
    public Campanha aceitarConvite(String token, Long usuarioId) {
        Convite c = convites.travarPorToken(token == null ? "" : token.trim())
                .orElseThrow(() -> new IllegalArgumentException("convite não encontrado"));
        if (!c.valido()) throw new IllegalArgumentException("esse convite expirou ou já foi usado");
        Campanha camp = porId(c.getCampanhaId());
        if (membros.findByCampanhaIdAndUsuarioId(camp.getId(), usuarioId).isEmpty()) {
            membros.save(new Membro(camp.getId(), usuarioId, c.getPapel()));
            c.setUsos(c.getUsos() + 1);
            convites.save(c);
        }
        return camp;
    }

    private String token() {
        String abc = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 22; i++) sb.append(abc.charAt(SORTE.nextInt(abc.length())));
        return sb.toString();
    }
}
