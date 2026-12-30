package br.com.grimorio.service.social;

import br.com.grimorio.model.Denuncia;
import br.com.grimorio.model.Grupo;
import br.com.grimorio.model.MensagemChat;
import br.com.grimorio.model.MensagemGrupo;
import br.com.grimorio.model.RegistroSensivel;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.DenunciaRepo;
import br.com.grimorio.repo.GrupoMembroRepo;
import br.com.grimorio.repo.GrupoRepo;
import br.com.grimorio.repo.MensagemChatRepo;
import br.com.grimorio.repo.MensagemGrupoRepo;
import br.com.grimorio.repo.RegistroSensivelRepo;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.CorteDeTexto;
import br.com.grimorio.service.SuporteService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class ModeracaoService {
    public static final int TRECHO_MAX = 30;
    private static final int POR_LEITURA = 100;
    private static final int MOTIVO_MIN = 20;
    private static final Duration GUARDA = Duration.ofDays(365);
    private static final Map<String, String> TIPOS = tipos();
    private static final String LER = "ler-conversa";

    private final DenunciaRepo denuncias;
    private final RegistroSensivelRepo registros;
    private final UsuarioRepo usuarios;
    private final MensagemChatRepo mensagens;
    private final MensagemGrupoRepo doGrupo;
    private final GrupoRepo grupos;
    private final GrupoMembroRepo membrosDoGrupo;
    private final PerfilService perfis;
    private final SuporteService suporte;
    private final ObjectMapper json = JsonMapper.builder().build();

    public ModeracaoService(DenunciaRepo denuncias, RegistroSensivelRepo registros, UsuarioRepo usuarios, // NOSONAR
                            MensagemChatRepo mensagens, MensagemGrupoRepo doGrupo, GrupoRepo grupos,
                            GrupoMembroRepo membrosDoGrupo, PerfilService perfis, SuporteService suporte) {
        this.denuncias = denuncias;
        this.registros = registros;
        this.usuarios = usuarios;
        this.mensagens = mensagens;
        this.doGrupo = doGrupo;
        this.grupos = grupos;
        this.membrosDoGrupo = membrosDoGrupo;
        this.perfis = perfis;
        this.suporte = suporte;
    }

    private static Map<String, String> tipos() {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("ofensa", "Ofensas ou assédio");
        m.put("odio", "Discurso de ódio ou preconceito");
        m.put("ameaca", "Ameaça ou violência");
        m.put("menor", "Risco a criança ou adolescente");
        m.put("sexual", "Conteúdo sexual indesejado");
        m.put("golpe", "Golpe, spam ou venda");
        m.put("falsa", "Finge ser outra pessoa");
        m.put("perfil", "Foto, nome ou texto impróprio no perfil");
        m.put("outro", "Outro motivo");
        return Collections.unmodifiableMap(m);
    }

    /* ---------- DENUNCIAR ---------- */

    public record Pedido(String tipo, String texto, Long grupo, Long mensagem, Integer quantas) { }

    @Transactional
    public Map<String, Object> denuncia(Usuario eu, Long alvoId, Pedido p) {
        Usuario alvo = usuarios.findById(alvoId).orElseThrow(PerfilService.NaoAchado::new);
        if (Objects.equals(alvo.getId(), eu.getId())) throw new IllegalArgumentException("essa conta é a sua");
        boolean noGrupo = p.grupo() != null && estaNoGrupo(eu.getId(), p.grupo());
        if (!noGrupo && !perfis.podeVer(eu.getId(), alvoId)) throw new PerfilService.NaoAchado();
        String nomeDoTipo = TIPOS.get(p.tipo());
        if (nomeDoTipo == null) throw new IllegalArgumentException("escolha o motivo da denúncia");
        if (denuncias.existsByQuemIdAndAlvoIdAndCriadoEmAfter(eu.getId(), alvoId, Instant.now().minus(Duration.ofMinutes(2))))
            throw new IllegalArgumentException("você acabou de denunciar essa conta; espere um pouco para mandar outra");
        String texto = p.texto() == null ? "" : CorteDeTexto.corta(p.texto().strip(), 2000);
        Denuncia d = new Denuncia(eu.getId(), alvoId, p.tipo(), texto.isEmpty() ? null : texto);
        int quantas = p.quantas() == null ? 0 : Math.clamp(p.quantas(), 0, TRECHO_MAX);
        List<Map<String, Object>> trecho = trecho(eu.getId(), alvoId, p, noGrupo, quantas);
        if (!trecho.isEmpty()) d.anexa(noGrupo ? p.grupo() : null, json.writeValueAsString(trecho));
        d = denuncias.save(d);
        StringBuilder corpo = new StringBuilder("Denúncia de ").append(alvo.nomeVisivel()).append(" (").append(alvo.getLogin())
                .append("). Motivo: ").append(nomeDoTipo).append('.');
        if (!texto.isEmpty()) corpo.append("\n\n").append(texto);
        if (!trecho.isEmpty()) corpo.append("\n\nCom ").append(trecho.size())
                .append(trecho.size() == 1 ? " mensagem anexada" : " mensagens anexadas")
                .append(", para ler em Administração › Chamados.");
        suporte.abrirDenuncia(eu, "Denúncia: " + nomeDoTipo, corpo.toString(), d.getId(), paraOsAdmins());
        return Map.of("ok", true, "anexadas", trecho.size());
    }

    private List<String> paraOsAdmins() {
        return usuarios.findByAdminTrue().stream()
                .filter(a -> a.isAtivo() && br.com.grimorio.service.UsuarioService.emailValido(a, suporte.envioConfigurado()))
                .map(Usuario::getEmail).toList();
    }

    private boolean estaNoGrupo(Long uid, Long gid) {
        return membrosDoGrupo.findByGrupoIdAndUsuarioId(gid, uid).isPresent();
    }

    private List<Map<String, Object>> trecho(Long eu, Long alvo, Pedido p, boolean noGrupo, int quantas) {
        if (quantas < 1) return List.of();
        long ate = p.mensagem() == null ? Long.MAX_VALUE : p.mensagem() + 1;
        List<Linha> l = noGrupo
                ? doGrupo.doGrupo(p.grupo(), ate, PageRequest.of(0, quantas)).stream().map(Linha::de).toList()
                : mensagens.conversa(eu, alvo, ate, PageRequest.of(0, quantas)).stream().map(Linha::de).toList();
        return nomeia(l);
    }

    /* ---------- LEITURA ---------- */

    private record Linha(Long id, Long de, String texto, String original, Instant em) {
        static Linha de(MensagemChat m) { return new Linha(m.getId(), m.getDeId(), m.getTexto(), m.getTextoOriginal(), m.getCriadoEm()); }
        static Linha de(MensagemGrupo m) { return new Linha(m.getId(), m.getDeId(), m.getTexto(), m.getTextoOriginal(), m.getCriadoEm()); }
    }

    private List<Map<String, Object>> nomeia(List<Linha> maisNovasPrimeiro) {
        List<Linha> l = new ArrayList<>(maisNovasPrimeiro);
        Collections.reverse(l);
        Map<Long, String> nomes = new HashMap<>();
        usuarios.findAllById(l.stream().map(Linha::de).distinct().toList()).forEach(u -> nomes.put(u.getId(), u.nomeVisivel()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (Linha x : l) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", x.id());
            m.put("de", x.de());
            m.put("nome", nomes.getOrDefault(x.de(), "Conta apagada"));
            m.put("texto", x.texto());
            if (x.original() != null) m.put("original", x.original());
            m.put("em", x.em().toEpochMilli());
            out.add(m);
        }
        return out;
    }

    @Transactional
    public Map<String, Object> trechoDaDenuncia(Usuario admin, Long id) {
        esqueceAntigos();
        Denuncia d = denuncias.findById(id).orElseThrow(PerfilService.NaoAchado::new);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("tipo", TIPOS.getOrDefault(d.getTipo(), d.getTipo()));
        m.put("texto", d.getTexto() == null ? "" : d.getTexto());
        m.put("quem", cartao(d.getQuemId()));
        m.put("alvo", cartao(d.getAlvoId()));
        if (d.getTrecho() != null) {
            JsonNode t = json.readTree(d.getTrecho());
            m.put("mensagens", t);
            registros.save(new RegistroSensivel(admin.getId(), "ler-denuncia", "Denúncia " + d.getId(), null));
        }
        return m;
    }

    private Object cartao(Long uid) {
        return usuarios.findById(uid).map(PerfilService::cartao).orElse(null);
    }

    @Transactional
    public Map<String, Object> leFormal(Usuario admin, Usuario a, Usuario b, Long gid, String motivo, Long antes) {
        String m = motivo == null ? "" : motivo.strip();
        if (m.length() < MOTIVO_MIN) throw new IllegalArgumentException("escreva o motivo com pelo menos " + MOTIVO_MIN + " letras");
        long ate = antes == null ? Long.MAX_VALUE : antes;
        PageRequest pagina = PageRequest.of(0, POR_LEITURA + 1);
        List<Linha> l;
        String alvo;
        if (gid != null) {
            Grupo g = grupos.findById(gid).orElseThrow(() -> new IllegalArgumentException("não achei esse grupo"));
            alvo = "Grupo " + g.getNome() + " (" + g.getId() + ")";
            l = doGrupo.doGrupo(gid, ate, pagina).stream().map(Linha::de).toList();
        } else {
            if (Objects.equals(a.getId(), b.getId())) throw new IllegalArgumentException("escolha duas contas diferentes");
            alvo = "Conversa de " + a.getLogin() + " e " + b.getLogin();
            l = mensagens.conversa(a.getId(), b.getId(), ate, pagina).stream().map(Linha::de).toList();
        }
        registra(admin.getId(), LER, alvo, m);
        boolean mais = l.size() > POR_LEITURA;
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("alvo", alvo);
        r.put("mais", mais);
        r.put("mensagens", nomeia(mais ? l.subList(0, POR_LEITURA) : l));
        return r;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> gruposDe(Usuario u) {
        List<Map<String, Object>> out = new ArrayList<>();
        membrosDoGrupo.findByUsuarioId(u.getId()).forEach(gm -> grupos.findById(gm.getGrupoId())
                .ifPresent(g -> out.add(Map.of("id", g.getId(), "nome", g.getNome()))));
        return out;
    }

    private void esqueceAntigos() {
        denuncias.esqueceTrechos(Instant.now().minus(GUARDA));
    }

    /* ---------- REGISTRO ---------- */

    @Transactional
    public void registra(Long admin, String acao, String alvo, String motivo) {
        registros.save(new RegistroSensivel(admin, acao, CorteDeTexto.corta(alvo, 300), motivo == null ? null : CorteDeTexto.corta(motivo, 1000)));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> registro() {
        List<RegistroSensivel> l = registros.findTop100ByOrderByIdDesc();
        Map<Long, String> nomes = new HashMap<>();
        usuarios.findAllById(l.stream().map(RegistroSensivel::getQuemId).distinct().toList())
                .forEach(u -> nomes.put(u.getId(), u.nomeVisivel()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (RegistroSensivel r : l) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("quem", nomes.getOrDefault(r.getQuemId(), "Conta apagada"));
            m.put("acao", r.getAcao());
            m.put("alvo", r.getAlvo());
            m.put("motivo", r.getMotivo() == null ? "" : r.getMotivo());
            m.put("em", r.getCriadoEm().toEpochMilli());
            out.add(m);
        }
        return out;
    }

    @Transactional(readOnly = true)
    public Map<Long, Long> denunciasPorConta() {
        Map<Long, Long> m = new HashMap<>();
        for (Object[] l : denuncias.porAlvo()) m.put((Long) l[0], (Long) l[1]);
        return m;
    }
}
