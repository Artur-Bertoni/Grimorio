package br.com.grimorio.web;

import br.com.grimorio.service.GuiaService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/guias")
public class AdminGuiasController {
    private final GuiaService guias;

    public AdminGuiasController(GuiaService guias) {
        this.guias = guias;
    }

    @GetMapping
    public List<Map<String, Object>> listar() {
        return guias.listar();
    }

    @PostMapping
    public Map<String, Object> enviar(@RequestParam MultipartFile arquivo) throws IOException {
        return guias.salvar(arquivo.getOriginalFilename(), arquivo.getBytes());
    }

    @GetMapping("/{slug}/arquivo")
    public ResponseEntity<String> baixar(@PathVariable String slug) {
        return guias.original(slug)
                .map(t -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION,
                                ContentDisposition.attachment().filename(slug + ".md", StandardCharsets.UTF_8).build().toString())
                        .contentType(new MediaType("text", "markdown", StandardCharsets.UTF_8))
                        .body(t))
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{slug}")
    public ResponseEntity<Void> remover(@PathVariable String slug) {
        guias.remover(slug);
        return ResponseEntity.noContent().build();
    }
}
