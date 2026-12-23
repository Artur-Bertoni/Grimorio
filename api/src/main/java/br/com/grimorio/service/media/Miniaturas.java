package br.com.grimorio.service.media;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Iterator;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class Miniaturas {
    private static final Logger log = LoggerFactory.getLogger(Miniaturas.class);
    public static final int LADO = 512;
    public static final int LADO_MAPA = 4096;
    private static final String PASTA = ".mini";
    private static final String PASTA_MAPA = ".mapa";
    private static final long MB = 1024L * 1024L;
    private static final int ORCAMENTO_MB = (int) Math.max(96, Runtime.getRuntime().maxMemory() / MB / 2);
    private static final Semaphore MEMORIA = new Semaphore(ORCAMENTO_MB, true);
    private static final long ESPERA_S = 20;
    private static final int MAX_FALHAS = 5000;
    private static final Set<String> FALHAS = ConcurrentHashMap.newKeySet();

    private record Medida(int w, int h, String formato) {
        boolean webp() { return "webp".equalsIgnoreCase(formato); }
    }

    private Miniaturas() { /* ignorado */ }

    private static Path destino(Path raizCampanha, String relImg, String pasta, boolean comTransparencia) {
        Path img = raizCampanha.resolve("img");
        Path d = img.resolve(pasta).resolve(relImg + (comTransparencia ? ".png" : ".jpg")).normalize();
        if (!d.startsWith(img.resolve(pasta))) throw new IllegalArgumentException("imagem fora da campanha");
        return d;
    }

    public static Optional<Path> obter(Path raizCampanha, String relImg, long versao,
                                       ArmazenamentoMidia.ComOriginal original) throws IOException {
        return obter(raizCampanha, relImg, versao, original, LADO, PASTA);
    }

    public static Optional<Path> obterMapa(Path raizCampanha, String relImg, long versao,
                                           ArmazenamentoMidia.ComOriginal original) throws IOException {
        return obter(raizCampanha, relImg, versao, original, LADO_MAPA, PASTA_MAPA);
    }

    private static Optional<Path> obter(Path raizCampanha, String relImg, long versao,
                                        ArmazenamentoMidia.ComOriginal original, int lado, String pasta) throws IOException {
        Optional<Path> pronta = existente(raizCampanha, relImg, versao, pasta);
        if (pronta.isPresent()) return pronta;
        String falha = pasta + ":" + raizCampanha.resolve(relImg) + "@" + versao;
        if (FALHAS.contains(falha)) return Optional.empty();
        Path arq;
        try {
            arq = original.obter();
        } catch (IOException | RuntimeException e) {
            log.warn("Imagem reduzida: nao consegui ler {}: {}", relImg, e.getMessage());
            return Optional.empty();
        }
        int custo = 0;
        try {
            Medida m = medida(arq);
            if (m == null) return Optional.empty();
            boolean converte = PASTA_MAPA.equals(pasta) && m.webp();
            if (Math.max(m.w(), m.h()) <= lado && !converte) return Optional.empty();
            int passo = Math.max(1, Math.max(m.w(), m.h()) / lado);
            int precisa = custoMb(m, passo, lado);
            if (precisa > ORCAMENTO_MB) {
                log.warn("Imagem reduzida: {} ({}x{}) e grande demais para reduzir", relImg, m.w(), m.h());
                lembraFalha(falha);
                return Optional.empty();
            }
            if (!MEMORIA.tryAcquire(precisa, ESPERA_S, TimeUnit.SECONDS)) return Optional.empty();
            custo = precisa;
            pronta = existente(raizCampanha, relImg, versao, pasta);
            if (pronta.isPresent()) return pronta;
            return Optional.of(gera(arq, raizCampanha, relImg, pasta, lado, passo));
        } catch (InterruptedException _) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        } catch (IOException | RuntimeException | OutOfMemoryError e) {
            log.warn("Imagem reduzida: nao consegui reduzir {}: {}", relImg, e.toString());
            lembraFalha(falha);
            return Optional.empty();
        } finally {
            if (custo > 0) MEMORIA.release(custo);
        }
    }

    private static Optional<Path> existente(Path raizCampanha, String relImg, long versao, String pasta) throws IOException {
        for (boolean alfa : new boolean[] { false, true }) {
            Path d = destino(raizCampanha, relImg, pasta, alfa);
            if (Files.isRegularFile(d) && Files.getLastModifiedTime(d).toMillis() >= versao) return Optional.of(d);
        }
        return Optional.empty();
    }

    private static void lembraFalha(String falha) {
        if (FALHAS.size() >= MAX_FALHAS) FALHAS.clear();
        FALHAS.add(falha);
    }

    private static int custoMb(Medida m, int passo, int lado) {
        long lidos = (long) (m.w() / passo + 1) * (m.h() / passo + 1) * 4;
        long decodificar = m.webp() ? (long) m.w() * m.h() * 6 : lidos;
        long saida = (long) lado * lado * 4;
        return (int) Math.min(Integer.MAX_VALUE, (decodificar + lidos + saida) / MB + 8);
    }

    private static Path gera(Path arq, Path raizCampanha, String relImg, String pasta, int lado, int passo) throws IOException {
        BufferedImage src = lerReduzido(arq, passo);
        if (src == null) throw new IOException("formato que nao sei ler");
        boolean alfa = src.getColorModel().hasAlpha();
        Path d = destino(raizCampanha, relImg, pasta, alfa);
        Files.createDirectories(d.getParent());
        Path tmp = Files.createTempFile(d.getParent(), "mini", ".tmp");
        try {
            BufferedImage peq = reduz(src, alfa, lado);
            if (alfa) ImageIO.write(peq, "png", tmp.toFile());
            else gravaJpeg(peq, tmp);
            Files.move(tmp, d, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } finally {
            Files.deleteIfExists(tmp);
        }
        return d;
    }

    private static BufferedImage lerReduzido(Path original, int passo) throws IOException {
        try (ImageInputStream in = ImageIO.createImageInputStream(original.toFile())) {
            ImageReader r = leitor(in);
            if (r == null) return null;
            try {
                r.setInput(in, true, true);
                ImageReadParam p = r.getDefaultReadParam();
                if (passo > 1) p.setSourceSubsampling(passo, passo, 0, 0);
                return r.read(0, p);
            } finally {
                r.dispose();
            }
        }
    }

    private static ImageReader leitor(ImageInputStream in) {
        if (in == null) return null;
        Iterator<ImageReader> it = ImageIO.getImageReaders(in);
        return it.hasNext() ? it.next() : null;
    }

    private static Medida medida(Path original) throws IOException {
        try (ImageInputStream in = ImageIO.createImageInputStream(original.toFile())) {
            ImageReader r = leitor(in);
            if (r == null) return null;
            try {
                r.setInput(in, true, true);
                return new Medida(r.getWidth(0), r.getHeight(0), r.getFormatName());
            } finally {
                r.dispose();
            }
        }
    }

    public static boolean ehWebp(Path original) {
        try {
            Medida m = medida(original);
            return m != null && m.webp();
        } catch (IOException | RuntimeException _) {
            return false;
        }
    }

    public static Optional<int[]> dimensoes(Path original) {
        try {
            Medida m = medida(original);
            return m == null ? Optional.empty() : Optional.of(new int[] { m.w(), m.h() });
        } catch (IOException | RuntimeException e) {
            log.warn("Nao consegui ler o tamanho de {}: {}", original.getFileName(), e.getMessage());
            return Optional.empty();
        }
    }

    public static void apagar(Path raizCampanha, String relImg) {
        for (String pasta : new String[] { PASTA, PASTA_MAPA }) {
            for (boolean alfa : new boolean[] { false, true }) {
                try {
                    Files.deleteIfExists(destino(raizCampanha, relImg, pasta, alfa));
                } catch (IOException | IllegalArgumentException e) {
                    log.debug("Imagem reduzida nao removida de {}: {}", relImg, e.getMessage());
                }
            }
        }
    }

    private static BufferedImage reduz(BufferedImage src, boolean alfa, int lado) {
        double k = Math.min(1.0, (double) lado / Math.max(src.getWidth(), src.getHeight()));
        int w = Math.max(1, (int) Math.round(src.getWidth() * k));
        int h = Math.max(1, (int) Math.round(src.getHeight() * k));
        BufferedImage out = new BufferedImage(w, h, alfa ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.drawImage(src, 0, 0, w, h, null);
        } finally {
            g.dispose();
        }
        return out;
    }

    private static void gravaJpeg(BufferedImage img, Path destino) throws IOException {
        ImageWriter w = ImageIO.getImageWritersByFormatName("jpg").next();
        ImageWriteParam p = w.getDefaultWriteParam();
        p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        p.setCompressionQuality(0.82f);
        try (ImageOutputStream out = ImageIO.createImageOutputStream(destino.toFile())) {
            w.setOutput(out);
            w.write(null, new IIOImage(img, null, null), p);
        } finally {
            w.dispose();
        }
    }
}
