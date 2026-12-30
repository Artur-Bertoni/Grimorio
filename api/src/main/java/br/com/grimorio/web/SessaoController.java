package br.com.grimorio.web;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Auditoria;
import br.com.grimorio.security.ContaDoPedido;
import br.com.grimorio.security.Freio;
import br.com.grimorio.security.LoginDireto;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.ConfigService;
import br.com.grimorio.service.MetricaService;
import br.com.grimorio.service.SuporteService;
import br.com.grimorio.service.IaService;
import br.com.grimorio.service.UsuarioService;
import br.com.grimorio.service.social.Notificador;
import br.com.grimorio.service.social.PerfilService;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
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
    private static final String CHAVE_EMAIL = "email";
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
    private final SuporteService email;
    private final Notificador avisos;
    private final IaService ia;
    private final LoginDireto loginDireto;
    static final ReentrantLock PRIMEIRA_CONTA = new ReentrantLock();

    public SessaoController(Atual atual, ConfigService config, UsuarioService usuarios, CampanhaService campanhas, // NOSONAR
                            MetricaService metricas, Freio freio, SuporteService email, Notificador avisos,
                            IaService ia, LoginDireto loginDireto) {
        this.ia = ia;
        this.loginDireto = loginDireto;
        this.freio = freio;
        this.email = email;
        this.avisos = avisos;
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

    @GetMapping("/publico/sessao")
    public Map<String, Object> temSessao() {
        return Map.of("logado", atual.talvez().isPresent());
    }

    @GetMapping("/sessao")
    public Map<String, Object> sessao() {
        Usuario u = atual.usuario();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put(LOGIN, u.getLogin());
        m.put("nome", u.getNome());
        m.put(CHAVE_EMAIL, u.getEmail());
        m.put("emailConfirmado", u.isEmailConfirmado());
        m.put("envioEmail", email.envioConfigurado());
        m.put("foto", PerfilService.versao(u));
        m.put("selos", u.selos());
        m.put("bio", u.getBio() == null ? "" : u.getBio());
        m.put("sistemas", u.listaDeSistemas());
        m.put("perfilTodas", u.isPerfilTodas());
        m.put("telefone", u.getTelefone() == null ? "" : u.getTelefone());
        Map<String, Object> discord = ligadoA(u.getDiscordId(), u.getDiscordNome(), null);
        if (discord != null) discord.put("id", u.getDiscordId());
        m.put("discord", discord);
        m.put("google", ligadoA(u.getGoogleId(), u.getGoogleNome(), u.getGoogleEmail()));
        m.put("mostraWhatsapp", u.isMostraWhatsapp());
        m.put("mostraDiscord", u.isMostraDiscord());
        m.put("mostraGoogle", u.isMostraGoogle());
        m.put("perfilTema", u.getPerfilTema() == null ? "" : u.getPerfilTema());
        m.put("notificacoes", UsuarioService.notificacoes(u));
        m.put("idioma", u.getIdioma());
        m.put("fuso", u.getFuso() == null ? "" : u.getFuso());
        m.put("semSenha", u.isSemSenha());
        m.put("toursVistos", UsuarioService.toursVistos(u));
        m.put("admin", u.isAdmin());
        m.put("iaConfigurada", ia.configurada());
        m.put("termosAceitosEm", u.getTermosAceitosEm() == null ? null : u.getTermosAceitosEm().toEpochMilli());
        if (u.isAdmin()) m.put("duasEtapas", u.temDuasEtapas());
        m.put("campanhas", campanhas.minhas(u.getId()));
        m.putAll(config.publico());
        return m;
    }

    private static Map<String, Object> ligadoA(String externo, String nome, String email) {
        if (externo == null) return null; // NOSONAR
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nome", nome == null ? "" : nome);
        if (email != null) m.put(CHAVE_EMAIL, email);
        return m;
    }

    private boolean confereSenha(Usuario u, String senhaAtual) {
        return u.isSemSenha() || usuarios.conferirSenha(u.getId(), senhaAtual);
    }

    private void gravaPerfil(Long uid, MeuPerfil p) {
        if (p.bio != null || p.sistemas != null || p.perfilTodas != null) usuarios.definirPerfil(uid, p.bio, p.sistemas, p.perfilTodas);
        if (p.telefone != null) usuarios.definirTelefone(uid, p.telefone);
        if (p.mostraWhatsapp != null || p.mostraDiscord != null || p.mostraGoogle != null || p.perfilTema != null)
            usuarios.definirExibicao(uid, p.mostraWhatsapp, p.mostraDiscord, p.mostraGoogle, p.perfilTema);
        if (p.tourVisto != null) usuarios.marcarTour(uid, p.tourVisto);
        if (p.notificacoes != null) usuarios.definirNotificacoes(uid, p.notificacoes);
        if (p.idioma != null) usuarios.definirIdioma(uid, p.idioma);
        if (p.fuso != null) usuarios.definirFuso(uid, p.fuso);
    }

    public static class MeuPerfil {
        public String nome;
        public String senhaAtual;
        public String senhaNova;
        public String email;
        public String tourVisto;
        public String bio;
        public java.util.List<String> sistemas;
        public Boolean perfilTodas;
        public String telefone;
        public Boolean mostraWhatsapp;
        public Boolean mostraDiscord;
        public Boolean mostraGoogle;
        public String perfilTema;
        public Map<String, Boolean> notificacoes;
        public String idioma;
        public String fuso;
    }

    @PutMapping("/perfil")
    public ResponseEntity<Object> perfil(@RequestBody MeuPerfil p, HttpServletRequest req) {
        Usuario u = atual.usuario();
        boolean querSenha = p.senhaNova != null && !p.senhaNova.isBlank();
        if (querSenha && !confereSenha(u, p.senhaAtual))
            return ResponseEntity.status(403).body(Map.of("erro", "a senha atual não confere"));
        String emailAntes = u.getEmail() == null ? "" : u.getEmail();
        boolean trocaEmail = p.email != null && !p.email.trim().equalsIgnoreCase(emailAntes);
        if (trocaEmail && !querSenha && !confereSenha(u, p.senhaAtual))
            return ResponseEntity.status(403).body(Map.of("erro", "para trocar o e-mail, confirme a senha atual", CODIGO, "senha-atual"));
        if (p.nome != null && !p.nome.isBlank()) usuarios.renomear(u.getId(), p.nome);
        if (p.email != null) usuarios.definirEmail(u.getId(), p.email);
        if (trocaEmail) {
            Auditoria.evento("email-trocado", u.getId(), "");
            mandaConfirmacao(u.getId());
        }
        gravaPerfil(u.getId(), p);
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
        r.put(CHAVE_EMAIL, d.getEmail());
        r.put("emailConfirmado", d.isEmailConfirmado());
        r.put("telefone", d.getTelefone() == null ? "" : d.getTelefone());
        r.put("semSenha", d.isSemSenha());
        r.put("senhaTrocada", querSenha);
        return ResponseEntity.ok(r);
    }

    @PostMapping("/eu/aceite")
    public Map<String, Object> aceitaDeNovo() {
        Usuario u = atual.usuario();
        usuarios.aceitaTermos(u.getId());
        Auditoria.evento("termos-aceitos", u.getId(), "");
        return Map.of("ok", true);
    }

    public static class NovoLogin {
        public String login;
        public String senhaAtual;
    }

    @PutMapping("/perfil/login")
    public ResponseEntity<Object> trocaLogin(@RequestBody NovoLogin p, HttpServletRequest req, HttpServletResponse res) {
        Usuario u = atual.usuario();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("troca-login:" + u.getId(), 5, Duration.ofHours(1));
        if (freado != null) return freado;
        if (!confereSenha(u, p.senhaAtual))
            return ResponseEntity.status(403).body(Map.of("erro", "a senha atual não confere", CODIGO, "senha-atual"));
        Usuario novo = usuarios.trocarLogin(u.getId(), p.login);
        if (!novo.getLogin().equals(u.getLogin())) {
            loginDireto.renova(novo, req, res);
            Auditoria.evento("login-trocado", u.getId(), "");
        }
        return ResponseEntity.ok(Map.of(LOGIN, novo.getLogin()));
    }

    private void mandaConfirmacao(Long uid) {
        if (!email.envioConfigurado()) return;
        usuarios.tokenDeConfirmacao(uid).ifPresent(t -> avisos.confirmacaoDeEmail(usuarios.porId(uid), t,
                ServletUriComponentsBuilder.fromCurrentContextPath().toUriString()));
    }

    @PostMapping("/perfil/email/confirmar")
    public ResponseEntity<Object> reenviaConfirmacao() {
        Usuario u = atual.usuario();
        if (!email.envioConfigurado()) return ResponseEntity.badRequest().body(Map.of("erro", "o envio de e-mail não está configurado"));
        if (u.getEmail() == null || u.getEmail().isBlank()) return ResponseEntity.badRequest().body(Map.of("erro", "escreva um e-mail primeiro"));
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("confirmar:" + u.getId(), 5, Duration.ofHours(1));
        if (freado != null) return freado;
        mandaConfirmacao(u.getId());
        return ResponseEntity.ok(Map.of("ok", true));
    }

    public static class Confirmacao {
        public String token;
    }

    @PostMapping("/publico/email/confirmar")
    public Map<String, Object> confirma(@RequestBody Confirmacao c) {
        Usuario u = usuarios.confirmarEmail(c.token);
        Auditoria.evento("email-confirmado", u.getId(), "");
        return Map.of("ok", true);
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
        Usuario u;
        PRIMEIRA_CONTA.lock();
        try {
            u = usuarios.criar(c.login, c.nome, c.senha, usuarios.quantos() == 0, Instant.now());
        } finally {
            PRIMEIRA_CONTA.unlock();
        }
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", u.getId());
        r.put(LOGIN, u.getLogin());
        r.put("admin", u.isAdmin());
        return ResponseEntity.ok(r);
    }
}
