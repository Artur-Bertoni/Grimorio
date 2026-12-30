package br.com.grimorio.web;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Auditoria;
import br.com.grimorio.security.Bloqueio;
import br.com.grimorio.security.Freio;
import br.com.grimorio.service.ConfigService;
import br.com.grimorio.service.SuporteService;
import br.com.grimorio.service.UsuarioService;
import br.com.grimorio.service.social.ModeracaoService;
import br.com.grimorio.service.social.Notificador;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

@RestController
@RequestMapping("/api")
public class ModeracaoController {
    private static final Map<String, Object> OK = Map.of("ok", true);
    private static final Map<String, String> SEGREDOS = Map.of(
            "ia", ConfigService.IA_CHAVE, "smtp", SuporteService.SMTP_SENHA, "email", SuporteService.EMAIL_CHAVE,
            "discord", ConfigService.DISCORD_SEGREDO, "google", ConfigService.GOOGLE_SEGREDO);
    private static final Map<String, String> NOMES = Map.of(
            "ia", "Chave da IA", "smtp", "Senha do SMTP", "email", "Chave do e-mail",
            "discord", "Segredo do Discord", "google", "Segredo do Google");

    private final Atual atual;
    private final UsuarioService usuarios;
    private final ModeracaoService moderacao;
    private final ConfigService config;
    private final Notificador avisos;
    private final Freio freio;

    public ModeracaoController(Atual atual, UsuarioService usuarios, ModeracaoService moderacao, ConfigService config,
                               Notificador avisos, Freio freio) {
        this.atual = atual;
        this.usuarios = usuarios;
        this.moderacao = moderacao;
        this.config = config;
        this.avisos = avisos;
        this.freio = freio;
    }

    /* ---------- DENUNCIA ---------- */

    @PostMapping("/usuarios/{id}/denuncia")
    public ResponseEntity<Object> denuncia(@PathVariable Long id, @RequestBody ModeracaoService.Pedido p) {
        Usuario eu = atual.usuario();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("denuncia:" + eu.getId(), 10, Duration.ofHours(1));
        if (freado != null) return freado;
        return ResponseEntity.ok(moderacao.denuncia(eu, id, p));
    }

    @GetMapping("/admin/denuncias/{id}")
    public Map<String, Object> trecho(@PathVariable Long id) {
        return moderacao.trechoDaDenuncia(atual.usuario(), id);
    }

    /* ---------- BLOQUEIO DA CONTA ---------- */

    public static class PedidoDeBloqueio {
        public Long ate;
        public String motivo;
    }

    @PostMapping("/admin/usuarios/{id}/bloqueio")
    public Map<String, Object> bloqueia(@PathVariable Long id, @RequestBody PedidoDeBloqueio p) {
        usuarios.bloquear(id, p.ate == null ? null : Instant.ofEpochMilli(p.ate), p.motivo);
        Auditoria.evento("conta-bloqueada", atual.id(), "conta=" + id);
        avisos.contaBloqueada(id);
        return OK;
    }

    @DeleteMapping("/admin/usuarios/{id}/bloqueio")
    public Map<String, Object> desbloqueia(@PathVariable Long id) {
        usuarios.desbloquear(id);
        Auditoria.evento("conta-desbloqueada", atual.id(), "conta=" + id);
        return OK;
    }

    @GetMapping("/publico/bloqueio")
    public ResponseEntity<Object> meuBloqueio(HttpServletRequest req) {
        return Bloqueio.lembrado(req).map(usuarios::porId).filter(Usuario::estaBloqueada)
                .<ResponseEntity<Object>>map(u -> ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Bloqueio.corpo(u)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    /* ---------- COM A SENHA DE QUEM ADMINISTRA ---------- */

    private ResponseEntity<Object> comSenha(String senha, Supplier<Object> faz) {
        Usuario eu = atual.usuario();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("senha-admin:" + eu.getId(), 20, Duration.ofMinutes(15));
        if (freado != null) return freado;
        if (eu.isSemSenha()) throw new IllegalArgumentException("crie uma senha em Configurações › Segurança e privacidade antes");
        if (!usuarios.conferirSenha(eu.getId(), senha))
            return ResponseEntity.status(403).body(Map.of("erro", "a senha não confere", "codigo", "senha-atual"));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(faz.get());
    }

    public static class PedidoDeSegredo {
        public String qual;
        public String senha;
    }

    @PostMapping("/admin/segredo")
    public ResponseEntity<Object> segredo(@RequestBody PedidoDeSegredo p) {
        String chave = SEGREDOS.get(p.qual == null ? "" : p.qual);
        if (chave == null) throw new IllegalArgumentException("segredo desconhecido");
        return comSenha(p.senha, () -> {
            moderacao.registra(atual.id(), "ver-segredo", NOMES.get(p.qual), null);
            Auditoria.evento("segredo-visto", atual.id(), p.qual);
            return Map.of("valor", config.get(chave, ""));
        });
    }

    public static class PedidoDeLeitura {
        public String a;
        public String b;
        public Long grupo;
        public String motivo;
        public String senha;
        public Long antes;
    }

    @PostMapping("/admin/conversas/ler")
    public ResponseEntity<Object> le(@RequestBody PedidoDeLeitura p) {
        return comSenha(p.senha, () -> {
            Usuario a = p.grupo == null ? usuarios.achaPorLogin(p.a) : null;
            Usuario b = p.grupo == null ? usuarios.achaPorLogin(p.b) : null;
            Auditoria.evento("conversa-lida", atual.id(), p.grupo == null ? "a=" + a.getId() + " b=" + b.getId() : "grupo=" + p.grupo);
            return moderacao.leFormal(atual.usuario(), a, b, p.grupo, p.motivo, p.antes);
        });
    }

    @GetMapping("/admin/conversas/grupos")
    public List<Map<String, Object>> grupos(@RequestParam String login) {
        return moderacao.gruposDe(usuarios.achaPorLogin(login));
    }

    @GetMapping("/admin/registro")
    public List<Map<String, Object>> registro() {
        return moderacao.registro();
    }
}
