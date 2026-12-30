package br.com.grimorio.web;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.grimorio.model.Midia;
import br.com.grimorio.repo.MidiaRepo;
import br.com.grimorio.service.media.ArmazenamentoMidia;
import br.com.grimorio.service.media.CaminhoDeMidia;
import br.com.grimorio.service.media.TipoDeArquivo;
import br.com.grimorio.service.media.Miniaturas;
import br.com.grimorio.service.social.DescobrirService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@RestController
public class MidiaArquivoController {
    private static final Logger log = LoggerFactory.getLogger(MidiaArquivoController.class);
    private static final Pattern FAIXA = Pattern.compile("^bytes=(\\d{0,18})-(\\d{0,18})$");
    private static final Duration PRAZO_IMAGEM = Duration.ofMinutes(5);
    private static final Duration PRAZO_ARQUIVO = Duration.ofDays(1);
    private static final String CSP_MIDIA = "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox";

    private final ArmazenamentoMidia volume;
    private final MidiaRepo midias;
    private final DescobrirService descobrir;
    private final Atual atual;

    public MidiaArquivoController(ArmazenamentoMidia volume, MidiaRepo midias, DescobrirService descobrir, Atual atual) {
        this.atual = atual;
        this.volume = volume;
        this.midias = midias;
        this.descobrir = descobrir;
    }

    @GetMapping("/api/publico/descobrir/{cid}/capa")
    public void capaSemConta(@PathVariable long cid, HttpServletRequest req, HttpServletResponse res) throws IOException {
        enviaCapa(cid, descobrir.capaPublica(DescobrirService.NINGUEM, cid, null).getCapa(), req, res);
    }

    @GetMapping("/api/descobrir/{cid}/capa")
    public void capaPublica(@PathVariable long cid, @RequestParam(required = false) String k, HttpServletRequest req,
                            HttpServletResponse res) throws IOException {
        enviaCapa(cid, descobrir.capaPublica(atual.id(), cid, k).getCapa(), req, res);
    }

    private void enviaCapa(long cid, String rel, HttpServletRequest req, HttpServletResponse res) throws IOException {
        res.setHeader("Content-Security-Policy", CSP_MIDIA);
        Midia m = midias.findFirstByCampanhaIdAndArquivo(cid, rel).orElse(null);
        if (m == null) {
            naoAchei(res);
            return;
        }
        if (reduzida(req, res, cid, rel, m, PRAZO_IMAGEM, true)) return;
        ArmazenamentoMidia.Conteudo c = volume.conteudo(cid, rel, m.getHash());
        String tipo = TipoDeArquivo.paraServir(rel);
        if (c == null || tipo == null || tipo.contains("svg")) {
            naoAchei(res);
            return;
        }
        enviar(req, res, c, tipo, m.getHash() == null ? null : "\"" + m.getHash() + "\"", m.getEnviadoEm().toEpochMilli(), PRAZO_IMAGEM);
    }

    @GetMapping("/midia/c{cid}/**")
    public void servir(@PathVariable long cid, HttpServletRequest req, HttpServletResponse res) throws IOException {
        res.setHeader("Content-Security-Policy", CSP_MIDIA);
        CaminhoDeMidia caminho = CaminhoDeMidia.de(req.getRequestURI()).filter(c -> c.campanhaId() == cid).orElse(null);
        if (caminho == null) {
            naoAchei(res);
            return;
        }
        String rel = caminho.rel();
        Midia m = midias.findFirstByCampanhaIdAndArquivo(cid, rel).orElse(null);
        boolean imagem = rel.startsWith("img/");
        Duration prazo = imagem ? PRAZO_IMAGEM : PRAZO_ARQUIVO;

        if (imagem && m != null && servirReduzida(req, res, cid, rel, m, prazo)) return;

        ArmazenamentoMidia.Conteudo c = volume.conteudo(cid, rel, m == null ? null : m.getHash());
        if (c == null) {
            naoAchei(res);
            return;
        }
        long modificado = m != null ? m.getEnviadoEm().toEpochMilli() : c.modificado();
        String etag = m != null && m.getHash() != null ? "\"" + m.getHash() + "\"" : null;
        String tipo = TipoDeArquivo.paraServir(rel);
        if (tipo == null) res.setHeader("Content-Disposition", "attachment");
        enviar(req, res, c, tipo == null ? MediaType.APPLICATION_OCTET_STREAM_VALUE : tipo, etag, modificado, prazo);
    }

    private boolean servirReduzida(HttpServletRequest req, HttpServletResponse res, long cid, String rel, Midia m,
                                   Duration prazo) throws IOException {
        return reduzida(req, res, cid, rel, m, prazo, req.getParameter("mini") != null);
    }

    private boolean reduzida(HttpServletRequest req, HttpServletResponse res, long cid, String rel, Midia m,
                             Duration prazo, boolean mini) throws IOException {
        if (!mini && req.getParameter("mapa") == null) return false;
        String relImg = rel.substring(4);
        long versao = m.getEnviadoEm().toEpochMilli();
        Optional<Path> reduzida = mini
                ? Miniaturas.obter(volume.raiz(cid), relImg, versao, () -> volume.local(m))
                : Miniaturas.obterMapa(volume.raiz(cid), relImg, versao, () -> volume.local(m));
        if (reduzida.isEmpty()) return false;
        Path p = reduzida.get();
        ArmazenamentoMidia.Conteudo c = new ArmazenamentoMidia.Conteudo(Files.size(p),
                Files.getLastModifiedTime(p).toMillis(), (i, f) -> recorte(p, i, f));
        String tipo = p.getFileName().toString().endsWith(".png") ? "image/png" : "image/jpeg";
        enviar(req, res, c, tipo, null, c.modificado(), prazo);
        return true;
    }

