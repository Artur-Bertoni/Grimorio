package br.com.grimorio.web;

import br.com.grimorio.service.ConquistaService;
import br.com.grimorio.service.UsuarioService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/eu/conquistas")
public class ConquistaController {
    private static final Map<String, Object> OK = Map.of("ok", true);

    private final Atual atual;
    private final ConquistaService conquistas;
    private final UsuarioService usuarios;

    public ConquistaController(Atual atual, ConquistaService conquistas, UsuarioService usuarios) {
        this.usuarios = usuarios;
        this.atual = atual;
        this.conquistas = conquistas;
    }

    @GetMapping
    public Map<String, Object> minhas() {
        return conquistas.minhas(atual.usuario());
    }

    public static class Escolha {
        public List<String> insignias;
        public Boolean esconde;
        public Boolean mostraApoio;
    }

    @PutMapping
    public Map<String, Object> escolhe(@RequestBody Escolha e) {
        if (e.mostraApoio != null) usuarios.mostraApoio(atual.id(), e.mostraApoio);
        conquistas.escolhe(atual.usuario(), e.insignias, e.esconde);
        return conquistas.minhas(usuarios.porId(atual.id()));
    }

    @PostMapping("/avisadas")
    public Map<String, Object> avisadas() {
        conquistas.avisadas(atual.id());
        return OK;
    }
}
