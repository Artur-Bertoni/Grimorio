package br.com.grimorio.config;

import br.com.grimorio.model.MapaElemento;
import br.com.grimorio.model.Midia;
import br.com.grimorio.model.Papel;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Arrays;
import java.util.stream.Collectors;

@Configuration
public class AjusteEsquema {
    private static final Logger log = LoggerFactory.getLogger(AjusteEsquema.class);
    private static final String COLUNA_PAPEL = "papel";
    private static final java.util.regex.Pattern IDENTIFICADOR = java.util.regex.Pattern.compile("[a-z_][a-z0-9_]*");

    @Bean
    @Order(0)
    ApplicationRunner realinhaChecks(JdbcTemplate jdbc) {
        return args -> {
            boolean h2 = ehH2(jdbc);
            realinhar(jdbc, h2, "midia", "tipo", Midia.Tipo.values());
            realinhar(jdbc, h2, "membro", COLUNA_PAPEL, Papel.values());
            realinhar(jdbc, h2, "convite", COLUNA_PAPEL, Papel.values());
            realinhar(jdbc, h2, "usuario", COLUNA_PAPEL, Papel.values());
            realinhar(jdbc, h2, "mapa_elemento", "tipo", MapaElemento.Tipo.values());
        };
    }

    private static boolean ehH2(JdbcTemplate jdbc) {
        try {
            String nome = jdbc.execute((java.sql.Connection c) -> c.getMetaData().getDatabaseProductName());
            return nome != null && nome.toUpperCase(java.util.Locale.ROOT).contains("H2");
        } catch (Exception e) {
            log.warn("Nao consegui saber qual e o banco: {}", e.getMessage());
            return false;
        }
    }

    private int realinhar(JdbcTemplate jdbc, boolean h2, String tabela, String coluna, Enum<?>[] valores) {
        if (!IDENTIFICADOR.matcher(tabela).matches() || !IDENTIFICADOR.matcher(coluna).matches())
            throw new IllegalArgumentException("identificador inválido: " + tabela + "." + coluna);
        String nome = tabela + "_" + coluna + "_check";
        String lista = Arrays.stream(valores)
                .map(v -> "'" + v.name() + "'")
                .collect(Collectors.joining(", "));
        try {
            jdbc.execute("alter table " + tabela + " drop constraint if exists " + nome); // NOSONAR
        } catch (Exception e) {
            log.warn("Nao consegui remover {}: {}", nome, e.getMessage());
            return 0;
        }
        if (h2) return 0;
        try {
            jdbc.execute("alter table " + tabela + " add constraint " + nome // NOSONAR
                    + " check (" + coluna + " in (" + lista + "))");
            return 1;
        } catch (Exception e) {
            log.warn("Check {} ficou sem restricao: {}", nome, e.getMessage());
            return 0;
        }
    }
}
