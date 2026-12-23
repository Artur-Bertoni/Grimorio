package br.com.grimorio.service.media;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class TipoDeArquivo {
    public static final Set<String> IMAGENS = Set.of("webp", "png", "jpg", "jpeg", "gif", "avif", "svg");
    public static final Set<String> AUDIOS = Set.of("mp3", "m4a", "ogg", "wav");
    public static final long MAX_IMAGEM = 80L * 1024 * 1024;
    public static final int CABECA = 4096;

    private static final String ERRO_IMAGEM = "envie uma imagem WEBP, PNG, JPG, GIF, AVIF ou SVG";
    private static final String ERRO_AUDIO = "envie uma faixa MP3, M4A, OGG ou WAV";

    private static final Map<String, String> TIPOS = Map.ofEntries(
            Map.entry("webp", "image/webp"), Map.entry("png", "image/png"), Map.entry("jpg", "image/jpeg"),
            Map.entry("jpeg", "image/jpeg"), Map.entry("gif", "image/gif"), Map.entry("avif", "image/avif"),
            Map.entry("svg", "image/svg+xml"), Map.entry("mp3", "audio/mpeg"), Map.entry("m4a", "audio/mp4"),
            Map.entry("ogg", "audio/ogg"), Map.entry("wav", "audio/wav"), Map.entry("pdf", "application/pdf"));

    private TipoDeArquivo() { }

    public static String extensao(String nome) {
        if (nome == null) return "";
        int i = nome.lastIndexOf('.');
        return i > 0 && i < nome.length() - 1 ? nome.substring(i + 1).toLowerCase(Locale.ROOT) : "";
    }

    public static String paraServir(String rel) {
        String ext = extensao(rel);
        String tipo = TIPOS.get(ext);
        if (tipo == null) return null;
        if (rel.startsWith("img/") && IMAGENS.contains(ext)) return tipo;
        if (rel.startsWith("audio/") && AUDIOS.contains(ext)) return tipo;
        if (rel.startsWith("pdf/") && "pdf".equals(ext)) return tipo;
        return null;
    }

    public static void confereImagem(String nome, byte[] bytes) {
        String ext = extensao(nome);
        if (!IMAGENS.contains(ext) || bytes == null || bytes.length == 0) throw new IllegalArgumentException(ERRO_IMAGEM);
        if (bytes.length > MAX_IMAGEM) throw new IllegalArgumentException("a imagem passa de 80 MB");
        if (!imagemDeVerdade(ext, bytes)) throw new IllegalArgumentException(ERRO_IMAGEM);
    }

    public static void confereAudio(String nome, InputStream in) throws IOException {
        String ext = extensao(nome);
        if (!AUDIOS.contains(ext)) throw new IllegalArgumentException(ERRO_AUDIO);
        byte[] b = in.readNBytes(CABECA);
        if (!audioDeVerdade(ext, b)) throw new IllegalArgumentException(ERRO_AUDIO);
    }

    public static void conferePdf(InputStream in) throws IOException {
        byte[] b = in.readNBytes(1024);
        if (indice(b, "%PDF-".getBytes(StandardCharsets.US_ASCII), b.length) < 0)
            throw new IllegalArgumentException("envie um arquivo PDF");
    }

    static boolean imagemDeVerdade(String ext, byte[] b) {
        return switch (ext) {
            case "png" -> comeca(b, 0, 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A);
            case "jpg", "jpeg" -> comeca(b, 0, 0xFF, 0xD8, 0xFF);
            case "gif" -> comeca(b, 0, 'G', 'I', 'F', '8');
            case "webp" -> comeca(b, 0, 'R', 'I', 'F', 'F') && comeca(b, 8, 'W', 'E', 'B', 'P');
            case "avif" -> comeca(b, 4, 'f', 't', 'y', 'p') && (comeca(b, 8, 'a', 'v', 'i', 'f') || comeca(b, 8, 'a', 'v', 'i', 's'));
            case "svg" -> svg(b);
            default -> false;
        };
    }

    static boolean audioDeVerdade(String ext, byte[] b) {
        return switch (ext) {
            case "mp3" -> comeca(b, 0, 'I', 'D', '3') || sincroniaMp3(b);
            case "m4a" -> comeca(b, 4, 'f', 't', 'y', 'p');
            case "ogg" -> comeca(b, 0, 'O', 'g', 'g', 'S');
            case "wav" -> comeca(b, 0, 'R', 'I', 'F', 'F') && comeca(b, 8, 'W', 'A', 'V', 'E');
            default -> false;
        };
    }

    private static boolean sincroniaMp3(byte[] b) {
        for (int i = 0; i + 1 < b.length; i++) {
            if ((b[i] & 0xFF) == 0xFF && (b[i + 1] & 0xE0) == 0xE0) return true;
        }
        return false;
    }

    private static boolean svg(byte[] b) {
        String t = new String(b, 0, Math.min(b.length, CABECA), StandardCharsets.UTF_8).stripLeading();
        if (t.startsWith("\uFEFF")) t = t.substring(1).stripLeading();
        return t.startsWith("<") && t.toLowerCase(Locale.ROOT).contains("<svg");
    }

    private static boolean comeca(byte[] b, int de, int... esperado) {
        if (b.length < de + esperado.length) return false;
        for (int i = 0; i < esperado.length; i++) {
            if ((b[de + i] & 0xFF) != esperado[i]) return false;
        }
        return true;
    }

    private static int indice(byte[] b, byte[] agulha, int ate) {
        for (int i = 0; i + agulha.length <= ate; i++) {
            boolean igual = true;
            for (int j = 0; j < agulha.length && igual; j++) igual = b[i + j] == agulha[j];
            if (igual) return i;
        }
        return -1;
    }
}
