package br.com.grimorio.security;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.service.UsuarioService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.rememberme.TokenBasedRememberMeServices;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Component;

@Component
public class LoginDireto {
    private final UsuarioService usuarios;
    private final TokenBasedRememberMeServices lembrar;
    private final HttpSessionSecurityContextRepository contextos = new HttpSessionSecurityContextRepository();

    public LoginDireto(UsuarioService usuarios, TokenBasedRememberMeServices lembrar) {
        this.usuarios = usuarios;
        this.lembrar = lembrar;
    }

    public void renova(Usuario u, HttpServletRequest req, HttpServletResponse res) {
        abre(u, req, res);
    }

    public void entra(Usuario u, String como, HttpServletRequest req, HttpServletResponse res) {
        abre(u, req, res);
        Auditoria.evento("login-" + como, u.getId(), "");
    }

    private void abre(Usuario u, HttpServletRequest req, HttpServletResponse res) {
        UserDetails ud = usuarios.loadUserByUsername(u.getLogin());
        UsernamePasswordAuthenticationToken auth = UsernamePasswordAuthenticationToken.authenticated(ud, null, ud.getAuthorities());
        if (req.getSession(false) != null) req.changeSessionId();
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(auth);
        SecurityContextHolder.setContext(ctx);
        contextos.saveContext(ctx, req, res);
        lembrar.loginSuccess(req, res, auth);
        ContaDoPedido.lembraSenha(req, u.getSenhaHash());
    }
}
