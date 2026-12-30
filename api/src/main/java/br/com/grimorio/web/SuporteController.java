package br.com.grimorio.web;

import br.com.grimorio.service.Idioma;
import br.com.grimorio.service.SuporteService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SuporteController {
    private final SuporteService suporte;
    private final Atual atual;

    public SuporteController(SuporteService suporte, Atual atual) {
        this.suporte = suporte;
        this.atual = atual;
    }

    public static class Corpo {
        public String assunto;
        public String mensagem;
        public String contato;
        public String contexto;
    }

    @PostMapping("/suporte")
    public Map<String, Object> abrir(@RequestBody Corpo c) {
        return suporte.abrir(atual.usuario(), c.assunto, c.mensagem, c.contato, c.contexto);
    }

    @GetMapping("/admin/suporte")
    public List<Map<String, Object>> recentes() {
        return suporte.recentes();
    }

    public record Resolucao(boolean resolvido) { }

    @PutMapping("/admin/suporte/{id}")
    public Map<String, Object> resolver(@PathVariable Long id, @RequestBody Resolucao r) {
        suporte.resolver(id, r.resolvido());
        return Map.of("ok", true);
    }

    @PostMapping("/admin/suporte/teste")
    public ResponseEntity<Map<String, Object>> testar() {
        try {
            suporte.testar(ServletUriComponentsBuilder.fromCurrentContextPath().toUriString(),
                    Idioma.de(atual.usuario().getIdioma()));
            return ResponseEntity.ok(Map.of("ok", true, "para", suporte.destino()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(502).body(Map.of("erro", "o e-mail não saiu: " + suporte.explicar(e)));
        }
    }
}
