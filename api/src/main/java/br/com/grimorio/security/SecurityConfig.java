package br.com.grimorio.security;

import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.ConfigService;
import br.com.grimorio.service.DuasEtapasService;
import org.springframework.security.authentication.AuthenticationProvider;
import br.com.grimorio.service.UsuarioService;
import jakarta.servlet.DispatcherType;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.rememberme.TokenBasedRememberMeServices;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

@Configuration
public class SecurityConfig {
    private static final String JSON_UTF8 = "application/json;charset=UTF-8";
    private static final String COOKIE_LEMBRAR = "GRIMORIO_LEMBRAR";
    private static final String CHAVE_LEMBRAR = ConfigService.LEMBRAR;
    private static final int LEMBRAR_SEG = 30 * 24 * 60 * 60;
    private static final SecureRandom SORTE = new SecureRandom();

    private final MidiaAutorizacao midiaAutorizacao;
    private final AdminAutorizacao adminAutorizacao;

    public SecurityConfig(MidiaAutorizacao midiaAutorizacao, AdminAutorizacao adminAutorizacao) {
        this.midiaAutorizacao = midiaAutorizacao;
        this.adminAutorizacao = adminAutorizacao;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationProvider loginComDuasEtapas(UsuarioService contas, PasswordEncoder enc, UsuarioRepo repo,
                                              DuasEtapasService duasEtapas) {
        return new LoginComDuasEtapas(contas, enc, repo, duasEtapas);
    }

    @Bean
    TokenBasedRememberMeServices lembrarDeMim(UsuarioService usuarios, ConfigService config) {
        TokenBasedRememberMeServices s = new TokenBasedRememberMeServices(chaveDeLembrar(config), usuarios);
        s.setAlwaysRemember(true);
        s.setTokenValiditySeconds(LEMBRAR_SEG);
        s.setCookieName(COOKIE_LEMBRAR);
        return s;
    }

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, UsuarioRepo repoUsuarios, TokenBasedRememberMeServices lembrar,
                                    Freio freio, SegundaEtapa segundaEtapa) {
        CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();
        csrfHandler.setCsrfRequestAttributeName(null);
        FreioDeLogin freioLogin = new FreioDeLogin(freio);

        http
            .addFilterBefore(freioLogin, UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(new ContaDoPedido(repoUsuarios), AuthorizationFilter.class)
            .rememberMe(r -> r
                .rememberMeServices(lembrar)
                .key(lembrar.getKey()))
            .headers(h -> h
                .referrerPolicy(rp -> rp.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.SAME_ORIGIN))
                .permissionsPolicyHeader(pp -> pp.policy("camera=(), microphone=(), geolocation=(), payment=(), usb=()"))
                .contentSecurityPolicy(csp -> csp.policyDirectives(
                    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; "
                    + "font-src 'self' data:; connect-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self'; "
                    + "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'")))
            .csrf(c -> c
                .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()) // NOSONAR
                .csrfTokenRequestHandler(csrfHandler)
                .ignoringRequestMatchers("/api/publico/visita")) // NOSONAR
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
            .httpBasic(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(a -> a
                .dispatcherTypeMatchers(DispatcherType.ASYNC).permitAll()
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers("/api/ping", "/api/registrar", "/api/publico/**").permitAll()
                .requestMatchers("/api/admin/**").access(adminAutorizacao)
                .requestMatchers("/midia/**").access(midiaAutorizacao)
                .anyRequest().authenticated())
            .formLogin(f -> f
                .loginPage("/login")
                .loginProcessingUrl("/api/login")
                .usernameParameter("login")
                .passwordParameter("senha")
                .authenticationDetailsSource(LoginComDuasEtapas.Detalhes::new)
                .successHandler((req, res, auth) -> {
                    freioLogin.acertou(req);
                    repoUsuarios.findByLoginIgnoreCase(auth.getName()).ifPresent(u -> {
                        ContaDoPedido.lembraSenha(req, u.getSenhaHash());
                        Auditoria.evento("login", u.getId(), "");
                    });
                    res.setStatus(200);
                    res.setContentType(JSON_UTF8);
                    res.getWriter().write("{\"ok\":true}");
                })
                .failureHandler((req, res, ex) -> {
                    res.setStatus(401);
                    res.setContentType(JSON_UTF8);
                    if (ex instanceof LoginComDuasEtapas.CodigoNecessario falta) {
                        freioLogin.acertou(req);
                        segundaEtapa.guarda(req, falta.uid(), "senha", null);
                        res.getWriter().write("{\"erro\":\"digite o código do app autenticador\",\"codigo\":\"duas-etapas\"}");
                        return;
                    }
                    if (ex instanceof LoginComDuasEtapas.ContaBloqueada b) {
                        freioLogin.acertou(req);
                        Auditoria.evento("login-bloqueado", b.conta().getId(), "");
                        res.getWriter().write(Bloqueio.json(b.conta()));
                        return;
                    }
                    freioLogin.errou(req);
                    if (ex instanceof LoginComDuasEtapas.CodigoErrado) {
                        res.getWriter().write("{\"erro\":\"código errado ou vencido\",\"codigo\":\"codigo-errado\"}");
                        return;
                    }
                    Auditoria.evento("login-falhou", null, "conta=" + FreioDeLogin.pseudonimo(req));
                    res.getWriter().write("{\"erro\":\"login ou senha inválidos\"}");
                }))
            .logout(l -> l
                .logoutUrl("/api/logout")
                .logoutSuccessHandler((req, res, auth) -> res.setStatus(204))
                .deleteCookies("GRIMORIO", COOKIE_LEMBRAR))
            .exceptionHandling(e -> e
                .accessDeniedHandler((req, res, ex) -> {
                    Auditoria.evento(ex instanceof CsrfException ? "csrf-recusado" : "acesso-negado",
                            req.getAttribute(ContaDoPedido.ATRIBUTO) instanceof br.com.grimorio.model.Usuario u ? u.getId() : null,
                            req.getMethod() + " " + req.getRequestURI());
                    res.setStatus(403);
                    res.setContentType(JSON_UTF8);
                    res.getWriter().write(ex instanceof CsrfException
                        ? "{\"erro\":\"a sessão de segurança expirou, tente de novo\",\"codigo\":\"csrf\"}"
                        : "{\"erro\":\"sem permissão para isso\",\"codigo\":\"proibido\"}");
                })
                .authenticationEntryPoint((req, res, ex) -> {
                    res.setStatus(401);
                    res.setContentType(JSON_UTF8);
                    res.getWriter().write("{\"erro\":\"não autenticado\"}");
                }));

        return http.build();
    }

    private static String chaveDeLembrar(ConfigService config) {
        String k = config.get(CHAVE_LEMBRAR, "");
        if (k.isBlank()) {
            byte[] b = new byte[32];
            SORTE.nextBytes(b);
            k = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
            config.set(CHAVE_LEMBRAR, k);
        }
        return k;
    }
}
