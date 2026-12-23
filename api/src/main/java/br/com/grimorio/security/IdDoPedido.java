package br.com.grimorio.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class IdDoPedido extends OncePerRequestFilter {
    public static final String CABECALHO = "X-Request-Id";
    private static final Pattern VALIDO = Pattern.compile("[A-Za-z0-9-]{8,64}");

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain cadeia)
            throws ServletException, IOException {
        String veio = req.getHeader(CABECALHO);
        String id = veio != null && VALIDO.matcher(veio).matches() ? veio : UUID.randomUUID().toString();
        MDC.put("pedido", id);
        res.setHeader(CABECALHO, id);
        try {
            cadeia.doFilter(req, res);
        } finally {
            MDC.remove("pedido");
        }
    }
}
