package br.com.grimorio.service.social;

import br.com.grimorio.model.Amizade;
import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Membro;
import br.com.grimorio.model.Papel;
import br.com.grimorio.model.PedidoEntrada;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.AmizadeRepo;
import br.com.grimorio.repo.BloqueioRepo;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.MensagemChatRepo;
import br.com.grimorio.repo.PedidoEntradaRepo;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.ConquistaService;
import br.com.grimorio.service.UsuarioService;
import br.com.grimorio.service.media.ArmazenamentoMidia;
import br.com.grimorio.service.media.TipoDeArquivo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

@Service
public class PerfilService {
    private static final Logger log = LoggerFactory.getLogger(PerfilService.class);
    public static final int FOTO_MAX = 512 * 1024;
    private static final String COMUM = "comum";
    private static final Set<String> FORMATOS = Set.of("webp", "png", "jpg", "jpeg");

    private final UsuarioRepo usuarios;
    private final UsuarioService contas;
    private final MembroRepo membros;
    private final CampanhaRepo campanhas;
    private final AmizadeRepo amizades;
    private final BloqueioRepo bloqueios;
    private final PedidoEntradaRepo pedidos;
    private final ArmazenamentoMidia volume;
    private final ConquistaService conquistas;
    private final MensagemChatRepo mensagens;

    public PerfilService(UsuarioRepo usuarios, UsuarioService contas, MembroRepo membros, CampanhaRepo campanhas, // NOSONAR
                         AmizadeRepo amizades, BloqueioRepo bloqueios, PedidoEntradaRepo pedidos, ArmazenamentoMidia volume,
                         ConquistaService conquistas, MensagemChatRepo mensagens) {
        this.mensagens = mensagens;
        this.usuarios = usuarios;
        this.contas = contas;
        this.membros = membros;
        this.campanhas = campanhas;
        this.amizades = amizades;
        this.bloqueios = bloqueios;
        this.pedidos = pedidos;
        this.volume = volume;
        this.conquistas = conquistas;
    }

    /* ---------- FOTO ---------- */

    static final String PERFIL = "perfil/";
    public static final String GRUPO = "grupo/";

    static String chave(String hash) {
        return PERFIL + hash;
    }

    public static String versao(Usuario u) {
        return u.getFoto() == null ? null : u.getFoto().substring(0, 12);
    }

    public String trocarFoto(Long uid, String nome, byte[] bytes) throws IOException {
        String hash = guardaImagem(PERFIL, nome, bytes);
        soltaSeOrfa(contas.trocarFoto(uid, hash));
        return hash.substring(0, 12);
    }

    public String guardaImagem(String pasta, String nome, byte[] bytes) throws IOException {
        if (bytes == null || bytes.length == 0) throw new IllegalArgumentException("escolha uma imagem");
        if (bytes.length > FOTO_MAX) throw new IllegalArgumentException("a foto passa de 512 KB");
        if (!FORMATOS.contains(TipoDeArquivo.extensao(nome))) throw new IllegalArgumentException("envie uma foto WEBP, PNG ou JPG");
        TipoDeArquivo.confereImagem(nome, bytes);
        String hash = sha256(bytes);
        if (!volume.cofre().existe(pasta + hash)) {
            Path tmp = Files.createTempFile(volume.raizGeral(), "foto", ".parcial");
            try {
                Files.write(tmp, bytes);
                volume.cofre().guardar(pasta + hash, tmp, true);
            } finally {
                Files.deleteIfExists(tmp);
            }
        }
        return hash;
    }

    public void apagaImagem(String pasta, String hash) {
        try {
            volume.cofre().apagar(pasta + hash);
        } catch (IOException e) {
            log.warn("Foto antiga nao saiu do cofre: {}", e.toString());
        }
    }

    public void tirarFoto(Long uid) {
        soltaSeOrfa(contas.trocarFoto(uid, null));
    }

    public void soltaSeOrfa(String hash) {
        if (hash == null || contas.fotoEmUso(hash)) return;
        apagaImagem(PERFIL, hash);
    }

    public record Foto(byte[] bytes, String tipo, String hash) { } // NOSONAR

    public Optional<Foto> foto(Long uid) throws IOException {
        Usuario u = usuarios.findById(uid).orElse(null);
        if (u == null || u.getFoto() == null) return Optional.empty();
        return leImagem(PERFIL, u.getFoto());
    }

