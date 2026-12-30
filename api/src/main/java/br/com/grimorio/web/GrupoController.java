package br.com.grimorio.web;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Freio;
import br.com.grimorio.service.social.GrupoService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/grupos")
public class GrupoController {
    private static final Duration HORA = Duration.ofHours(1);
    private static final Map<String, Object> OK = Map.of("ok", true);

    private final Atual atual;
    private final GrupoService grupos;
    private final Freio freio;

    public GrupoController(Atual atual, GrupoService grupos, Freio freio) {
        this.atual = atual;
        this.grupos = grupos;
        this.freio = freio;
    }

    public static class Novo {
        public String nome;
        public List<Long> pessoas;
    }

    public static class ListaDePessoas {
        public List<Long> pessoas;
    }

    public static class NomeNovo {
        public String nome;
    }

    public static class Pessoa {
        public Long id;
    }

    public static class Mensagem {
        public String texto;
    }

    /* ---------- LISTA E CRIAÇÃO ---------- */

    @GetMapping
    public List<Map<String, Object>> lista() {
        return grupos.lista(atual.id());
    }

    @GetMapping("/candidatos")
    public List<Map<String, Object>> candidatos() {
        return grupos.candidatos(atual.id());
    }

    @PostMapping
    public ResponseEntity<Object> criar(@RequestBody Novo n) {
        Long eu = atual.id();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("grupo:" + eu, 10, HORA);
        if (freado != null) return freado;
        return ResponseEntity.ok(grupos.criar(eu, n.nome, n.pessoas));
    }

    /* ---------- UM GRUPO ---------- */

    @GetMapping("/{id}")
    public Map<String, Object> detalhe(@PathVariable Long id) {
        return grupos.detalhe(atual.id(), id);
    }

    @PutMapping("/{id}")
    public Map<String, Object> renomear(@PathVariable Long id, @RequestBody NomeNovo n) {
        return grupos.renomear(atual.id(), id, n.nome);
    }

    @PostMapping("/{id}/pessoas")
    public Map<String, Object> adicionar(@PathVariable Long id, @RequestBody ListaDePessoas p) {
        return grupos.adicionar(atual.id(), id, p.pessoas);
    }

    @DeleteMapping("/{id}/pessoas/{uid}")
    public Map<String, Object> remover(@PathVariable Long id, @PathVariable Long uid) {
        grupos.remover(atual.id(), id, uid);
        return OK;
    }

    @PutMapping("/{id}/dono")
    public Map<String, Object> dono(@PathVariable Long id, @RequestBody Pessoa p) {
        grupos.passarAdministracao(atual.id(), id, p.id);
        return OK;
    }

    @PostMapping("/{id}/sair")
    public Map<String, Object> sair(@PathVariable Long id) {
        grupos.sair(atual.id(), id);
        return OK;
    }

    /* ---------- FOTO ---------- */

    @PostMapping("/{id}/foto")
    public ResponseEntity<Object> foto(@PathVariable Long id, @RequestParam MultipartFile arquivo) throws IOException {
        Long eu = atual.id();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("foto:" + eu, 20, HORA);
        if (freado != null) return freado;
        return ResponseEntity.ok(Map.of("foto", grupos.trocarFoto(eu, id, arquivo.getOriginalFilename(), arquivo.getBytes())));
    }

    @DeleteMapping("/{id}/foto")
    public Map<String, Object> tiraFoto(@PathVariable Long id) {
        grupos.tirarFoto(atual.id(), id);
        return OK;
    }

    @GetMapping("/{id}/foto")
    public ResponseEntity<byte[]> verFoto(@PathVariable Long id) throws IOException {
        return grupos.foto(atual.id(), id).map(f -> ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
                .eTag("\"" + f.hash() + "\"")
                .header("Content-Security-Policy", "default-src 'none'; sandbox")
                .contentType(MediaType.parseMediaType(f.tipo()))
                .body(f.bytes()))
                .orElse(ResponseEntity.notFound().build());
    }

    /* ---------- MENSAGENS ---------- */

    @GetMapping("/{id}/mensagens")
    public Map<String, Object> conversa(@PathVariable Long id, @RequestParam(required = false) Long antes) {
        return grupos.conversa(atual.id(), id, antes);
    }

    @PostMapping("/{id}/mensagens")
    public ResponseEntity<Object> envia(@PathVariable Long id, @RequestBody Mensagem m) {
        Usuario eu = atual.usuario();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("chat:" + eu.getId(), 40, Duration.ofMinutes(1));
        if (freado != null) return freado;
        return ResponseEntity.ok(grupos.enviar(eu, id, m.texto));
    }

    @PutMapping("/{id}/mensagens/{mensagem}")
    public Map<String, Object> edita(@PathVariable Long id, @PathVariable Long mensagem, @RequestBody Mensagem m) {
        return grupos.editar(atual.usuario(), id, mensagem, m.texto);
    }

    @PostMapping("/{id}/lida")
    public Map<String, Object> lida(@PathVariable Long id) {
        grupos.marcarLida(atual.id(), id);
        return OK;
    }
}
