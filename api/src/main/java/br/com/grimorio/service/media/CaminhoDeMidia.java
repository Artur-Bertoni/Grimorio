package br.com.grimorio.service.media;

import org.springframework.web.util.UriUtils;

import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public record CaminhoDeMidia(long campanhaId, String rel) {
    private static final Pattern URI = Pattern.compile("^/midia/c(\\d{1,18})/(.+)$");

    public static Optional<CaminhoDeMidia> de(String uri) {
        if (uri == null) return Optional.empty();
        Matcher m = URI.matcher(uri);
        if (!m.matches()) return Optional.empty();
        String rel;
        try {
            rel = UriUtils.decode(m.group(2), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException _) {
            return Optional.empty();
        }
        if (!valido(rel)) return Optional.empty();
        return Optional.of(new CaminhoDeMidia(Long.parseLong(m.group(1)), rel));
    }

    static boolean valido(String rel) {
        if (!(rel.startsWith("pdf/") || rel.startsWith("audio/") || rel.startsWith("img/"))) return false;
        if (rel.contains("\\") || rel.indexOf('\0') >= 0) return false;
        for (String parte : rel.split("/", -1)) {
            if (parte.isEmpty() || parte.startsWith(".")) return false;
        }
        return true;
    }

    public String pasta() {
        return rel.substring(0, rel.indexOf('/'));
    }
}
