package br.com.grimorio.web;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Freio;
import br.com.grimorio.service.social.AmizadeService;
import br.com.grimorio.service.social.ContaEventos;
import br.com.grimorio.service.social.DescobrirService;
import br.com.grimorio.service.social.PerfilService;
import br.com.grimorio.service.social.PushService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SocialController {
    private static final Duration HORA = Duration.ofHours(1);
    private static final Map<String, Object> OK = Map.of("ok", true);

    private final Atual atual;
    private final PerfilService perfis;
    private final AmizadeService amizades;
    private final DescobrirService descobrir;
    private final ContaEventos eventos;
    private final PushService push;
    private final Freio freio;

    public SocialController(Atual atual, PerfilService perfis, AmizadeService amizades, DescobrirService descobrir,
                            ContaEventos eventos, PushService push, Freio freio) {
        this.atual = atual;
        this.perfis = perfis;
        this.amizades = amizades;
        this.descobrir = descobrir;
        this.eventos = eventos;
        this.push = push;
        this.freio = freio;
    }

    /* ---------- FOTO E PERFIL ---------- */

    @PostMapping("/perfil/foto")
    public ResponseEntity<Object> foto(@RequestParam MultipartFile arquivo) throws IOException {
        Long uid = atual.id();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("foto:" + uid, 20, HORA);
        if (freado != null) return freado;
        return ResponseEntity.ok(Map.of("foto", perfis.trocarFoto(uid, arquivo.getOriginalFilename(), arquivo.getBytes())));
    }

    @DeleteMapping("/perfil/foto")
    public Map<String, Object> tiraFoto() {
        perfis.tirarFoto(atual.id());
        return OK;
    }

    @GetMapping("/usuarios/{id}/foto")
    public ResponseEntity<byte[]> verFoto(@PathVariable Long id) throws IOException {
        return perfis.foto(id).map(f -> ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
                .eTag("\"" + f.hash() + "\"")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .contentType(MediaType.parseMediaType(f.tipo()))
                .body(f.bytes()))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/usuarios/{id}/perfil")
    public Map<String, Object> perfil(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean comoOutros) {
        return perfis.perfil(atual.id(), id, comoOutros);
    }

    /* ---------- AMIGOS ---------- */

    @GetMapping("/amigos")
    public Map<String, Object> amigos() {
        return amizades.lista(atual.id());
    }

    public static class PedidoDeAmizade {
        public String login;
        public Long id;
        public String nota;
    }

    @PostMapping("/amigos")
    public ResponseEntity<Object> pedeAmizade(@RequestBody PedidoDeAmizade p) {
        Usuario eu = atual.usuario();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("amizade:" + eu.getId(), 30, HORA);
        if (freado != null) return freado;
        return ResponseEntity.ok(Map.of("situacao", amizades.pedir(eu, p.login, p.id, p.nota)));
    }

    @GetMapping("/usuarios/busca")
    public ResponseEntity<Object> busca(@RequestParam String q) {
        Usuario eu = atual.usuario();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("busca-conta:" + eu.getId(), 120, HORA);
        if (freado != null) return freado;
        return ResponseEntity.ok(Map.of("contas", amizades.busca(eu.getId(), q)));
    }

    @PostMapping("/amigos/{id}/aceitar")
    public Map<String, Object> aceitaAmizade(@PathVariable Long id) {
        amizades.aceitar(atual.id(), id);
        return OK;
    }

    @DeleteMapping("/amigos/{id}")
    public Map<String, Object> desfazAmizade(@PathVariable Long id) {
        amizades.desfazer(atual.id(), id);
        return OK;
    }

    @PostMapping("/amigos/{id}/bloquear")
    public Map<String, Object> bloqueia(@PathVariable Long id) {
        amizades.bloquear(atual.id(), id);
        return OK;
    }

    @DeleteMapping("/amigos/{id}/bloqueio")
    public Map<String, Object> desbloqueia(@PathVariable Long id) {
        amizades.desbloquear(atual.id(), id);
        return OK;
    }

    /* ---------- CHAT ---------- */

    @GetMapping("/conversas/{id}")
    public Map<String, Object> conversa(@PathVariable Long id, @RequestParam(required = false) Long antes) {
        return amizades.conversa(atual.id(), id, antes);
    }

    public static class Mensagem {
        public String texto;
    }

    @PostMapping("/conversas/{id}")
    public ResponseEntity<Object> envia(@PathVariable Long id, @RequestBody Mensagem m) {
        Usuario eu = atual.usuario();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("chat:" + eu.getId(), 40, Duration.ofMinutes(1));
        if (freado != null) return freado;
        return ResponseEntity.ok(amizades.enviar(eu, id, m.texto));
    }

    @PutMapping("/conversas/{id}/{mensagem}")
    public Map<String, Object> edita(@PathVariable Long id, @PathVariable Long mensagem, @RequestBody Mensagem m) {
        return amizades.editar(atual.id(), id, mensagem, m.texto);
    }

    @PostMapping("/conversas/{id}/lida")
    public Map<String, Object> lida(@PathVariable Long id) {
        amizades.marcarLidas(atual.id(), id);
        return OK;
    }

    /* ---------- EVENTOS E PENDÊNCIAS ---------- */

    @GetMapping("/eu/eventos")
    public ResponseEntity<SseEmitter> eventos() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("X-Accel-Buffering", "no")
                .contentType(MediaType.TEXT_EVENT_STREAM)
                .body(eventos.inscrever(atual.id()));
    }

    @GetMapping("/eu/pendencias")
    public Map<String, Object> pendencias() {
        Long eu = atual.id();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("pedidos", descobrir.pedidosNaoVistos(eu));
        m.put("decididos", descobrir.decididosNaoVistos(eu));
        m.put("amizades", amizades.recebidosNaoVistos(eu));
        return m;
    }

    public static class Vistas {
        public List<Long> pedidos;
        public List<Long> decididos;
        public List<Long> amizades;
    }

    @PostMapping("/eu/pendencias/vistas")
    public Map<String, Object> vistas(@RequestBody Vistas v) {
        Long eu = atual.id();
        descobrir.marcarVistos(eu, v.pedidos, v.decididos);
        amizades.marcarVistos(eu, v.amizades);
        return OK;
    }

    /* ---------- PUSH ---------- */

    @GetMapping("/push/chave")
    public Map<String, Object> chave() {
        return Map.of("chave", push.chavePublica(), "inscrito", push.inscrito(atual.id()));
    }

    public static class Inscricao {
        public String endpoint;
        public Map<String, String> keys;
    }

    @PostMapping("/push/inscricao")
    public ResponseEntity<Object> inscreve(@RequestBody Inscricao i) {
        Long uid = atual.id();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("push:" + uid, 30, HORA);
        if (freado != null) return freado;
        Map<String, String> k = i.keys == null ? Map.of() : i.keys;
        push.inscrever(uid, i.endpoint, k.get("p256dh"), k.get("auth"));
        return ResponseEntity.ok(OK);
    }

    @PostMapping("/push/sair")
    public Map<String, Object> sai(@RequestBody Inscricao i) {
        push.desinscrever(atual.id(), i.endpoint);
        return OK;
    }
}
