package br.com.grimorio.web;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Auditoria;
import br.com.grimorio.security.Freio;
import br.com.grimorio.security.LoginDireto;
import br.com.grimorio.security.SegundaEtapa;
import br.com.grimorio.service.Idioma;
import br.com.grimorio.service.UsuarioService;
import br.com.grimorio.service.social.EntradaExterna;
import br.com.grimorio.service.social.PerfilService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.Serializable;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class EntradaExternaController {
    private static final Logger log = LoggerFactory.getLogger(EntradaExternaController.class);
    private static final String PROVEDOR = "{p:discord|google}";
    private static final String ENTRAR = "entrar";
    private static final String LIGAR = "ligar";
    private static final String CODIGO = "codigo";
    private static final String CONTA = "/#/configuracoes/conta";
    private static final Duration PRAZO = Duration.ofMinutes(10);
    private static final Duration PRAZO_CONTA = Duration.ofMinutes(15);
    private static final SecureRandom SORTE = new SecureRandom();

    record Estado(String valor, String modo, Long uid, String convite, String idioma, Instant ate) implements Serializable { }

    record Pendente(String id, String nome, String usuario, String email, String foto, String convite, Instant ate) implements Serializable { }

    private final Map<String, EntradaExterna> provedores;
    private final UsuarioService usuarios;
    private final LoginDireto login;
    private final Atual atual;
    private final Freio freio;
    private final AppProps props;
    private final SegundaEtapa etapa;
    private final PerfilService perfis;

    public EntradaExternaController(List<EntradaExterna> provedores, UsuarioService usuarios, // NOSONAR
                                    LoginDireto login, Atual atual, Freio freio, AppProps props, SegundaEtapa etapa,
                                    PerfilService perfis) {
        this.etapa = etapa;
        this.perfis = perfis;
        this.provedores = provedores.stream().collect(Collectors.toMap(EntradaExterna::nome, Function.identity()));
        this.usuarios = usuarios;
        this.login = login;
        this.atual = atual;
        this.freio = freio;
        this.props = props;
    }

    private EntradaExterna de(String p) {
        EntradaExterna e = provedores.get(p);
        if (e == null) throw new IllegalArgumentException("entrada desconhecida");
        return e;
    }

    private static String chaveEstado(String p) { return "grimorio." + p + ".estado"; }

    private static String chavePendente(String p) { return "grimorio." + p + ".novo"; }

    /* ---------- IDA ---------- */

    @GetMapping("/publico/" + PROVEDOR)
    public Map<String, Object> disponivel(@PathVariable String p) {
        return Map.of("ligado", de(p).configurado());
    }

    private static ResponseEntity<Void> vai(String para) {
        return ResponseEntity.status(HttpStatus.FOUND).header(HttpHeaders.LOCATION, para)
                .header(HttpHeaders.CACHE_CONTROL, "no-store").build();
    }

    public static String enderecoDeVolta(AppProps props, String p) {
        String b = props.urlPublicaResolvida();
        if (b == null || b.isBlank()) b = ServletUriComponentsBuilder.fromCurrentContextPath().toUriString();
        return EntradaExterna.semBarraNoFim(b) + "/api/publico/" + p + "/volta";
    }

    private static String conviteValido(String c) {
        return c != null && c.matches("[A-Za-z0-9_-]{1,100}") ? c : null;
    }

    private static String paginaDeLogin(String idioma) {
        return (Idioma.existe(idioma) ? Idioma.de(idioma).caminho("/login") : "/login") + "?";
    }

    private static String paginaDeLogin(Estado e) { return paginaDeLogin(e == null ? null : e.idioma()); }

    private ResponseEntity<Void> inicia(HttpServletRequest req, String p, String modo, Long uid, String convite, String idioma) {
        byte[] b = new byte[24];
        SORTE.nextBytes(b);
        String valor = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
        req.getSession(true).setAttribute(chaveEstado(p), new Estado(valor, modo, uid, conviteValido(convite), idioma, Instant.now().plus(PRAZO)));
        return vai(de(p).enderecoDeAutorizar(enderecoDeVolta(props, p), valor));
    }

    @GetMapping("/publico/" + PROVEDOR + "/entrar")
    public ResponseEntity<Void> entrar(@PathVariable String p, @RequestParam(required = false) String convite,
                                       @RequestParam(required = false) String idioma, HttpServletRequest req) {
        if (!de(p).configurado()) return vai(paginaDeLogin(idioma) + p + "=fora");
        if (freio.excedeu(p + ":" + req.getRemoteAddr(), 30, Duration.ofHours(1))) return vai(paginaDeLogin(idioma) + p + "=muitas");
        return inicia(req, p, ENTRAR, null, convite, idioma);
    }

    @GetMapping("/" + PROVEDOR + "/ligar")
    public ResponseEntity<Void> ligar(@PathVariable String p, HttpServletRequest req) {
        if (!de(p).configurado()) return vai("/?" + p + "=fora" + CONTA);
        return inicia(req, p, LIGAR, atual.id(), null, atual.usuario().getIdioma());
    }

    @DeleteMapping("/" + PROVEDOR)
    public Map<String, Object> desligar(@PathVariable String p) {
        de(p);
        usuarios.desligarFora(p, atual.id());
        Auditoria.evento(p + "-desligado", atual.id(), "");
        return Map.of("ok", true);
    }

    /* ---------- VOLTA ---------- */

    private static boolean igual(String a, String b) {
        return a != null && b != null && MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    private static String erro(String p, Estado e, String codigo) {
        return e != null && LIGAR.equals(e.modo()) ? "/?" + p + "=" + codigo + CONTA : paginaDeLogin(e) + p + "=" + codigo;
    }

    @GetMapping("/publico/" + PROVEDOR + "/volta")
    public ResponseEntity<Void> volta(@PathVariable String p, @RequestParam(required = false) String code,
                                      @RequestParam(required = false) String state, @RequestParam(required = false) String error,
                                      HttpServletRequest req, HttpServletResponse res) {
        EntradaExterna prov = de(p);
        HttpSession s = req.getSession(false);
        Estado e = null;
        if (s != null && s.getAttribute(chaveEstado(p)) instanceof Estado x) e = x;
        if (s != null) s.removeAttribute(chaveEstado(p));
        if (e == null || !igual(e.valor(), state) || Instant.now().isAfter(e.ate())) return vai(erro(p, e, "vencido"));
        if (error != null) return vai(erro(p, e, "cancelado"));
        if (code == null || code.isBlank()) return vai(erro(p, e, "erro"));
        EntradaExterna.Identidade id;
        try {
            id = prov.identidade(code, enderecoDeVolta(props, p));
        } catch (EntradaExterna.Falhou f) {
            Auditoria.evento(p + "-falhou", e.uid(), f.getMessage());
            return vai(erro(p, e, "erro"));
        }
        return LIGAR.equals(e.modo()) ? liga(p, e, id) : entra(p, e, id, req, res);
    }

    private ResponseEntity<Void> liga(String p, Estado e, EntradaExterna.Identidade id) {
        Long eu = atual.talvez().map(Usuario::getId).orElse(null);
        if (eu == null || !eu.equals(e.uid())) return vai(paginaDeLogin(e) + p + "=vencido");
        try {
            usuarios.ligarFora(p, eu, id.id(), id.nome(), id.email());
        } catch (UsuarioService.JaLigada _) {
            return vai(erro(p, e, "em-uso"));
        }
        Auditoria.evento(p + "-ligado", eu, "");
        return vai("/?" + p + "=ligado" + CONTA);
    }

    private ResponseEntity<Void> entra(String p, Estado e, EntradaExterna.Identidade id, HttpServletRequest req, HttpServletResponse res) {
        String destino = e.convite() == null ? "/#/campanhas" : "/?convite=" + e.convite();
        Usuario u = usuarios.porFora(p, id.id()).orElse(null);
        if (u == null) {
            if (usuarios.emailEmUso(id.email())) return vai(paginaDeLogin(e) + p + "=email-em-uso");
            req.getSession(true).setAttribute(chavePendente(p), new Pendente(id.id(), id.nome(), id.usuario(), id.email(), id.foto(), e.convite(),
                    Instant.now().plus(PRAZO_CONTA)));
            return vai(paginaDeLogin(e) + p + "=novo" + (e.convite() == null ? "" : "&convite=" + e.convite()));
        }
        if (!u.isAtivo()) return vai(paginaDeLogin(e) + p + "=desativada");
        if (u.estaBloqueada()) {
            br.com.grimorio.security.Bloqueio.lembra(req, u.getId());
            return vai(paginaDeLogin(e) + "bloqueio=1");
        }
        usuarios.atualizarFora(p, u.getId(), id.nome(), id.email());
        if (u.temDuasEtapas()) {
            etapa.guarda(req, u.getId(), p, destino);
            return vai(paginaDeLogin(e) + "etapa=codigo");
        }
        login.entra(u, p, req, res);
        return vai(destino);
    }

    /* ---------- CONTA NOVA ---------- */

    private static Pendente pendente(HttpServletRequest req, String p) {
        HttpSession s = req.getSession(false);
        if (s == null || !(s.getAttribute(chavePendente(p)) instanceof Pendente x)) return null;
        if (Instant.now().isAfter(x.ate())) {
            s.removeAttribute(chavePendente(p));
            return null;
        }
        return x;
    }

    private String sugestao(String base) {
        String l = (base == null ? "" : base).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9._-]", "");
        if (l.length() > 36) l = l.substring(0, 36);
        if (l.length() < 3) l = "aventureiro";
        String c = l;
        for (int i = 2; i < 100 && usuarios.existeLogin(c); i++) c = l + i;
        return c;
    }

    @GetMapping("/publico/" + PROVEDOR + "/novo")
    public ResponseEntity<Object> novo(@PathVariable String p, HttpServletRequest req) {
        de(p);
        Pendente x = pendente(req, p);
        if (x == null) return ResponseEntity.notFound().build();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nome", x.nome());
        m.put("sugestao", sugestao(x.usuario()));
        m.put("email", x.email() == null ? "" : x.email());
        m.put("foto", x.foto() == null ? "" : x.foto());
        return ResponseEntity.ok(m);
    }

    public static class NovaConta {
        public String login;
        public boolean aceite;
        public Boolean usarNome;
        public boolean usarFoto;
    }

    private static String nomeDaFoto(byte[] b) {
        if (b.length > 3 && (b[0] & 0xff) == 0x89 && b[1] == 'P') return "foto.png";
        if (b.length > 2 && (b[0] & 0xff) == 0xff && (b[1] & 0xff) == 0xd8) return "foto.jpg";
        return "foto.webp";
    }

    private void trazFoto(EntradaExterna prov, Long uid, String url) {
        prov.baixaFoto(url).ifPresent(b -> {
            try {
                perfis.trocarFoto(uid, nomeDaFoto(b), b);
            } catch (Exception ex) {
                log.warn("A foto do {} nao entrou na conta {}: {}", prov.rotulo(), uid, ex.toString());
            }
        });
    }

    @PostMapping("/publico/" + PROVEDOR + "/criar")
    public ResponseEntity<Object> criar(@PathVariable String p, @RequestBody NovaConta c, HttpServletRequest req, HttpServletResponse res) {
        EntradaExterna prov = de(p);
        Pendente x = pendente(req, p);
        if (x == null) return ResponseEntity.status(410).body(Map.of("erro",
                "o tempo para criar a conta acabou; entre com o " + prov.rotulo() + " de novo", CODIGO, "vencido"));
        if (freio.excedeu("cadastro:" + req.getRemoteAddr(), 10, Duration.ofHours(1)))
            return ResponseEntity.status(429).body(Map.of("erro", "cadastros demais deste endereço; tente mais tarde",
                    CODIGO, "muitas-tentativas"));
        if (!c.aceite)
            return ResponseEntity.badRequest().body(Map.of("erro", "para criar a conta, aceite os termos de uso e a política de privacidade",
                    CODIGO, "aceite"));
        Usuario u;
        SessaoController.PRIMEIRA_CONTA.lock();
        try {
            u = usuarios.criarPorFora(p, c.login, x.id(), x.nome(), x.email(), usuarios.quantos() == 0,
                    !Boolean.FALSE.equals(c.usarNome));
        } finally {
            SessaoController.PRIMEIRA_CONTA.unlock();
        }
        req.getSession().removeAttribute(chavePendente(p));
        if (c.usarFoto) trazFoto(prov, u.getId(), x.foto());
        login.entra(u, p, req, res);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("ok", true);
        return ResponseEntity.ok(r);
    }
}
