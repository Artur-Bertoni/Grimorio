package br.com.grimorio.web;

import br.com.grimorio.model.Papel;
import br.com.grimorio.security.Freio;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.IaService;
import br.com.grimorio.service.Idioma;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/c/{cid}/ia")
public class IaController {
    private static final int PERGUNTAS_POR_HORA = 60;
    private final IaService ia;
    private final CampanhaService camp;
    private final Atual atual;
    private final Freio freio;

    public IaController(IaService ia, CampanhaService camp, Atual atual, Freio freio) {
        this.freio = freio;
        this.ia = ia;
        this.camp = camp;
        this.atual = atual;
    }

    @PostMapping
    public ResponseEntity<Object> perguntar(@PathVariable Long cid, @RequestBody IaService.Pergunta p) {
        Papel papel = camp.exigeMembro(cid, atual.id());
        if (!ia.configurada())
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("erro", "a IA não está disponível agora"));
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("ia:" + atual.id(), PERGUNTAS_POR_HORA, Duration.ofHours(1));
        if (freado != null) return freado;
        try {
            p.mestre = (papel == Papel.MESTRE);
            return ResponseEntity.ok(Map.of("texto", ia.responder(p, Idioma.de(atual.usuario().getIdioma()))));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("erro", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of("erro", e.getMessage()));
        }
    }
}
