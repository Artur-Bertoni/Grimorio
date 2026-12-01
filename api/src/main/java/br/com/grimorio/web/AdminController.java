package br.com.grimorio.web;

import br.com.grimorio.model.Membro;
import br.com.grimorio.model.Papel;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.MidiaRepo;
import br.com.grimorio.service.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.*;

/** Contas, campanhas e configuracao do servidor. A rota inteira passa por AdminAutorizacao;
 *  armazenamento e saude moram em AdminSistemaController. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    /* nomes dos campos do formulario de configuracao, lidos e gravados pela tela */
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

    public AdminController(UsuarioService usuarios, ConfigService config, IaService ia, // NOSONAR: a Administracao junta contas, campanhas e configuracao
                           CampanhaRepo campanhas, MembroRepo membros, SuporteService suporte,
                           MidiaRepo midias, List<CanalSse> canais, ApagaCampanhaService apagador) {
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
        /* uma contagem agrupada em vez de uma consulta por conta (era N+1) */
        Map<Long, Long> porConta = new HashMap<>();
        for (Object[] l : membros.campanhasPorUsuario()) porConta.put((Long) l[0], (Long) l[1]);
        List<Map<String, Object>> out = new ArrayList<>();
        for (Usuario u : usuarios.todos()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("login", u.getLogin());
            m.put("nome", u.getNome());
            m.put("admin", u.isAdmin());
            m.put("ativo", u.isAtivo());
            m.put("campanhas", porConta.getOrDefault(u.getId(), 0L).intValue());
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
        return Map.of("ok", true);
    }

    @DeleteMapping("/usuarios/{id}")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        usuarios.remover(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Todas as campanhas, com quem mestra, quantos jogam, o espaco que a midia dela ocupa e quem
     * esta com ela aberta agora. Uma consulta por tabela, nunca uma por campanha.
     */
    @GetMapping("/campanhas")
    public List<Map<String, Object>> todasCampanhas() {
        Map<Long, String> nomes = new HashMap<>();
        for (Usuario u : usuarios.todos()) nomes.put(u.getId(), u.getNome());
        Map<Long, List<String>> mestres = new HashMap<>();
        Map<Long, Integer> jogadores = new HashMap<>();
        for (Membro mb : membros.findAll()) {
            String nome = nomes.get(mb.getUsuarioId());
            /* vinculo de conta que ja nao existe (removida antes de o vinculo sair junto) nao conta */
            if (nome == null) continue;
            if (mb.getPapel() == Papel.MESTRE) mestres.computeIfAbsent(mb.getCampanhaId(), k -> new ArrayList<>()).add(nome);
            else jogadores.merge(mb.getCampanhaId(), 1, Integer::sum);
        }
        Map<Long, long[]> arquivos = new HashMap<>();
        for (Object[] l : midias.totaisPorCampanha())
            arquivos.put((Long) l[0], new long[]{((Number) l[1]).longValue(), ((Number) l[2]).longValue()});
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
            m.put("arquivada", c.isArquivada());
            out.add(m);
        });
        return out;
    }

    /** As contas com a tela de cada campanha aberta, somando o aviso da campanha e o do mapa. */
    private Map<Long, Set<Long>> conectados() {
        Map<Long, Set<Long>> r = new HashMap<>();
        for (CanalSse canal : canais)
            canal.conectados().forEach((cid, uids) -> r.computeIfAbsent(cid, k -> new HashSet<>()).addAll(uids));
        return r;
    }

    /** So campanha sem mestre: as outras, so quem as criou apaga (ApagaCampanhaService confere). */
    @DeleteMapping("/campanhas/{id}")
    public ResponseEntity<Void> apagarCampanha(@PathVariable Long id) throws IOException {
        apagador.apagarSemMestre(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/config")
    public Map<String, Object> lerConfig() {
        Map<String, Object> m = new LinkedHashMap<>();
        /* SMTP: tudo volta menos a senha, como a chave da IA */
        m.put("suporteEmail", suporte.destino());
        m.put("smtpHost", config.get(SuporteService.SMTP_HOST, ""));
        m.put("smtpPorta", config.get(SuporteService.SMTP_PORTA, "587"));
        m.put("smtpUsuario", config.get(SuporteService.SMTP_USUARIO, ""));
        m.put("smtpRemetente", config.get(SuporteService.SMTP_REMETENTE, ""));
        m.put("smtpSenhaSalva", !config.get(SuporteService.SMTP_SENHA, "").isBlank());
        m.put(EMAIL_PROVEDOR, suporte.provedor());
        m.put("emailChaveSalva", !config.get(SuporteService.EMAIL_CHAVE, "").isBlank());
        m.put("emailConfigurado", suporte.envioConfigurado());
        m.put("iaConfigurada", ia.configurada());
        m.put(IA_MODELO, config.get(ConfigService.IA_MODELO, IaService.MODELO_PADRAO));
        m.put(LIMITE_COFRE, config.get(AdminSistemaController.LIMITE_COFRE, ""));
        return m;
    }

    /** So o que veio no corpo muda: a tela manda uma secao por vez. */
    @PutMapping("/config")
    public Map<String, Object> gravarConfig(@RequestBody Map<String, String> body) {
        if (body.containsKey("iaApiKey")) config.set(ConfigService.IA_CHAVE, aparado(body.get("iaApiKey")));
        /* modelo vazio fica vazio: gravar o padrao por extenso congelava o servidor nele, e a troca
           do padrao numa versao nova nao chegava a quem so salvou o formulario */
        if (body.containsKey(IA_MODELO)) config.set(ConfigService.IA_MODELO, aparado(body.get(IA_MODELO)));
        gravarEmail(body);
        if (body.containsKey(LIMITE_COFRE)) config.set(AdminSistemaController.LIMITE_COFRE, limiteGb(body.get(LIMITE_COFRE)));
        return Map.of("ok", true);
    }

    private void gravarEmail(Map<String, String> body) {
        for (String[] k : new String[][]{{"suporteEmail", SuporteService.DESTINO}, {"smtpHost", SuporteService.SMTP_HOST},
                {"smtpPorta", SuporteService.SMTP_PORTA}, {"smtpUsuario", SuporteService.SMTP_USUARIO},
                {"smtpRemetente", SuporteService.SMTP_REMETENTE}}) {
            if (body.containsKey(k[0])) config.set(k[1], aparado(body.get(k[0])));
        }
        if (body.containsKey(EMAIL_PROVEDOR)) {
            String p = aparado(body.get(EMAIL_PROVEDOR)).toLowerCase(Locale.ROOT);
            if (!SuporteService.PROVEDORES.contains(p)) throw new IllegalArgumentException("provedor de e-mail desconhecido");
            config.set(SuporteService.EMAIL_PROVEDOR, p);
        }
        /* chave e senha vazias mantem a que esta salva: o campo nunca vem preenchido do servidor */
        String chave = body.get(EMAIL_CHAVE);
        if (chave != null && !chave.isBlank()) config.set(SuporteService.EMAIL_CHAVE, chave.trim());
        String senha = body.get(SMTP_SENHA);
        if (senha != null && !senha.isEmpty()) config.set(SuporteService.SMTP_SENHA, senha);
    }

    /* vazio ou zero tira o limite; o resto precisa ser um numero positivo de GB */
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

    private static String aparado(String s) {
        return s == null ? "" : s.trim();
    }
}
