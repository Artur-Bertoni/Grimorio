package br.com.grimorio.web;

import br.com.grimorio.service.map.MapaService.CorpoElemento;
import br.com.grimorio.service.map.MapaService.CorpoLote;
import br.com.grimorio.service.map.MapaService.CorpoMapa;
import br.com.grimorio.service.map.MapaService.CorpoRota;
import br.com.grimorio.service.map.MapaService.CorpoTurno;
import br.com.grimorio.service.map.MapaService;
import br.com.grimorio.service.map.MapaVisao;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/c/{cid}/mapas")
public class MapaController {
    private final MapaService mapas;
    private final Atual atual;

    public MapaController(MapaService mapas, Atual atual) {
        this.mapas = mapas;
        this.atual = atual;
    }

    public static class CorpoAtivo { public boolean ativo = true; }

    public static class CorpoPing {
        public double x;
        public double y;
    }

    public static class CorpoDesfazer { public Long seq; }

    public static class CorpoLeva {
        public double x;
        public double y;
        public double z = 1;
    }

    @GetMapping
    public List<Map<String, Object>> listar(@PathVariable long cid) {
        return mapas.listar(cid, atual.id());
    }

    @GetMapping("/eventos")
    public ResponseEntity<SseEmitter> eventos(@PathVariable long cid) {
        SseEmitter em = mapas.inscrever(cid, atual.id());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("X-Accel-Buffering", "no")
                .contentType(MediaType.TEXT_EVENT_STREAM)
                .body(em);
    }

    @PostMapping
    public Map<String, Object> criar(@PathVariable long cid, @RequestBody(required = false) CorpoMapa c) {
        return mapas.criar(cid, atual.id(), c);
    }

    @GetMapping("/{mid}")
    public Map<String, Object> estado(@PathVariable long cid, @PathVariable long mid, @RequestParam(required = false) Long desde) {
        return mapas.estado(cid, atual.id(), mid, desde);
    }

    @PutMapping("/{mid}")
    public Map<String, Object> editar(@PathVariable long cid, @PathVariable long mid, @RequestBody CorpoMapa c) {
        return mapas.editar(cid, atual.id(), mid, c);
    }

    @PostMapping("/{mid}/ativo")
    public Map<String, Object> ativar(@PathVariable long cid, @PathVariable long mid, @RequestBody(required = false) CorpoAtivo c) {
        return mapas.ativar(cid, atual.id(), mid, c == null || c.ativo);
    }

    @DeleteMapping("/{mid}")
    public ResponseEntity<Void> apagar(@PathVariable long cid, @PathVariable long mid) {
        mapas.apagar(cid, atual.id(), mid);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/turno")
    public Map<String, Object> novoTurno(@PathVariable long cid) {
        return mapas.novoTurno(cid, atual.id());
    }

    @PutMapping("/turno")
    public Map<String, Object> sincronizaTurno(@PathVariable long cid, @RequestBody CorpoTurno c) {
        return mapas.sincronizaTurno(cid, atual.id(), c);
    }

    @PostMapping("/{mid}/desfazer")
    public Map<String, Object> desfazer(@PathVariable long cid, @PathVariable long mid, @RequestBody(required = false) CorpoDesfazer c) {
        return mapas.desfazer(cid, atual.id(), mid, c == null ? null : c.seq);
    }

    @GetMapping("/{mid}/historico")
    public List<Map<String, Object>> historico(@PathVariable long cid, @PathVariable long mid, @RequestParam(defaultValue = "60") int limite) {
        return mapas.historico(cid, atual.id(), mid, limite);
    }

    @GetMapping("/{mid}/tile/{tx}/{ty}")
    public ResponseEntity<Resource> tile(@PathVariable long cid, @PathVariable long mid, @PathVariable int tx, @PathVariable int ty,
                                         @RequestParam(required = false) String v) {
        MapaVisao.Pedaco p = mapas.pedaco(cid, atual.id(), mid, tx, ty, v);
        CacheControl cc = p.guarda() ? CacheControl.maxAge(Duration.ofDays(1)).cachePrivate() : CacheControl.noStore();
        return ResponseEntity.ok().cacheControl(cc).contentType(MediaType.parseMediaType(p.tipo())).body(p.corpo());
    }

    @PostMapping("/{mid}/rota")
    public Map<String, Object> rota(@PathVariable long cid, @PathVariable long mid, @RequestBody CorpoRota c) {
        return mapas.rota(cid, atual.id(), mid, c);
    }

    @PostMapping("/{mid}/ping")
    public ResponseEntity<Void> ping(@PathVariable long cid, @PathVariable long mid, @RequestBody CorpoPing c) {
        mapas.ping(cid, atual.id(), mid, c.x, c.y);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{mid}/leva")
    public ResponseEntity<Void> leva(@PathVariable long cid, @PathVariable long mid, @RequestBody CorpoLeva c) {
        mapas.leva(cid, atual.id(), mid, c.x, c.y, c.z);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{mid}/elementos")
    public Map<String, Object> criarElemento(@PathVariable long cid, @PathVariable long mid, @RequestBody CorpoElemento c) {
        return mapas.criarElemento(cid, atual.id(), mid, c);
    }

    @PutMapping("/{mid}/elementos")
    public Map<String, Object> lote(@PathVariable long cid, @PathVariable long mid, @RequestBody CorpoLote c) {
        return mapas.lote(cid, atual.id(), mid, c);
    }

    @PutMapping("/{mid}/elementos/{eid}")
    public Map<String, Object> mudarElemento(@PathVariable long cid, @PathVariable long mid, @PathVariable long eid,
                                             @RequestBody CorpoElemento c) {
        return mapas.mudarElemento(cid, atual.id(), mid, eid, c);
    }

    @DeleteMapping("/{mid}/elementos/{eid}")
    public Map<String, Long> removerElemento(@PathVariable long cid, @PathVariable long mid, @PathVariable long eid) {
        return Map.of("seq", mapas.removerElemento(cid, atual.id(), mid, eid));
    }
}
