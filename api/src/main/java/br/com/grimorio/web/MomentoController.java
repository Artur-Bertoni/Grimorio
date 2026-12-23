package br.com.grimorio.web;

import br.com.grimorio.service.CorteDeTexto;
import br.com.grimorio.service.CampanhaEventos;
import br.com.grimorio.service.CampanhaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/c/{cid}/momentos")
public class MomentoController {
    private static final Set<String> TIPOS = Set.of(
            "sessao", "combate", "fim-combate", "descanso", "nivel", "queda", "mensagem");
    private static final int MAX_TEXTO = 160;
    private static final int MAX_QUEM = 80;

    private final CampanhaService camp;
    private final CampanhaEventos eventos;
    private final Atual atual;

    public MomentoController(CampanhaService camp, CampanhaEventos eventos, Atual atual) {
        this.camp = camp;
        this.eventos = eventos;
        this.atual = atual;
    }

    public static class CorpoMomento {
        public String tipo;
        public String texto;
        public String quem;
        public Long para;
    }

    @PostMapping
    public ResponseEntity<Object> disparar(@PathVariable Long cid, @RequestBody CorpoMomento c) {
        camp.exigeMestre(cid, atual.id());
        if (c.tipo == null || !TIPOS.contains(c.tipo))
            return ResponseEntity.badRequest().body(Map.of("erro", "momento desconhecido"));
        if (c.para != null && camp.papelDe(cid, c.para).isEmpty())
            return ResponseEntity.badRequest().body(Map.of("erro", "essa pessoa não está nesta campanha"));
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("tipo", "momento");
        d.put("momento", c.tipo);
        d.put("texto", corta(c.texto, MAX_TEXTO));
        d.put("quem", corta(c.quem, MAX_QUEM));
        d.put("privado", c.para != null);
        d.put("em", System.currentTimeMillis());
        eventos.momento(cid, Map.copyOf(d), c.para);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    private static String corta(String s, int max) {
        if (s == null) return "";
        String t = s.strip();
        return CorteDeTexto.corta(t, max);
    }
}
