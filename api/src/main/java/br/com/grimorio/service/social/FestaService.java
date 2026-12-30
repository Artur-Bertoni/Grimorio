package br.com.grimorio.service.social;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.ConfigService;
import br.com.grimorio.service.MetricaService;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
public class FestaService {
    private static final Logger log = LoggerFactory.getLogger(FestaService.class);
    private static final String ENVIADOS = "festa.emails";
    private static final int EMAILS_POR_DIA = 60;
    private static final int FALHAS_SEGUIDAS = 3;
    private static final int LOTE = 200;
    private static final int COMECA_AS = 10;
    private static final Duration ENTRE_EMAILS = Duration.ofMillis(700);

    private final UsuarioRepo usuarios;
    private final Notificador notificador;
    private final ConfigService config;
    private final AppProps props;
    private ScheduledExecutorService relogio;

    public FestaService(UsuarioRepo usuarios, Notificador notificador, ConfigService config, AppProps props) {
        this.usuarios = usuarios;
        this.notificador = notificador;
        this.config = config;
        this.props = props;
    }

    // ---------- o relogio ----------

    @EventListener(ApplicationReadyEvent.class)
    void ligaRelogio() {
        relogio = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "avisos-de-festa");
            t.setDaemon(true);
            return t;
        });
        boolean teste = !props.getHojeDeTeste().isBlank();
        relogio.scheduleWithFixedDelay(this::toca, teste ? 15 : 40, teste ? 4 : Duration.ofHours(6).toSeconds(), TimeUnit.SECONDS);
    }

    @PreDestroy
    void paraRelogio() {
        if (relogio != null) relogio.shutdownNow();
    }

    private void toca() {
        try {
            LocalDateTime agora = agora();
            if (agora.getHour() >= COMECA_AS) Festa.chegando(agora.toLocalDate()).ifPresent(d -> avisa(d, agora.toLocalDate()));
        } catch (InterruptedAviso _) {
            Thread.currentThread().interrupt();
        } catch (RuntimeException e) {
            log.warn("Avisos de festa falharam: {}", e.toString());
        }
    }

    private LocalDateTime agora() {
        String fixo = props.getHojeDeTeste();
        return fixo.isBlank() ? LocalDateTime.now(MetricaService.FUSO) : LocalDateTime.parse(fixo);
    }

    // ---------- os avisos ----------

    void avisa(Festa.Data data, LocalDate hoje) {
        int emails = enviadosHoje(hoje);
        int falhas = 0;
        while (emails < EMAILS_POR_DIA && falhas < FALHAS_SEGUIDAS) {
            List<Usuario> lote = usuarios.semAvisoDaFesta(data.chave(), PageRequest.of(0, LOTE));
            if (lote.isEmpty()) return;
            for (Usuario u : lote) {
                if (emails >= EMAILS_POR_DIA || falhas >= FALHAS_SEGUIDAS) break;
                usuarios.marcaFesta(u.getId(), data.chave());
                if (u.estaBloqueada()) continue;
                Boolean saiu = notificador.festa(u, data);
                if (saiu == null) continue;
                falhas = Boolean.TRUE.equals(saiu) ? 0 : falhas + 1;
                config.set(ENVIADOS, hoje + " " + ++emails);
                descansa();
            }
        }
    }

    private int enviadosHoje(LocalDate hoje) {
        String[] v = config.get(ENVIADOS, "").split(" ");
        return v.length == 2 && v[0].equals(hoje.toString()) ? Integer.parseInt(v[1]) : 0;
    }

    private static void descansa() {
        try {
            Thread.sleep(ENTRE_EMAILS);
        } catch (InterruptedException _) {
            throw new InterruptedAviso();
        }
    }

    private static final class InterruptedAviso extends RuntimeException {
        private static final long serialVersionUID = 1L;
    }
}
