package br.com.grimorio.service;

import org.springframework.core.io.ClassPathResource;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.Arrays;
import java.util.Locale;
import java.util.Map;

public enum Idioma {
    PT("pt", "pt-BR", "EEEE, d 'de' MMMM, HH'h'mm", "d 'de' MMMM"),
    EN("en", "en-US", "EEEE, MMMM d, h:mm a", "MMMM d"),
    ES("es", "es-419", "EEEE, d 'de' MMMM, HH:mm", "d 'de' MMMM");

    private final String sigla;
    private final Locale locale;
    private final DateTimeFormatter diaEHora;
    private final DateTimeFormatter dia;
    private final Map<String, String> textos;

    Idioma(String sigla, String tag, String diaEHora, String dia) {
        this.sigla = sigla;
        this.locale = Locale.forLanguageTag(tag);
        this.diaEHora = DateTimeFormatter.ofPattern(diaEHora, locale);
        this.dia = DateTimeFormatter.ofPattern(dia, locale);
        this.textos = "pt".equals(sigla) ? Map.of() : le(sigla);
    }

    private static Map<String, String> le(String sigla) {
        try (InputStream in = new ClassPathResource("textos/" + sigla + ".json").getInputStream()) {
            return JsonMapper.builder().build().readValue(in, new TypeReference<Map<String, String>>() { });
        } catch (IOException e) {
            throw new UncheckedIOException("textos em " + sigla + " não encontrados", e);
        }
    }

    public static Idioma de(String sigla) {
        return Arrays.stream(values()).filter(i -> i.sigla.equals(sigla)).findFirst().orElse(PT);
    }

    public static boolean existe(String sigla) {
        return Arrays.stream(values()).anyMatch(i -> i.sigla.equals(sigla));
    }

    public String sigla() { return sigla; }

    public String tag() { return locale.toLanguageTag(); }

    // ---------- textos ----------

    public String diz(String texto, Object... valores) {
        String s = textos.getOrDefault(texto, texto);
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            boolean lacuna = c == '{' && i + 2 < s.length() && s.charAt(i + 2) == '}' && Character.isDigit(s.charAt(i + 1));
            int n = lacuna ? s.charAt(i + 1) - '0' : -1;
            if (n >= 0 && n < valores.length) {
                b.append(valores[n]);
                i += 2; // NOSONAR
            } else {
                b.append(c);
            }
        }
        return b.toString();
    }

    public String caminho(String publico) {
        return "/" + sigla + publico;
    }

    // ---------- datas ----------

    public String dia(LocalDate d) { return dia.format(d); }

    public String diaEHora(Instant q, ZoneId fuso) {
        String s = diaEHora.format(q.atZone(fuso));
        if (this == PT) s = s.replace("h00", "h");
        return s + " (" + nomeDo(fuso) + ")";
    }

    private String nomeDo(ZoneId fuso) {
        if (MetricaService.FUSO.equals(fuso)) return diz("horário de Brasília");
        return fuso.getDisplayName(TextStyle.FULL, locale);
    }
}
