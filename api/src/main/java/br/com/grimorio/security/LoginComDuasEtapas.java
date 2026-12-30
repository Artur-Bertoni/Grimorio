package br.com.grimorio.security;

import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.DuasEtapasService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.WebAuthenticationDetails;

public class LoginComDuasEtapas extends DaoAuthenticationProvider {
    private final UsuarioRepo usuarios;
    private final DuasEtapasService duasEtapas;

    public LoginComDuasEtapas(UserDetailsService contas, PasswordEncoder enc, UsuarioRepo usuarios,
                              DuasEtapasService duasEtapas) {
        super(contas);
        setPasswordEncoder(enc);
        setPreAuthenticationChecks(ud -> {
            if (!ud.isEnabled()) throw new DisabledException("conta desativada");
        });
        this.usuarios = usuarios;
        this.duasEtapas = duasEtapas;
    }

    public static class ContaBloqueada extends BadCredentialsException {
        private final transient Usuario conta;

        public ContaBloqueada(Usuario conta) {
            super("conta bloqueada");
            this.conta = conta;
        }

        public Usuario conta() { return conta; }
    }

    public static class CodigoNecessario extends BadCredentialsException {
        private final Long uid;

        public CodigoNecessario(Long uid) {
            super("falta o código das duas etapas");
            this.uid = uid;
        }

        public Long uid() { return uid; }
    }

    public static class CodigoErrado extends BadCredentialsException {
        public CodigoErrado() { super("código das duas etapas errado"); }
    }

    public static class Detalhes extends WebAuthenticationDetails {
        private final transient String codigo;

        public Detalhes(HttpServletRequest req) {
            super(req);
            this.codigo = req.getParameter("codigo");
        }

        public String codigo() { return codigo; }

        @Override
        public boolean equals(Object o) {
            return o instanceof Detalhes && super.equals(o);
        }

        @Override
        public int hashCode() {
            return super.hashCode();
        }
    }

    @Override
    protected void additionalAuthenticationChecks(UserDetails conta, UsernamePasswordAuthenticationToken pedido) {
        super.additionalAuthenticationChecks(conta, pedido);
        Usuario u = usuarios.findByLoginIgnoreCase(conta.getUsername())
                .orElseThrow(() -> new BadCredentialsException("conta não encontrada"));
        if (u.estaBloqueada()) throw new ContaBloqueada(u);
        if (!u.temDuasEtapas()) return;
        String codigo = pedido.getDetails() instanceof Detalhes d ? d.codigo() : null;
        if (codigo == null || codigo.isBlank()) throw new CodigoNecessario(u.getId());
        if (!duasEtapas.confere(u.getId(), codigo)) {
            Auditoria.evento("duas-etapas-errou", u.getId(), "");
            throw new CodigoErrado();
        }
    }
}
