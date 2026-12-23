package br.com.grimorio.web;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.security.Auditoria;
import br.com.grimorio.service.DuasEtapasService;
import br.com.grimorio.service.UsuarioService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/duas-etapas")
public class DuasEtapasController {
    private static final String PENDENTE = "grimorio.totp-novo";
    private static final String ERRO = "erro";
    private static final String ATIVA = "ativa";

    private final DuasEtapasService duasEtapas;
    private final UsuarioService usuarios;
    private final Atual atual;

    public DuasEtapasController(DuasEtapasService duasEtapas, UsuarioService usuarios, Atual atual) {
        this.duasEtapas = duasEtapas;
        this.usuarios = usuarios;
        this.atual = atual;
    }

    public static class Corpo {
        public String codigo;
        public String senha;
    }

    @PostMapping("/iniciar")
    public ResponseEntity<Object> iniciar(HttpServletRequest req) {
        Usuario u = atual.usuario();
        if (u.temDuasEtapas()) return ResponseEntity.badRequest().body(Map.of(ERRO, "as duas etapas já estão ligadas"));
        DuasEtapasService.Preparo p = duasEtapas.preparar(u.getLogin());
        req.getSession().setAttribute(PENDENTE, p.segredo());
        return ResponseEntity.ok(Map.of("segredo", p.segredo(), "uri", p.uri(), "qr", p.qr()));
    }

    @PostMapping("/confirmar")
    public ResponseEntity<Object> confirmar(@RequestBody Corpo c, HttpServletRequest req) {
        Usuario u = atual.usuario();
        HttpSession s = req.getSession(false);
        Object segredo = s == null ? null : s.getAttribute(PENDENTE);
        if (!(segredo instanceof String sg)) return ResponseEntity.badRequest().body(Map.of(ERRO, "comece de novo a ativação"));
        if (!duasEtapas.ativar(u.getId(), sg, c == null ? null : c.codigo))
            return ResponseEntity.badRequest().body(Map.of(ERRO, "código errado; confira o relógio do aparelho e tente de novo"));
        s.removeAttribute(PENDENTE);
        Auditoria.evento("duas-etapas-ligou", u.getId(), "");
        return ResponseEntity.ok(Map.of(ATIVA, true));
    }

    @PostMapping("/desligar")
    public ResponseEntity<Object> desligar(@RequestBody Corpo c) {
        Usuario u = atual.usuario();
        if (!u.temDuasEtapas()) return ResponseEntity.ok(Map.of(ATIVA, false));
        if (c == null || !usuarios.conferirSenha(u.getId(), c.senha) || !duasEtapas.confere(u.getId(), c.codigo))
            return ResponseEntity.status(403).body(Map.of(ERRO, "senha ou código errado", "codigo", "proibido"));
        duasEtapas.desligar(u.getId());
        Auditoria.evento("duas-etapas-desligou", u.getId(), "");
        return ResponseEntity.ok(Map.of(ATIVA, false));
    }
}
