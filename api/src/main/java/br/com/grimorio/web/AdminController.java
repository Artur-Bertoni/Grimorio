package br.com.grimorio.web;

import br.com.grimorio.model.Membro;
import br.com.grimorio.model.Papel;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.DocumentoRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.MidiaRepo;
import br.com.grimorio.service.*;
import br.com.grimorio.service.social.AgendaService;
import br.com.grimorio.service.social.GrupoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private static final String IA_MODELO = "iaModelo";
    private static final String EMAIL_PROVEDOR = "emailProvedor";
    private static final String EMAIL_CHAVE = "emailChave";
    private static final String SMTP_SENHA = "smtpSenha";
    private static final String LIMITE_COFRE = "cofreLimiteGb";

    private final UsuarioService usuarios;
    private final ConfigService config;
    private final IaService ia;
    private final CampanhaRepo campanhas;
    private final MembroRepo membros;
    private final SuporteService suporte;
    private final MidiaRepo midias;
    private final List<CanalSse> canais;
    private final ApagaCampanhaService apagador;
    private final DocumentoRepo documentos;
    private final GrupoService grupos;
    private final ConquistaService conquistas;
    private final AgendaService agenda;
    private final br.com.grimorio.service.social.ModeracaoService moderacao;
    private static final String DISCORD_ID = "discordId";
    private static final String GOOGLE_ID = "googleId";
    private final br.com.grimorio.config.AppProps props;

    public AdminController(UsuarioService usuarios, ConfigService config, IaService ia, // NOSONAR
                           CampanhaRepo campanhas, MembroRepo membros, SuporteService suporte,
                           MidiaRepo midias, List<CanalSse> canais, ApagaCampanhaService apagador,
                           DocumentoRepo documentos, GrupoService grupos, ConquistaService conquistas, AgendaService agenda,
                           br.com.grimorio.config.AppProps props, br.com.grimorio.service.social.ModeracaoService moderacao) {
        this.moderacao = moderacao;
        this.documentos = documentos;
        this.grupos = grupos;
        this.conquistas = conquistas;
        this.agenda = agenda;
        this.props = props;
        this.midias = midias;
        this.canais = canais;
        this.apagador = apagador;
        this.usuarios = usuarios;
        this.config = config;
        this.ia = ia;
        this.campanhas = campanhas;
        this.membros = membros;
        this.suporte = suporte;
    }

    @GetMapping("/usuarios")
    public List<Map<String, Object>> listar() {
        Map<Long, Long> porConta = new HashMap<>();
        for (Object[] l : membros.campanhasPorUsuario()) porConta.put((Long) l[0], (Long) l[1]);
        Map<Long, Long> denuncias = moderacao.denunciasPorConta();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Usuario u : usuarios.todos()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("login", u.getLogin());
            m.put("nome", u.getNome());
            m.put("admin", u.isAdmin());
            m.put("ativo", u.isAtivo());
            m.put("apoiador", u.isApoiador());
            m.put("foto", br.com.grimorio.service.social.PerfilService.versao(u));
            m.put("denuncias", denuncias.getOrDefault(u.getId(), 0L));
            if (u.estaBloqueada()) {
                m.put("bloqueada", true);
                m.put("bloqueadaAte", u.getBloqueadaAte() == null ? null : u.getBloqueadaAte().toEpochMilli());
                m.put("bloqueioMotivo", u.getBloqueioMotivo());
            }
            m.put("campanhas", porConta.getOrDefault(u.getId(), 0L).intValue());
            m.put("criadaEm", u.getCriadoEm() == null ? null : u.getCriadoEm().toEpochMilli());
            out.add(m);
        }
        return out;
    }

    public static class NovoUsuario {
        public String login;
        public String nome;
        public String senha;
        public Boolean admin;
        public Boolean ativo;
        public Boolean apoiador;
    }

    @PostMapping("/usuarios")
    public Map<String, Object> criar(@RequestBody NovoUsuario n) {
        Usuario u = usuarios.criar(n.login, n.nome, n.senha, Boolean.TRUE.equals(n.admin));
        return Map.of("id", u.getId());
    }

    @PutMapping("/usuarios/{id}")
    public Map<String, Object> editar(@PathVariable Long id, @RequestBody NovoUsuario n) {
        if (n.nome != null) usuarios.renomear(id, n.nome);
        if (n.senha != null && !n.senha.isBlank()) usuarios.trocarSenha(id, n.senha);
        if (n.ativo != null) usuarios.ativo(id, n.ativo);
        if (n.admin != null) usuarios.admin(id, n.admin);
        if (n.apoiador != null) conquistas.mudou(usuarios.apoiador(id, n.apoiador));
        return Map.of("ok", true);
    }

    @DeleteMapping("/usuarios/{id}")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        usuarios.remover(id);
        grupos.saiDeTodos(id);
        conquistas.apagaDe(id);
        agenda.apagaDe(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/campanhas")
    public List<Map<String, Object>> todasCampanhas() {
        Map<Long, String> nomes = new HashMap<>();
        for (Usuario u : usuarios.todos()) nomes.put(u.getId(), u.getNome());
        Map<Long, List<String>> mestres = new HashMap<>();
        Map<Long, Integer> jogadores = new HashMap<>();
        for (Membro mb : membros.findAll()) {
            String nome = nomes.get(mb.getUsuarioId());
            if (nome == null) continue;
            if (mb.getPapel() == Papel.MESTRE) mestres.computeIfAbsent(mb.getCampanhaId(), k -> new ArrayList<>()).add(nome);
            else jogadores.merge(mb.getCampanhaId(), 1, Integer::sum);
        }
        Map<Long, long[]> arquivos = new HashMap<>();
        for (Object[] l : midias.totaisPorCampanha())
            arquivos.put((Long) l[0], new long[]{((Number) l[1]).longValue(), ((Number) l[2]).longValue()});
        Map<Long, Instant> gravacoes = new HashMap<>();
        for (Object[] l : documentos.ultimaGravacaoPorCampanha())
            if (l[1] != null) gravacoes.put((Long) l[0], (Instant) l[1]);
        Map<Long, Set<Long>> agora = conectados();
        List<Map<String, Object>> out = new ArrayList<>();
        campanhas.findAllByOrderByNomeAsc().forEach(c -> {
            long[] a = arquivos.getOrDefault(c.getId(), new long[2]);
            List<String> ms = mestres.getOrDefault(c.getId(), List.of());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("nome", c.getNome());
            m.put("sistema", c.getSistema());
            m.put("mestres", ms);
            m.put("dono", nomes.get(c.getDonoId()));
            m.put("jogadores", jogadores.getOrDefault(c.getId(), 0));
            m.put("arquivos", a[0]);
            m.put("bytes", a[1]);
            m.put("conectados", agora.getOrDefault(c.getId(), Set.of()).size());
            m.put("criadaEm", c.getCriadoEm() == null ? null : c.getCriadoEm().toEpochMilli());
            Instant uso = maisRecente(c.getAcessadaEm(), gravacoes.get(c.getId()));
            m.put("acessadaEm", uso == null ? null : uso.toEpochMilli());
            m.put("arquivada", c.isArquivada());
            out.add(m);
        });
        return out;
    }

    private static Instant maisRecente(Instant a, Instant b) {
        if (a == null) return b;
        if (b == null) return a;
        return a.isAfter(b) ? a : b;
    }

    private Map<Long, Set<Long>> conectados() {
        Map<Long, Set<Long>> r = new HashMap<>();
        for (CanalSse canal : canais)
            canal.conectados().forEach((cid, uids) -> r.computeIfAbsent(cid, k -> new HashSet<>()).addAll(uids));
        return r;
    }

    @DeleteMapping("/campanhas/{id}")
    public ResponseEntity<Void> apagarCampanha(@PathVariable Long id) throws IOException {
        apagador.apagarSemMestre(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/config")
    public Map<String, Object> lerConfig() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("suporteEmail", suporte.destino());
        m.put("smtpHost", config.get(SuporteService.SMTP_HOST, ""));
        m.put("smtpPorta", config.get(SuporteService.SMTP_PORTA, "587"));
        m.put("smtpUsuario", config.get(SuporteService.SMTP_USUARIO, ""));
        m.put("smtpRemetente", config.get(SuporteService.SMTP_REMETENTE, ""));
        m.put("smtpSenhaSalva", !config.get(SuporteService.SMTP_SENHA, "").isBlank());
        m.put(EMAIL_PROVEDOR, suporte.provedor());
        m.put("emailChaveSalva", !config.get(SuporteService.EMAIL_CHAVE, "").isBlank());
        m.put("emailConfigurado", suporte.envioPreenchido());
        m.put("iaConfigurada", ia.chaveSalva());
        for (Map.Entry<String, String> e : ConfigService.CHAVES_DE_LIGAR.entrySet()) m.put(e.getKey(), config.ligada(e.getValue()));
        m.put(IA_MODELO, config.get(ConfigService.IA_MODELO, IaService.MODELO_PADRAO));
        m.put(LIMITE_COFRE, config.get(AdminSistemaController.LIMITE_COFRE, ""));
        m.put(DISCORD_ID, config.get(ConfigService.DISCORD_ID, ""));
        m.put("discordSegredoSalvo", !config.get(ConfigService.DISCORD_SEGREDO, "").isBlank());
        m.put("discordVolta", EntradaExternaController.enderecoDeVolta(props, UsuarioService.DISCORD));
        m.put(GOOGLE_ID, config.get(ConfigService.GOOGLE_ID, ""));
        m.put("googleSegredoSalvo", !config.get(ConfigService.GOOGLE_SEGREDO, "").isBlank());
        m.put("googleVolta", EntradaExternaController.enderecoDeVolta(props, UsuarioService.GOOGLE));
        return m;
    }

    @PutMapping("/config")
    public Map<String, Object> gravarConfig(@RequestBody Map<String, String> body) {
        if (body.containsKey("iaApiKey")) config.set(ConfigService.IA_CHAVE, aparado(body.get("iaApiKey")));
        if (body.containsKey(IA_MODELO)) config.set(ConfigService.IA_MODELO, aparado(body.get(IA_MODELO)));
        gravarEmail(body);
        for (Map.Entry<String, String> e : ConfigService.CHAVES_DE_LIGAR.entrySet()) {
            if (body.containsKey(e.getKey())) config.set(e.getValue(), ligado(body.get(e.getKey())) ? "1" : "0");
        }
        if (body.containsKey(DISCORD_ID)) config.set(ConfigService.DISCORD_ID, aparado(body.get(DISCORD_ID)));
        String segredo = body.get("discordSegredo");
        if (segredo != null && !segredo.isBlank()) config.set(ConfigService.DISCORD_SEGREDO, segredo.trim());
        if (body.containsKey(GOOGLE_ID)) config.set(ConfigService.GOOGLE_ID, aparado(body.get(GOOGLE_ID)));
        String segredoG = body.get("googleSegredo");
        if (segredoG != null && !segredoG.isBlank()) config.set(ConfigService.GOOGLE_SEGREDO, segredoG.trim());
        if (body.containsKey(LIMITE_COFRE)) config.set(AdminSistemaController.LIMITE_COFRE, limiteGb(body.get(LIMITE_COFRE)));
        return Map.of("ok", true);
    }

    private void gravarEmail(Map<String, String> body) {
        for (String[] k : new String[][]{{"suporteEmail", SuporteService.CHAVE_DO_DESTINO}, {"smtpHost", SuporteService.SMTP_HOST},
                {"smtpPorta", SuporteService.SMTP_PORTA}, {"smtpUsuario", SuporteService.SMTP_USUARIO},
                {"smtpRemetente", SuporteService.SMTP_REMETENTE}}) {
            if (body.containsKey(k[0])) config.set(k[1], aparado(body.get(k[0])));
        }
        if (body.containsKey(EMAIL_PROVEDOR)) {
            String p = aparado(body.get(EMAIL_PROVEDOR)).toLowerCase(Locale.ROOT);
            if (!SuporteService.PROVEDORES.contains(p)) throw new IllegalArgumentException("provedor de e-mail desconhecido");
            config.set(SuporteService.EMAIL_PROVEDOR, p);
        }
        String chave = body.get(EMAIL_CHAVE);
        if (chave != null && !chave.isBlank()) config.set(SuporteService.EMAIL_CHAVE, chave.trim());
        String senha = body.get(SMTP_SENHA);
        if (senha != null && !senha.isEmpty()) config.set(SuporteService.SMTP_SENHA, senha);
    }


    private static String limiteGb(String s) {
        String v = aparado(s).replace(',', '.');
        if (v.isEmpty()) return "";
        try {
            double gb = Double.parseDouble(v);
            if (gb < 0 || gb > 1_000_000) throw new IllegalArgumentException("o limite do bucket vai de 0 a 1.000.000 GB");
            return gb == 0 ? "" : v;
        } catch (NumberFormatException _) {
            throw new IllegalArgumentException("o limite do bucket precisa ser um número de GB");
        }
    }

    private static boolean ligado(String s) {
        String v = aparado(s).toLowerCase(Locale.ROOT);
        if (v.equals("1") || v.equals("true")) return true;
        if (v.equals("0") || v.equals("false")) return false;
        throw new IllegalArgumentException("ligado precisa ser 1 ou 0");
    }

    private static String aparado(String s) {
        return s == null ? "" : s.trim();
    }
}
