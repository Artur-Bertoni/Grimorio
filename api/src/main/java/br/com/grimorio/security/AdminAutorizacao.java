package br.com.grimorio.security;

import br.com.grimorio.repo.UsuarioRepo;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.stereotype.Component;

import java.util.function.Supplier;

@Component
public class AdminAutorizacao implements AuthorizationManager<RequestAuthorizationContext> {
    private final UsuarioRepo usuarios;

    public AdminAutorizacao(UsuarioRepo usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    public AuthorizationDecision authorize(Supplier<? extends Authentication> auth, RequestAuthorizationContext ctx) {
        Authentication a = auth.get();
        if (a == null || !a.isAuthenticated() || a.getName() == null) return new AuthorizationDecision(false);
        boolean ok = usuarios.findByLoginIgnoreCase(a.getName())
                .map(u -> u.isAdmin() && u.isAtivo())
                .orElse(false);
        return new AuthorizationDecision(ok);
    }
}
