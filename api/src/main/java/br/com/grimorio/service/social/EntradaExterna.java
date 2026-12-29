package br.com.grimorio.service.social;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.stream.Collectors;

public abstract class EntradaExterna {
    public record Identidade(String id, String nome, String usuario, String email, String foto) { }

    private static final int FOTO_MAX = 512 * 1024;

    public static class Falhou extends Exception {
        public Falhou(String msg) { super(msg); }
    }

    private final ObjectMapper om = JsonMapper.builder().build();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public abstract String nome();

    public abstract String rotulo();

    public abstract boolean configurado();

    public abstract String enderecoDeAutorizar(String volta, String estado);

    public abstract Identidade identidade(String codigo, String volta) throws Falhou;

    protected abstract boolean fotoDeConfianca(URI u);

    public java.util.Optional<byte[]> baixaFoto(String url) {
        if (url == null || url.isBlank()) return java.util.Optional.empty();
        try {
            URI u = URI.create(url);
            if (!"https".equals(u.getScheme()) || !fotoDeConfianca(u)) return java.util.Optional.empty();
            HttpResponse<java.io.InputStream> r = http.send(HttpRequest.newBuilder(u).timeout(Duration.ofSeconds(10)).GET().build(),
                    HttpResponse.BodyHandlers.ofInputStream());
            try (java.io.InputStream in = r.body()) {
                if (r.statusCode() != 200) return java.util.Optional.empty();
                byte[] b = in.readNBytes(FOTO_MAX + 1);
                return b.length == 0 || b.length > FOTO_MAX ? java.util.Optional.empty() : java.util.Optional.of(b);
            }
        } catch (IOException | IllegalArgumentException _) {
            return java.util.Optional.empty();
        } catch (InterruptedException _) {
            Thread.currentThread().interrupt();
            return java.util.Optional.empty();
        }
    }

    public static String semBarraNoFim(String s) {
        int fim = s.length();
        while (fim > 0 && s.charAt(fim - 1) == '/') fim--;
        return s.substring(0, fim);
    }

    protected static String forma(Map<String, String> m) {
        return m.entrySet().stream()
                .map(e -> URLEncoder.encode(e.getKey(), StandardCharsets.UTF_8) + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
    }

    protected String pedeAcesso(String url, Map<String, String> form) throws Falhou {
        HttpResponse<String> t = manda(HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(forma(form))).build());
        if (t.statusCode() != 200) throw new Falhou("o " + rotulo() + " recusou o código (" + t.statusCode() + ")");
        String token = le(t.body()).path("access_token").asString("");
        if (token.isEmpty()) throw new Falhou("o " + rotulo() + " não mandou o acesso");
        return token;
    }

    protected JsonNode pedeConta(String url, String token) throws Falhou {
        HttpResponse<String> r = manda(HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Bearer " + token)
                .header("Accept", "application/json")
                .GET().build());
        if (r.statusCode() != 200) throw new Falhou("o " + rotulo() + " não mostrou a conta (" + r.statusCode() + ")");
        return le(r.body());
    }

    private JsonNode le(String corpo) throws Falhou {
        try {
            return om.readTree(corpo);
        } catch (RuntimeException _) {
            throw new Falhou("o " + rotulo() + " mandou uma resposta estranha");
        }
    }

    private HttpResponse<String> manda(HttpRequest r) throws Falhou {
        try {
            return http.send(r, HttpResponse.BodyHandlers.ofString());
        } catch (IOException e) {
            throw new Falhou("o " + rotulo() + " não respondeu: " + e.getMessage());
        } catch (InterruptedException _) {
            Thread.currentThread().interrupt();
            throw new Falhou("interrompido");
        }
    }
}
