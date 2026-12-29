package br.com.grimorio.web;

import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Papel;
import br.com.grimorio.service.ApagaCampanhaService;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.media.MidiaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.*;

@RestController
@RequestMapping("/api/campanhas")
public class CampanhaController {
    private final CampanhaService svc;
    private final Atual atual;
    private final MidiaService midia;
    private final ApagaCampanhaService apagador;

    public CampanhaController(CampanhaService svc, Atual atual, MidiaService midia, ApagaCampanhaService apagador) {
        this.svc = svc;
        this.atual = atual;
        this.midia = midia;
        this.apagador = apagador;
    }

    public static class CorpoCampanha {
        public String nome;
        public String sistema;
        public String descricao;
        public String tema;
        public Boolean arquivada;
        public String capa;
        public Boolean rolagensAbertas;
    }

    @GetMapping
    public List<Map<String, Object>> minhas() {
        return svc.minhas(atual.id());
    }

    @PostMapping
    public Map<String, Object> criar(@RequestBody CorpoCampanha c) throws IOException {
        Campanha nova = svc.criar(atual.id(), c.nome, c.sistema);
        midia.prepararPastas(nova.getId());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", nova.getId());
        m.put("nome", nova.getNome());
        return m;
    }

    @PutMapping("/{cid}")
    public Map<String, Object> editar(@PathVariable Long cid, @RequestBody CorpoCampanha c) {
        svc.editar(cid, atual.id(), new CampanhaService.Edicao(c.nome, c.sistema, c.descricao, c.tema,
                c.arquivada, c.capa, c.rolagensAbertas));
        return Map.of("ok", true);
    }

    @DeleteMapping("/{cid}")
    public ResponseEntity<Void> apagar(@PathVariable Long cid) throws IOException {
        apagador.apagar(cid, atual.id());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{cid}/sair")
    public Map<String, Object> sair(@PathVariable Long cid) {
        svc.sair(cid, atual.id());
        return Map.of("ok", true);
    }

    // ---------- membros ----------

    @GetMapping("/{cid}/membros")
    public List<Map<String, Object>> membros(@PathVariable Long cid) {
        return svc.membrosDe(cid, atual.id());
    }

    public static class CorpoPapel { public String papel; }

    @PutMapping("/{cid}/membros/{uid}")
    public Map<String, Object> trocarPapel(@PathVariable Long cid, @PathVariable Long uid,
                                           @RequestBody CorpoPapel c) {
        Papel p = "MESTRE".equalsIgnoreCase(c.papel) ? Papel.MESTRE : Papel.JOGADOR;
        svc.trocarPapel(cid, atual.id(), uid, p);
        return Map.of("ok", true);
    }

    @DeleteMapping("/{cid}/membros/{uid}")
    public ResponseEntity<Void> removerMembro(@PathVariable Long cid, @PathVariable Long uid) {
        svc.remover(cid, atual.id(), uid);
        return ResponseEntity.noContent().build();
    }
}
