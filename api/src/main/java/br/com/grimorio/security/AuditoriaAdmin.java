package br.com.grimorio.security;

import br.com.grimorio.model.Usuario;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class AuditoriaAdmin implements WebMvcConfigurer, HandlerInterceptor {
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/admin/**");
    }

    @Override
    public void afterCompletion(HttpServletRequest req, HttpServletResponse res, Object handler, Exception ex) {
        if ("GET".equals(req.getMethod()) || "HEAD".equals(req.getMethod())) return;
        Long uid = req.getAttribute(ContaDoPedido.ATRIBUTO) instanceof Usuario u ? u.getId() : null;
        Object padrao = req.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        String rota = padrao == null ? req.getRequestURI() : padrao.toString();
        Object vars = req.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE);
        Auditoria.evento("admin", uid, req.getMethod() + " " + rota + " " + (vars == null ? "{}" : vars) + " status=" + res.getStatus());
    }
}