    private static InputStream recorte(Path p, long inicio, long fim) throws IOException {
        InputStream in = Files.newInputStream(p);
        in.skipNBytes(inicio);
        return new java.io.BufferedInputStream(in) {
            private long resta = fim - inicio + 1;
            @Override
            public synchronized int read(byte[] b, int off, int len) throws IOException {
                if (resta <= 0) return -1;
                int n = super.read(b, off, (int) Math.min(len, resta));
                if (n > 0) resta -= n;
                return n;
            }
            @Override
            public synchronized int read() throws IOException {
                if (resta <= 0) return -1;
                int x = super.read();
                if (x >= 0) resta--;
                return x;
            }
        };
    }

    private static void enviar(HttpServletRequest req, HttpServletResponse res, ArmazenamentoMidia.Conteudo c,
                               String tipo, String etag, long modificado, Duration prazo) {
        res.setHeader("Accept-Ranges", "bytes");
        res.setHeader("Cache-Control", "private, max-age=" + prazo.toSeconds());
        if (etag != null) res.setHeader("ETag", etag);
        if (modificado > 0) res.setDateHeader("Last-Modified", modificado);
        if (naoMudou(req, etag, modificado)) {
            res.setStatus(HttpServletResponse.SC_NOT_MODIFIED);
            return;
        }

        long tam = c.tamanho();
        Trecho t = trecho(req, tam, etag, modificado);
        if (t == null) {
            res.setStatus(HttpServletResponse.SC_REQUESTED_RANGE_NOT_SATISFIABLE);
            res.setHeader("Content-Range", "bytes */" + tam);
            return;
        }
        res.setContentType(tipo);
        if (t.parcial()) {
            res.setStatus(HttpServletResponse.SC_PARTIAL_CONTENT);
            res.setHeader("Content-Range", "bytes " + t.ini() + "-" + t.fim() + "/" + tam);
        }
        res.setContentLengthLong(tam == 0 ? 0 : t.fim() - t.ini() + 1);
        if ("HEAD".equals(req.getMethod()) || tam == 0) return;
        copiar(c, t, res);
    }

    private record Trecho(long ini, long fim, boolean parcial) { }

    private static Trecho trecho(HttpServletRequest req, long tam, String etag, long modificado) {
        Trecho todo = new Trecho(0, tam - 1, false);
        String faixa = req.getHeader("Range");
        if (faixa == null || tam <= 0 || !faixaValeAinda(req, etag, modificado)) return todo;
        Matcher f = FAIXA.matcher(faixa.trim());
        if (!f.matches() || (f.group(1).isEmpty() && f.group(2).isEmpty())) return todo;
        long ini;
        long fim = tam - 1;
        if (f.group(1).isEmpty()) {
            ini = Math.max(0, tam - Long.parseLong(f.group(2)));
        } else {
            ini = Long.parseLong(f.group(1));
            if (!f.group(2).isEmpty()) fim = Math.min(Long.parseLong(f.group(2)), tam - 1);
        }
        return ini >= tam || ini > fim ? null : new Trecho(ini, fim, true);
    }

    private static void copiar(ArmazenamentoMidia.Conteudo c, Trecho t, HttpServletResponse res) {
        try (InputStream in = c.abertura().abrir(t.ini(), t.fim()); OutputStream out = res.getOutputStream()) {
            in.transferTo(out);
        } catch (IOException e) {
            if (clienteSaiu(e)) log.debug("Envio de midia interrompido: {}", e.getMessage());
            else log.warn("Envio de midia falhou no meio: {}", e.toString());
        }
    }

    private static boolean naoMudou(HttpServletRequest req, String etag, long modificado) {
        String inm = req.getHeader("If-None-Match");
        if (inm != null) return etag != null && (inm.trim().equals("*") || inm.contains(etag));
        if (modificado <= 0) return false;
        try {
            long ims = req.getDateHeader("If-Modified-Since");
            return ims >= 0 && modificado / 1000 <= ims / 1000;
        } catch (IllegalArgumentException _) {
            return false;
        }
    }

    private static boolean faixaValeAinda(HttpServletRequest req, String etag, long modificado) {
        String ir = req.getHeader("If-Range");
        if (ir == null) return true;
        if (ir.startsWith("\"") || ir.startsWith("W/")) return ir.equals(etag);
        try {
            long d = req.getDateHeader("If-Range");
            return modificado > 0 && modificado / 1000 <= d / 1000;
        } catch (IllegalArgumentException _) {
            return false;
        }
    }

    private static boolean clienteSaiu(IOException e) {
        for (Throwable x = e; x != null; x = x.getCause()) {
            String n = x.getClass().getSimpleName();
            String msg = String.valueOf(x.getMessage()).toLowerCase();
            if (n.contains("ClientAbort") || msg.contains("broken pipe") || msg.contains("connection reset")
                    || msg.contains("connection abort")) return true;
        }
        return false;
    }

    private static void naoAchei(HttpServletResponse res) throws IOException {
        res.setStatus(HttpServletResponse.SC_NOT_FOUND);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"erro\":\"não encontrado\"}");
    }
}
