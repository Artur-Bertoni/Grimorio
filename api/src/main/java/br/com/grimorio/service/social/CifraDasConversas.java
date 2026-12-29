package br.com.grimorio.service.social;

import br.com.grimorio.repo.MensagemChatRepo;
import br.com.grimorio.repo.MensagemGrupoRepo;
import br.com.grimorio.service.CifraDeConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.function.BiFunction;
import java.util.function.Supplier;

@Component
public class CifraDasConversas {
    private static final Logger log = LoggerFactory.getLogger(CifraDasConversas.class);
    private static final String NOME = "conversa";

    private final MensagemChatRepo chat;
    private final MensagemGrupoRepo grupo;
    private final CifraDeConfig cifra;
    private final TransactionTemplate tx;

    public CifraDasConversas(MensagemChatRepo chat, MensagemGrupoRepo grupo, CifraDeConfig cifra, TransactionTemplate tx) {
        this.chat = chat;
        this.grupo = grupo;
        this.cifra = cifra;
        this.tx = tx;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void aoSubir() {
        if (!cifra.ativa()) return;
        Thread.ofVirtual().name("cifra-conversas").start(() -> {
            int n = cifraTudo(chat::semCifra, chat::gravaCifrado) + cifraTudo(grupo::semCifra, grupo::gravaCifrado);
            if (n > 0) log.info("{} mensagens antigas passaram a ficar cifradas", n);
        });
    }

    private int cifraTudo(Supplier<List<Object[]>> busca, BiFunction<Long, String, Integer> grava) {
        int total = 0;
        try {
            while (true) {
                Integer feitos = tx.execute(st -> {
                    List<Object[]> l = busca.get();
                    for (Object[] r : l) grava.apply(((Number) r[0]).longValue(), cifra.cifra(NOME, String.valueOf(r[1])));
                    return l.size();
                });
                if (feitos == null || feitos == 0) return total;
                total += feitos;
            }
        } catch (RuntimeException e) {
            log.warn("Não consegui cifrar as mensagens antigas agora", e);
            return total;
        }
    }
}