    public Optional<Foto> leImagem(String pasta, String hash) throws IOException {
        try (InputStream in = volume.cofre().abrir(pasta + hash)) {
            byte[] b = in.readNBytes(FOTO_MAX + 1);
            return Optional.of(new Foto(b, tipo(b), hash));
        } catch (java.nio.file.NoSuchFileException _) {
            return Optional.empty();
        }
    }

    private static String tipo(byte[] b) {
        if (b.length > 3 && (b[0] & 0xff) == 0x89 && b[1] == 'P') return "image/png";
        if (b.length > 2 && (b[0] & 0xff) == 0xff && (b[1] & 0xff) == 0xd8) return "image/jpeg";
        return "image/webp";
    }

    private static String sha256(byte[] b) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(b));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }

    /* ---------- QUEM PODE VER ---------- */

    @Transactional(readOnly = true)
    public boolean podeVer(Long eu, Long alvo) {
        return ve(eu, alvo);
    }

    private boolean ve(Long eu, Long alvo) {
        if (Objects.equals(eu, alvo) || ehAdmin(eu) || adminQueEscreveu(eu, alvo)) return true;
        if (bloqueios.findByQuemIdAndAlvoId(alvo, eu).isPresent()) return false;
        if (dividemMesa(eu, alvo) || !amizades.entre(eu, alvo).isEmpty()) return true;
        if (pediram(eu, alvo) || pediram(alvo, eu)) return true;
        return campanhas.existsByDonoIdAndPublicaTrueAndArquivadaFalse(alvo);
    }

    public boolean ehAdmin(Long uid) {
        return usuarios.findById(uid).map(u -> u.isAdmin() && u.isAtivo()).orElse(false);
    }

    private boolean adminQueEscreveu(Long eu, Long alvo) {
        return ehAdmin(alvo) && mensagens.temConversa(eu, alvo);
    }

    public boolean falaComAdmin(Long eu, Long outro) {
        return !Objects.equals(eu, outro) && (ehAdmin(eu) || adminQueEscreveu(eu, outro));
    }

    public boolean dividemMesa(Long a, Long b) {
        Set<Long> deA = new HashSet<>();
        for (Membro m : membros.findByUsuarioId(a)) deA.add(m.getCampanhaId());
        for (Membro m : membros.findByUsuarioId(b)) if (deA.contains(m.getCampanhaId())) return true;
        return false;
    }

    private boolean pediram(Long quemPediu, Long mestre) {
        for (PedidoEntrada p : pedidos.findByUsuarioIdAndEstado(quemPediu, PedidoEntrada.PENDENTE)) {
            if (membros.findByCampanhaIdAndUsuarioId(p.getCampanhaId(), mestre).map(m -> m.getPapel() == Papel.MESTRE).orElse(false))
                return true;
        }
        return false;
    }

    /* ---------- PERFIL ---------- */

    public static Map<String, Object> cartao(Usuario u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("nome", u.nomeVisivel());
        m.put("login", u.getLogin());
        m.put("foto", versao(u));
        List<String> selos = u.selos();
        if (!selos.isEmpty()) m.put("selos", selos);
        return m;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> perfil(Long eu, Long alvo, boolean comoOutros) {
        Usuario u = usuarios.findById(alvo).filter(Usuario::isAtivo).orElse(null);
        if (u == null || !ve(eu, alvo)) throw new NaoAchado();
        boolean proprio = Objects.equals(eu, alvo);
        Map<String, Object> m = cartao(u);
        m.put("bio", u.getBio() == null ? "" : u.getBio());
        m.put("sistemas", u.listaDeSistemas());
        m.put("eu", proprio);
        m.put("todas", u.isPerfilTodas());
        m.put("campanhas", campanhasDoPerfil(eu, u, proprio && comoOutros));
        m.put("emComum", emComum(eu, alvo));
        m.put("amizade", Objects.equals(eu, alvo) ? "eu" : relacao(eu, alvo));
        m.put("desde", u.getCriadoEm().toEpochMilli());
        m.put("insignias", conquistas.doPerfil(alvo));
        if (u.getPerfilTema() != null) m.put("tema", u.getPerfilTema());
        if (!proprio && falaComAdmin(eu, alvo)) m.put("falaComAdmin", true);
        Map<String, Object> contato = contato(eu, u);
        if (!contato.isEmpty()) m.put("contato", contato);
        return m;
    }

    private static boolean temContato(Usuario u) {
        return (u.isMostraWhatsapp() && u.getTelefone() != null) || (u.isMostraDiscord() && u.getDiscordId() != null)
                || (u.isMostraGoogle() && u.getGoogleEmail() != null);
    }

    private Map<String, Object> contato(Long eu, Usuario u) {
        if (!temContato(u)) return Map.of();
        boolean perto = Objects.equals(eu, u.getId())
                || (!bloqueios.algumEntre(eu, u.getId()) && (amizades.entre(eu, u.getId()).stream().anyMatch(Amizade::aceita) || dividemMesa(eu, u.getId())));
        if (!perto) return Map.of();
        Map<String, Object> c = new LinkedHashMap<>();
        if (u.isMostraWhatsapp() && u.getTelefone() != null) c.put("whatsapp", u.getTelefone().replace("+", ""));
        if (u.isMostraDiscord() && u.getDiscordId() != null) {
            c.put("discord", u.getDiscordId());
            c.put("discordNome", u.getDiscordNome() == null ? "" : u.getDiscordNome());
        }
        if (u.isMostraGoogle() && u.getGoogleEmail() != null) c.put("email", u.getGoogleEmail());
        return c;
    }

    String relacao(Long eu, Long alvo) {
        if (bloqueios.findByQuemIdAndAlvoId(eu, alvo).isPresent()) return "bloqueado";
        return amizades.entre(eu, alvo).stream().findFirst().map(a -> situacao(a, eu)).orElse("nenhuma");
    }

    private static String situacao(Amizade a, Long eu) {
        if (a.aceita()) return "amigo";
        return Objects.equals(a.getDeId(), eu) ? "enviado" : "recebido";
    }

    private Set<Long> amigosDe(Long u) {
        Set<Long> s = new HashSet<>();
        for (Amizade a : amizades.deQuem(u)) if (a.aceita()) s.add(a.outro(u));
        return s;
    }

    private List<Map<String, Object>> emComum(Long eu, Long alvo) {
        if (Objects.equals(eu, alvo)) return List.of();
        Set<Long> ambos = amigosDe(eu);
        ambos.retainAll(amigosDe(alvo));
        ambos.remove(eu);
        ambos.remove(alvo);
        if (ambos.isEmpty()) return List.of();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Usuario x : usuarios.findAllById(ambos)) {
            if (x.isAtivo() && !bloqueios.algumEntre(eu, x.getId())) out.add(cartao(x));
        }
        out.sort((a, b) -> String.valueOf(a.get("nome")).compareToIgnoreCase(String.valueOf(b.get("nome"))));
        return out;
    }

    private List<Map<String, Object>> campanhasDoPerfil(Long eu, Usuario u, boolean comoOutros) {
        Map<Long, Papel> dele = new LinkedHashMap<>();
        for (Membro m : membros.findByUsuarioId(u.getId())) dele.put(m.getCampanhaId(), m.getPapel());
        Set<Long> minhas = new HashSet<>();
        if (!comoOutros) for (Membro m : membros.findByUsuarioId(eu)) minhas.add(m.getCampanhaId());
        boolean todas = u.isPerfilTodas() || (!comoOutros && Objects.equals(eu, u.getId()));
        List<Map<String, Object>> out = new ArrayList<>();
        if (dele.isEmpty()) return out;
        for (Campanha c : campanhas.findByIdInOrderByNomeAsc(new ArrayList<>(dele.keySet()))) {
            boolean comum = minhas.contains(c.getId());
            boolean publica = c.isPublica() && !c.isArquivada();
            if (escondida(c, comum, todas, publica)) continue;
            Map<String, Object> x = new LinkedHashMap<>();
            x.put("id", c.getId());
            x.put("nome", c.getNome());
            x.put("sistema", c.getSistema() == null ? "" : c.getSistema());
            x.put("papel", dele.get(c.getId()).name());
            x.put("publica", publica);
            x.put(COMUM, comum);
            out.add(x);
        }
        out.sort((a, b) -> Boolean.compare((Boolean) b.get(COMUM), (Boolean) a.get(COMUM)));
        return out;
    }

    private static boolean escondida(Campanha c, boolean comum, boolean todas, boolean publica) {
        if (comum) return false;
        return c.isArquivada() || (!todas && !publica);
    }

    public static class NaoAchado extends RuntimeException {
        public NaoAchado() { super("perfil não encontrado"); }
    }
}
