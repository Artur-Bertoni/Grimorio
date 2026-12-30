package br.com.grimorio.security;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.UsuarioRepo;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;

public class ContaDoPedido extends OncePerRequestFilter {
    public static final String ATRIBUTO = "grimorio.usuario";
    public static final String SENHA_DA_SESSAO = "grimorio.senha";

    private final UsuarioRepo usuarios;

    public ContaDoPedido(UsuarioRepo usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        String p = req.getRequestURI();
        return !(p.startsWith("/api/") || p.startsWith("/midia/"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain cadeia)
            throws ServletException, IOException {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !a.isAuthenticated() || a instanceof AnonymousAuthenticationToken) {
            cadeia.doFilter(req, res);
            return;
        }
        Optional<Usuario> u = usuarios.findByLoginIgnoreCase(a.getName());
        if (u.isEmpty() || !u.get().isAtivo()) {
            encerra(req, res, "esta conta foi desativada", "conta-desativada");
            return;
        }
        if (u.get().estaBloqueada()) {
            encerra(req, res, Bloqueio.json(u.get()));
            Bloqueio.lembra(req, u.get().getId());
            return;
        }
        HttpSession s = req.getSession(false);
        if (s != null) {
            String digital = digital(u.get().getSenhaHash());
            Object daSessao = s.getAttribute(SENHA_DA_SESSAO);
            if (daSessao == null) s.setAttribute(SENHA_DA_SESSAO, digital);
            else if (!digital.equals(daSessao)) {
                Auditoria.evento("sessao-encerrada", u.get().getId(), "a senha mudou");
                encerra(req, res, "a senha desta conta mudou; entre de novo", "sessao-encerrada");
                return;
            }
        }
        req.setAttribute(ATRIBUTO, u.get());
        cadeia.doFilter(req, res);
    }

    public static void lembraSenha(HttpServletRequest req, String senhaHash) {
        HttpSession s = req.getSession(false);
        if (s != null) s.setAttribute(SENHA_DA_SESSAO, digital(senhaHash));
    }

    static String digital(String senhaHash) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(String.valueOf(senhaHash).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(h, 0, 16);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }

    private static void encerra(HttpServletRequest req, HttpServletResponse res, String msg, String codigo) throws IOException {
        encerra(req, res, "{\"erro\":\"" + msg + "\",\"codigo\":\"" + codigo + "\"}");
    }

    private static void encerra(HttpServletRequest req, HttpServletResponse res, String corpo) throws IOException {
        HttpSession s = req.getSession(false);
        if (s != null) s.invalidate();
        SecurityContextHolder.clearContext();
        res.setStatus(401);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write(corpo);
    }
}
