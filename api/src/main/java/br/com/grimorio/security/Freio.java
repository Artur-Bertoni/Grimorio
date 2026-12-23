package br.com.grimorio.security;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

@Component
public class Freio {
    private static final Duration VARREDURA = Duration.ofMinutes(15);

    private final Map<String, Deque<Instant>> marcas = new ConcurrentHashMap<>();
    private volatile Instant ultimaVarredura = Instant.now();

    public boolean travado(String chave, int limite, Duration janela) {
        Deque<Instant> fila = marcas.get(chave);
        if (fila == null) return false;
        limpa(fila, Instant.now().minus(janela));
        return fila.size() >= limite;
    }

    public void conta(String chave) {
        Instant agora = Instant.now();
        marcas.computeIfAbsent(chave, k -> new ConcurrentLinkedDeque<>()).addLast(agora);
        Instant ult = ultimaVarredura;
        if (agora.isAfter(ult.plus(VARREDURA))) {
            ultimaVarredura = agora;
            varre(agora);
        }
    }

    public boolean excedeu(String chave, int limite, Duration janela) {
        if (travado(chave, limite, janela)) return true;
        conta(chave);
        return false;
    }

    public long segundosAteLiberar(String chave, Duration janela) {
        Deque<Instant> fila = marcas.get(chave);
        Instant primeira = fila == null ? null : fila.peekFirst();
        if (primeira == null) return 0;
        return Math.max(1, Duration.between(Instant.now(), primeira.plus(janela)).toSeconds());
    }

    public org.springframework.http.ResponseEntity<Object> recusaSeExcedeu(String chave, int limite, Duration janela) {
        if (!excedeu(chave, limite, janela)) return null;
        Auditoria.evento("limite", Auditoria.usuarioDoPedido(), chave.substring(0, chave.indexOf(':') + 1));
        return org.springframework.http.ResponseEntity.status(429)
                .header("Retry-After", String.valueOf(segundosAteLiberar(chave, janela)))
                .body(Map.of("erro", "pedidos demais em pouco tempo; tente de novo mais tarde", "codigo", "muitas-tentativas"));
    }

    public void esquece(String chave) {
        marcas.remove(chave);
    }

    private void varre(Instant agora) {
        Instant corte = agora.minus(Duration.ofHours(1));
        marcas.forEach((k, fila) -> {
            limpa(fila, corte);
            if (fila.isEmpty()) marcas.remove(k, fila);
        });
    }

    private static void limpa(Deque<Instant> fila, Instant corte) {
        while (true) {
            Instant p = fila.peekFirst();
            if (p == null || !p.isBefore(corte)) return;
            fila.pollFirst();
        }
    }
}
