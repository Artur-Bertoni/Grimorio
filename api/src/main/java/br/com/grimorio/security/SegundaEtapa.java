package br.com.grimorio.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;

import java.io.Serializable;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Component
public class SegundaEtapa {
    static final String CHAVE = "grimorio.segundaEtapa";
    static final Duration PRAZO = Duration.ofMinutes(5);

    public record Pendente(Long uid, String como, String destino, Instant ate) implements Serializable { }

    public void guarda(HttpServletRequest req, Long uid, String como, String destino) {
        req.getSession(true).setAttribute(CHAVE, new Pendente(uid, como, destino, Instant.now().plus(PRAZO)));
        Auditoria.evento("duas-etapas-pedidas", uid, como);
    }

    public Optional<Pendente> pendente(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        if (s == null || !(s.getAttribute(CHAVE) instanceof Pendente p)) return Optional.empty();
        if (Instant.now().isAfter(p.ate())) {
            s.removeAttribute(CHAVE);
            return Optional.empty();
        }
        return Optional.of(p);
    }

    public void esquece(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        if (s != null) s.removeAttribute(CHAVE);
    }
}
