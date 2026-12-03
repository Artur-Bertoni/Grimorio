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
import java.util.Optional;

public class ContaDoPedido extends OncePerRequestFilter {
    public static final String ATRIBUTO = "grimorio.usuario";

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
            HttpSession s = req.getSession(false);
            if (s != null) s.invalidate();
            SecurityContextHolder.clearContext();
            res.setStatus(401);
            res.setContentType("application/json;charset=UTF-8");
            res.getWriter().write("{\"erro\":\"esta conta foi desativada\",\"codigo\":\"conta-desativada\"}");
            return;
        }
        req.setAttribute(ATRIBUTO, u.get());
        cadeia.doFilter(req, res);
    }
}
