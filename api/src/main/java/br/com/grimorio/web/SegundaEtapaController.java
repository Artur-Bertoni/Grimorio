package br.com.grimorio.web;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Auditoria;
import br.com.grimorio.security.Freio;
import br.com.grimorio.security.LoginDireto;
import br.com.grimorio.security.SegundaEtapa;
import br.com.grimorio.service.DuasEtapasService;
import br.com.grimorio.service.UsuarioService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/publico/duas-etapas")
public class SegundaEtapaController {
    private static final String ERRO = "erro";
    private static final String CODIGO = "codigo";

    private final SegundaEtapa etapa;
    private final DuasEtapasService duasEtapas;
    private final UsuarioService usuarios;
    private final LoginDireto login;
    private final Freio freio;

    public SegundaEtapaController(SegundaEtapa etapa, DuasEtapasService duasEtapas, UsuarioService usuarios,
                                  LoginDireto login, Freio freio) {
        this.etapa = etapa;
        this.duasEtapas = duasEtapas;
        this.usuarios = usuarios;
        this.login = login;
        this.freio = freio;
    }

    private static ResponseEntity<Object> vencido() {
        return ResponseEntity.status(410).body(Map.of(ERRO, "o tempo para digitar o código acabou; entre de novo", CODIGO, "vencido"));
    }

    @GetMapping
    public ResponseEntity<Object> pendente(HttpServletRequest req) {
        return etapa.pendente(req)
                .<ResponseEntity<Object>>map(p -> ResponseEntity.ok(Map.of("como", p.como())))
                .orElseGet(SegundaEtapaController::vencido);
    }

    public static class PedidoDoCodigo {
        public String codigo;
    }

    @PostMapping
    public ResponseEntity<Object> confere(@RequestBody PedidoDoCodigo c, HttpServletRequest req, HttpServletResponse res) {
        SegundaEtapa.Pendente p = etapa.pendente(req).orElse(null);
        if (p == null) return vencido();
        ResponseEntity<Object> freado = freio.recusaSeExcedeu("duas-etapas:" + p.uid(), 5, Duration.ofMinutes(15));
        if (freado != null) return freado;
        Usuario u;
        try {
            u = usuarios.porId(p.uid());
        } catch (IllegalArgumentException _) {
            u = null;
        }
        if (u == null || !u.isAtivo()) {
            etapa.esquece(req);
            return ResponseEntity.status(401).body(Map.of(ERRO, "esta conta foi desativada", CODIGO, "conta-desativada"));
        }
        if (u.estaBloqueada()) {
            etapa.esquece(req);
            return ResponseEntity.status(401).body(br.com.grimorio.security.Bloqueio.corpo(u));
        }
        String codigo = c == null || c.codigo == null ? "" : c.codigo.replaceAll("\\s", "");
        if (codigo.isEmpty()) return ResponseEntity.status(400).body(Map.of(ERRO, "digite o código do app autenticador", CODIGO, "duas-etapas"));
        if (!duasEtapas.confere(u.getId(), codigo)) {
            Auditoria.evento("duas-etapas-errou", u.getId(), p.como());
            return ResponseEntity.status(401).body(Map.of(ERRO, "código errado ou vencido", CODIGO, "codigo-errado"));
        }
        etapa.esquece(req);
        login.entra(u, p.como() + "-duas-etapas", req, res);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("ok", true);
        r.put("destino", p.destino() == null ? "" : p.destino());
        return ResponseEntity.ok(r);
    }

    @DeleteMapping
    public ResponseEntity<Void> desiste(HttpServletRequest req) {
        etapa.esquece(req);
        return ResponseEntity.noContent().build();
    }
}
