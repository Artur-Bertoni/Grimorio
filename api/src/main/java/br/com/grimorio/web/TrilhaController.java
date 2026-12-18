package br.com.grimorio.web;

import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.TrilhaDaMesa;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/c/{cid}/trilha")
public class TrilhaController {
    private final CampanhaService camp;
    private final TrilhaDaMesa trilha;
    private final Atual atual;

    public TrilhaController(CampanhaService camp, TrilhaDaMesa trilha, Atual atual) {
        this.camp = camp;
        this.trilha = trilha;
        this.atual = atual;
    }

    public static class CorpoTrilha {
        public Long id;
        public boolean tocando;
        public double pos;
        public boolean repete;
    }

    @GetMapping
    public Map<String, Object> ler(@PathVariable Long cid) {
        camp.exigeMembro(cid, atual.id());
        return trilha.estado(cid);
    }

    @PutMapping
    public ResponseEntity<Object> trocar(@PathVariable Long cid, @RequestBody CorpoTrilha c) {
        camp.exigeMestre(cid, atual.id());
        if (c.id == null) {
            trilha.parar(cid);
            return ResponseEntity.ok(Map.of("ok", true));
        }
        if (!trilha.tocar(cid, c.id, c.tocando, c.pos, c.repete))
            return ResponseEntity.badRequest().body(Map.of("erro", "faixa não encontrada"));
        return ResponseEntity.ok(Map.of("ok", true));
    }
}
