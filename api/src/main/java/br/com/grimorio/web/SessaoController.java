package br.com.grimorio.web;

import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Auditoria;
import br.com.grimorio.security.ContaDoPedido;
import br.com.grimorio.security.Freio;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.ConfigService;
import br.com.grimorio.service.MetricaService;
import br.com.grimorio.service.UsuarioService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.locks.ReentrantLock;

@RestController
@RequestMapping("/api")
public class SessaoController {
    private final Atual atual;
    private final ConfigService config;
    private final UsuarioService usuarios;
    private final CampanhaService campanhas;
    private final MetricaService metricas;

    private static final int CADASTROS_POR_HORA = 10;
    private static final int VISITAS_POR_HORA = 120;
    private static final String LOGIN = "login";
    private static final String CODIGO = "codigo";

    private final Freio freio;
    private final ReentrantLock primeiraConta = new ReentrantLock();

    public SessaoController(Atual atual, ConfigService config, UsuarioService usuarios,
                            CampanhaService campanhas, MetricaService metricas, Freio freio) {
        this.freio = freio;
        this.atual = atual;
        this.config = config;
        this.usuarios = usuarios;
        this.campanhas = campanhas;
        this.metricas = metricas;
    }

    public static class Uso {
        public String evento;
        public boolean novo;
    }

    public static class Visita {
        public String pagina;
        public boolean novo;
    }

    @PostMapping("/metrica")
    public ResponseEntity<Void> metrica(@RequestBody Uso u) {
        if (!atual.admin()) metricas.contar(u.evento, u.novo);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/publico/visita")
    public ResponseEntity<Void> visita(@RequestBody Visita v, HttpServletRequest req) {
        if (!atual.adminSeLogado() && !freio.excedeu("visita:" + req.getRemoteAddr(), VISITAS_POR_HORA, Duration.ofHours(1)))
            metricas.contarVisita(v.pagina, v.novo);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/ping")
    public Map<String, Object> ping(CsrfToken csrf) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("ok", true);
        m.put("csrf", csrf == null ? null : csrf.getToken());
        return m;
    }

    @GetMapping("/sessao")
    public Map<String, Object> sessao() {
        Usuario u = atual.usuario();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put(LOGIN, u.getLogin());
        m.put("nome", u.getNome());
        m.put("email", u.getEmail());
        m.put("toursVistos", UsuarioService.toursVistos(u));
        m.put("admin", u.isAdmin());
        if (u.isAdmin()) m.put("duasEtapas", u.temDuasEtapas());
        m.put("campanhas", campanhas.minhas(u.getId()));
        m.putAll(config.publico());
        return m;
    }

    public static class MeuPerfil {
        public String nome;
        public String senhaAtual;
        public String senhaNova;
        public String email;
        public String tourVisto;
    }

    @PutMapping("/perfil")
    public ResponseEntity<Object> perfil(@RequestBody MeuPerfil p, HttpServletRequest req) {
        Usuario u = atual.usuario();
        boolean querSenha = p.senhaNova != null && !p.senhaNova.isBlank();
        if (querSenha && !usuarios.conferirSenha(u.getId(), p.senhaAtual))
            return ResponseEntity.status(403).body(Map.of("erro", "a senha atual não confere"));
        String emailAntes = u.getEmail() == null ? "" : u.getEmail();
        boolean trocaEmail = p.email != null && !p.email.trim().equalsIgnoreCase(emailAntes);
        if (trocaEmail && !querSenha && !usuarios.conferirSenha(u.getId(), p.senhaAtual))
            return ResponseEntity.status(403).body(Map.of("erro", "para trocar o e-mail, confirme a senha atual", CODIGO, "senha-atual"));
        if (p.nome != null && !p.nome.isBlank()) usuarios.renomear(u.getId(), p.nome);
        if (p.email != null) usuarios.definirEmail(u.getId(), p.email);
        if (trocaEmail) Auditoria.evento("email-trocado", u.getId(), "");
        if (p.tourVisto != null) usuarios.marcarTour(u.getId(), p.tourVisto);
        if (querSenha) {
            usuarios.trocarSenha(u.getId(), p.senhaNova);
            ContaDoPedido.lembraSenha(req, usuarios.porId(u.getId()).getSenhaHash());
            Auditoria.evento("senha-trocada", u.getId(), "");
        }
        Usuario d = usuarios.porId(u.getId());
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", d.getId());
        r.put(LOGIN, d.getLogin());
        r.put("nome", d.getNome());
        r.put("email", d.getEmail());
        r.put("senhaTrocada", querSenha);
        return ResponseEntity.ok(r);
    }

    public static class NovoCadastro {
        public String login;
        public String nome;
        public String senha;
        public String convite;
        public boolean aceite;
    }

    @PostMapping("/registrar")
    public ResponseEntity<Object> registrar(@RequestBody NovoCadastro c, HttpServletRequest req) {
        if (freio.excedeu("cadastro:" + req.getRemoteAddr(), CADASTROS_POR_HORA, Duration.ofHours(1)))
            return ResponseEntity.status(429).body(Map.of("erro", "cadastros demais deste endereço; tente mais tarde",
                    CODIGO, "muitas-tentativas"));
        if (!c.aceite)
            return ResponseEntity.badRequest().body(Map.of("erro", "para criar a conta, aceite os termos de uso e a política de privacidade",
                    CODIGO, "aceite"));
        boolean temConvite = c.convite != null && !c.convite.isBlank();
        Usuario u;
        primeiraConta.lock();
        try {
            u = usuarios.criar(c.login, c.nome, c.senha, usuarios.quantos() == 0, Instant.now());
        } finally {
            primeiraConta.unlock();
        }
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", u.getId());
        r.put(LOGIN, u.getLogin());
        r.put("admin", u.isAdmin());
        if (temConvite) {
            try {
                Campanha camp = campanhas.aceitarConvite(c.convite, u.getId());
                r.put("campanha", camp.getId());
            } catch (Exception e) {
                r.put("avisoConvite", e.getMessage());
            }
        }
        return ResponseEntity.ok(r);
    }
}
