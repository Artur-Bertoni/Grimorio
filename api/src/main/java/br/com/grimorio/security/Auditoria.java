package br.com.grimorio.security;

import br.com.grimorio.service.CorteDeTexto;
import br.com.grimorio.model.Usuario;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

public final class Auditoria {
    private static final Logger log = LoggerFactory.getLogger("grimorio.auditoria");

    private Auditoria() { }

    public static void evento(String tipo, Long usuarioId, String detalhe) {
        if (log.isInfoEnabled())
            log.info("evento={} usuario={} {}", limpo(tipo), usuarioId == null ? "-" : usuarioId, limpo(detalhe));
    }

    public static Long usuarioDoPedido() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes r
                && r.getRequest().getAttribute(ContaDoPedido.ATRIBUTO) instanceof Usuario u) return u.getId();
        return null;
    }

    static String limpo(String s) {
        if (s == null) return "";
        String t = s.replaceAll("[\\r\\n\\t]", " ");
        return CorteDeTexto.corta(t, 200);
    }
}
