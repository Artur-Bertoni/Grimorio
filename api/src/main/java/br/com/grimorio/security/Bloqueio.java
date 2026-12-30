package br.com.grimorio.security;

import br.com.grimorio.model.Usuario;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

public final class Bloqueio {
    public static final String CODIGO = "conta-bloqueada";
    private static final String CHAVE = "grimorio.bloqueio";
    private static final ObjectMapper JSON = JsonMapper.builder().build();

    private Bloqueio() { }

    public static Map<String, Object> corpo(Usuario u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("erro", "esta conta está bloqueada");
        m.put("codigo", CODIGO);
        m.put("motivo", u.getBloqueioMotivo() == null ? "" : u.getBloqueioMotivo());
        m.put("ate", u.getBloqueadaAte() == null ? null : u.getBloqueadaAte().toEpochMilli());
        return m;
    }

    public static String json(Usuario u) {
        return JSON.writeValueAsString(corpo(u));
    }

    public static void lembra(HttpServletRequest req, Long uid) {
        req.getSession(true).setAttribute(CHAVE, uid);
    }

    public static Optional<Long> lembrado(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        return s != null && s.getAttribute(CHAVE) instanceof Long uid ? Optional.of(uid) : Optional.empty();
    }
}
