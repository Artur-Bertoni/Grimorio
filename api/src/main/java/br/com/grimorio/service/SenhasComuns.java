package br.com.grimorio.service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

final class SenhasComuns {
    private static final String ARQUIVO = "/seguranca/senhas-comuns.txt";
    private static final Set<String> LISTA = carrega();

    private SenhasComuns() { }

    static boolean contem(String senha) {
        return senha != null && LISTA.contains(senha.toLowerCase(Locale.ROOT));
    }

    private static Set<String> carrega() {
        Set<String> s = new HashSet<>();
        try (InputStream in = SenhasComuns.class.getResourceAsStream(ARQUIVO)) {
            if (in == null) throw new IllegalStateException("lista de senhas comuns ausente: " + ARQUIVO);
            BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
            for (String l = r.readLine(); l != null; l = r.readLine()) {
                String t = l.strip();
                if (!t.isEmpty() && !t.startsWith("#")) s.add(t.toLowerCase(Locale.ROOT));
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return Set.copyOf(s);
    }
}
