package br.com.grimorio.web;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Auditoria;
import br.com.grimorio.security.Freio;
import br.com.grimorio.service.DuasEtapasService;
import br.com.grimorio.service.GuiaService;
import br.com.grimorio.service.SuporteService;
import br.com.grimorio.service.UsuarioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/api/publico")
public class PublicoController {
    private static final Logger log = LoggerFactory.getLogger(PublicoController.class);
    private static final int PEDIDOS_POR_HORA = 5;
    private static final MediaType TEXTO = new MediaType("text", "plain", StandardCharsets.UTF_8);
    private static final MediaType SVG = MediaType.valueOf("image/svg+xml");

    private record Qr(String url, String svg) { }

    private final AtomicReference<Qr> qrDoSite = new AtomicReference<>();

    private final UsuarioService usuarios;
    private final SuporteService email;
    private final Freio freio;
    private final AppProps props;
    private final GuiaService guias;
    private final Atual atual;

    public PublicoController(UsuarioService usuarios, SuporteService email, Freio freio,
                             AppProps props, GuiaService guias, Atual atual) {
        this.usuarios = usuarios;
        this.email = email;
        this.freio = freio;
        this.props = props;
        this.guias = guias;
        this.atual = atual;
    }

    @GetMapping("/guias")
    public ResponseEntity<String> guias() {
        return ResponseEntity.ok().contentType(TEXTO).body(guias.listaParaPagina(atual.adminSeLogado()));
    }

    @GetMapping("/guias/{slug}")
    public ResponseEntity<String> guia(@PathVariable String slug) {
        return guias.textoParaPagina(slug, atual.adminSeLogado())
                .map(t -> ResponseEntity.ok().contentType(TEXTO).body(t))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/qr-do-site")
    public ResponseEntity<String> qrDoSite() {
        String url = props.urlPublicaResolvida();
        if (url == null || url.isEmpty()) url = ServletUriComponentsBuilder.fromCurrentContextPath().toUriString();
        Qr q = qrDoSite.get();
        if (q == null || !q.url().equals(url)) {
            q = new Qr(url, DuasEtapasService.qrSvg(url));
            qrDoSite.set(q);
        }
        return ResponseEntity.ok().contentType(SVG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .body(q.svg());
    }

    @GetMapping("/recuperacao")
    public Map<String, Object> recuperacao() {
        return Map.of("porEmail", email.envioConfigurado());
    }

    public static class Esqueci {
        public String conta;
    }

    @PostMapping("/senha/esqueci")
    public Map<String, Object> esqueci(@RequestBody Esqueci p) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("porEmail", email.envioConfigurado());
        String chave = p.conta == null ? "" : p.conta.trim().toLowerCase(Locale.ROOT);
        if (!email.envioConfigurado() || chave.isEmpty()
                || freio.excedeu("esqueci:" + chave, PEDIDOS_POR_HORA, Duration.ofHours(1))) return r;
        String urlPublica = props.urlPublicaResolvida();
        if (urlPublica.isEmpty()) {
            log.warn("Link de redefinicao montado pelo endereco do pedido: defina URL_PUBLICA para nao depender do cabecalho Host");
            urlPublica = ServletUriComponentsBuilder.fromCurrentContextPath().toUriString();
        }
        String base = urlPublica;
        Thread.ofVirtual().name("redefinicao").start(() -> usuarios.pedirRedefinicao(chave).ifPresent(par -> {
            String link = UriComponentsBuilder.fromUriString(base)
                    .path("/login").queryParam("redefinir", par.getValue()).toUriString();
            try {
                email.enviarPara(par.getKey().getEmail(), "[Grimório] Redefinir a senha",
                        "Olá, " + par.getKey().getNome() + ".\n\n"
                        + "Alguém pediu para redefinir a senha da conta \"" + par.getKey().getLogin() + "\" neste Grimório.\n"
                        + "Para escolher uma senha nova, abra o link abaixo. Ele vale por uma hora e só funciona uma vez.\n\n"
                        + link + "\n\n"
                        + "Se não foi você, ignore este e-mail: a senha atual continua valendo.\n");
            } catch (Exception e) {
                log.warn("E-mail de redefinicao nao saiu para a conta {}: {}", par.getKey().getId(), e.toString());
            }
        }));
        return r;
    }

    public static class Redefinir {
        public String token;
        public String senha;
    }

    @PostMapping("/senha/redefinir")
    public Map<String, Object> redefinir(@RequestBody Redefinir p) {
        Usuario u = usuarios.redefinir(p.token, p.senha);
        Auditoria.evento("senha-redefinida", u.getId(), "");
        String login = u.getLogin();
        return Map.of("ok", true, "login", login);
    }
}
