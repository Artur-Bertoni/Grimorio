package br.com.grimorio.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Locale;

public class FreioDeLogin extends OncePerRequestFilter {
    static final Duration JANELA = Duration.ofMinutes(15);
    private static final int POR_CONTA_E_IP = 5;
    private static final int POR_IP = 30;
    private static final int POR_CONTA = 20;

    private final Freio freio;

    public FreioDeLogin(Freio freio) {
        this.freio = freio;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        return !("POST".equals(req.getMethod()) && "/api/login".equals(req.getRequestURI()));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain cadeia)
            throws ServletException, IOException {
        String travada = travada(conta(req), req.getRemoteAddr());
        if (travada != null) {
            long seg = freio.segundosAteLiberar(travada, JANELA);
            Auditoria.evento("login-freado", null, "conta=" + pseudonimo(req));
            res.setStatus(429);
            res.setHeader("Retry-After", String.valueOf(seg));
            res.setContentType("application/json;charset=UTF-8");
            res.getWriter().write("{\"erro\":\"tentativas demais; espere " + Math.max(1, (seg + 59) / 60)
                    + " min e tente de novo\",\"codigo\":\"muitas-tentativas\"}");
            return;
        }
        cadeia.doFilter(req, res);
    }

    private String travada(String conta, String ip) {
        if (freio.travado(chaveContaIp(conta, ip), POR_CONTA_E_IP, JANELA)) return chaveContaIp(conta, ip);
        if (freio.travado(chaveIp(ip), POR_IP, JANELA)) return chaveIp(ip);
        if (freio.travado(chaveConta(conta), POR_CONTA, JANELA)) return chaveConta(conta);
        return null;
    }

    void errou(HttpServletRequest req) {
        String conta = conta(req);
        String ip = req.getRemoteAddr();
        freio.conta(chaveContaIp(conta, ip));
        freio.conta(chaveIp(ip));
        freio.conta(chaveConta(conta));
    }

    void acertou(HttpServletRequest req) {
        String conta = conta(req);
        freio.esquece(chaveContaIp(conta, req.getRemoteAddr()));
        freio.esquece(chaveConta(conta));
    }

    static String pseudonimo(HttpServletRequest req) {
        try {
            byte[] h = java.security.MessageDigest.getInstance("SHA-256").digest(conta(req).getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(h, 0, 6);
        } catch (java.security.NoSuchAlgorithmException _) {
            return "?";
        }
    }

    private static String conta(HttpServletRequest req) {
        String c = req.getParameter("login");
        return c == null ? "" : c.trim().toLowerCase(Locale.ROOT);
    }

    private static String chaveContaIp(String conta, String ip) { return "login:" + conta + "@" + ip; }
    private static String chaveIp(String ip) { return "login-ip:" + ip; }
    private static String chaveConta(String conta) { return "login-conta:" + conta; }
}
