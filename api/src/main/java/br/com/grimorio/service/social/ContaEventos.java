package br.com.grimorio.service.social;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.ContextClosedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class ContaEventos {
    private static final Logger log = LoggerFactory.getLogger(ContaEventos.class);
    private static final String NOME = "conta";
    private static final long BATIDA_SEG = 25;
    private static final long VIDA_MS = 30L * 60 * 1000;
    private static final int MAX_POR_CONTA = 8;
    private static final int MAX_PENDENTES = 100;

    private record Inscrito(SseEmitter em, ExecutorService envio, AtomicInteger pendentes) { }

    private final ObjectMapper om = JsonMapper.builder().build();
    private final Map<Long, List<Inscrito>> porConta = new ConcurrentHashMap<>();
    private final ScheduledExecutorService batida;

    public ContaEventos() {
        batida = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "conta-eventos");
            t.setDaemon(true);
            return t;
        });
        batida.scheduleAtFixedRate(this::bater, BATIDA_SEG, BATIDA_SEG, TimeUnit.SECONDS);
    }

    @EventListener(ContextClosedEvent.class)
    void fechaConexoes() {
        porConta.values().forEach(l -> l.forEach(i -> encerrar(l, i)));
    }

    @PreDestroy
    void parar() {
        batida.shutdownNow();
    }

    public SseEmitter inscrever(long uid) {
        List<Inscrito> l = porConta.computeIfAbsent(uid, k -> new CopyOnWriteArrayList<>());
        while (l.size() >= MAX_POR_CONTA) encerrar(l, l.getFirst());
        SseEmitter em = new SseEmitter(VIDA_MS);
        ExecutorService envio = Executors.newSingleThreadExecutor(Thread.ofVirtual().name("conta-envio-", 0).factory());
        Inscrito i = new Inscrito(em, envio, new AtomicInteger());
        Runnable sai = () -> {
            l.remove(i);
            envio.shutdown();
        };
        em.onCompletion(sai);
        em.onTimeout(sai);
        em.onError(_ -> sai.run());
        l.add(i);
        String dados = om.writeValueAsString(Map.of("tipo", "ola"));
        entregar(l, i, () -> i.em().send(SseEmitter.event().name(NOME).data(dados)));
        return em;
    }

    public boolean conectado(long uid) {
        List<Inscrito> l = porConta.get(uid);
        return l != null && !l.isEmpty();
    }

    public void avisar(long uid, Map<String, Object> evento) {
        List<Inscrito> l = porConta.get(uid);
        if (l == null || l.isEmpty()) return;
        String dados = om.writeValueAsString(evento);
        for (Inscrito i : l) entregar(l, i, () -> i.em().send(SseEmitter.event().name(NOME).data(dados)));
    }

    public void derruba(long uid) {
        List<Inscrito> l = porConta.get(uid);
        if (l != null) for (Inscrito i : l) encerrar(l, i);
    }

    private interface Envio { void run() throws IOException; }

    private void entregar(List<Inscrito> l, Inscrito i, Envio e) {
        if (i.pendentes().incrementAndGet() > MAX_PENDENTES) {
            encerrar(l, i);
            return;
        }
        try {
            i.envio().execute(() -> {
                try {
                    e.run();
                } catch (IOException | IllegalStateException x) {
                    log.debug("Conexao da conta caiu: {}", x.getMessage());
                    encerrar(l, i);
                } finally {
                    i.pendentes().decrementAndGet();
                }
            });
        } catch (RejectedExecutionException _) {
            l.remove(i);
        }
    }

    private void bater() {
        try {
            porConta.forEach((uid, l) -> {
                if (l.isEmpty()) porConta.remove(uid, l);
                for (Inscrito i : l) entregar(l, i, () -> i.em().send(SseEmitter.event().comment("b")));
            });
        } catch (RuntimeException e) {
            log.warn("Batida do canal da conta falhou: {}", e.toString());
        }
    }

    private static void encerrar(List<Inscrito> l, Inscrito i) {
        l.remove(i);
        try {
            i.envio().execute(() -> {
                try {
                    i.em().complete();
                } catch (Exception e) { // NOSONAR
                    log.trace("Conexao ja encerrada: {}", e.getMessage());
                }
            });
            i.envio().shutdown();
        } catch (RejectedExecutionException _) {
            /* ignorado */
        }
    }
}
