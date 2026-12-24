package br.com.grimorio.service;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.UsuarioRepo;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Map;

@Service
public class DuasEtapasService {
    private static final String BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private static final String HMAC = "HmacSHA1";
    private static final int PERIODO = 30;
    private static final int JANELA = 1;
    private static final String EMISSOR = "Grimório";

    private final UsuarioRepo usuarios;
    private final CifraDeConfig cifra;
    private final AppProps props;
    private final SecureRandom sorte = new SecureRandom();
    private final Clock relogio = Clock.systemUTC();

    public DuasEtapasService(UsuarioRepo usuarios, CifraDeConfig cifra, AppProps props) {
        this.props = props;
        this.usuarios = usuarios;
        this.cifra = cifra;
    }

    private static String nomeDoSegredo(Long usuarioId) {
        return "totp:" + usuarioId;
    }

    @Transactional
    public int cifraOsSegredos() {
        if (!cifra.ativa()) return 0;
        int n = 0;
        for (Usuario u : usuarios.findByTotpSegredoIsNotNull()) {
            String s = u.getTotpSegredo();
            if (s.isBlank() || CifraDeConfig.cifrado(s)) continue;
            u.setTotpSegredo(cifra.cifra(nomeDoSegredo(u.getId()), s));
            usuarios.save(u);
            n++;
        }
        return n;
    }

    private String imagem() {
        String b = props.urlPublicaResolvida();
        if (b == null || !b.startsWith("https://")) return "";
        return "&image=" + UriUtils.encodeQueryParam(br.com.grimorio.service.social.EntradaExterna.semBarraNoFim(b) + "/images/icon-512-maskable.png", StandardCharsets.UTF_8);
    }

    public record Preparo(String segredo, String uri, String qr) { }

    public Preparo preparar(String login) {
        byte[] b = new byte[20];
        sorte.nextBytes(b);
        String segredo = base32(b);
        String rotulo = UriUtils.encodePathSegment(EMISSOR + ":" + login, StandardCharsets.UTF_8);
        String uri = "otpauth://totp/" + rotulo + "?secret=" + segredo + "&issuer="
                + UriUtils.encodeQueryParam(EMISSOR, StandardCharsets.UTF_8) + "&digits=6&period=" + PERIODO + imagem();
        return new Preparo(segredo, uri, qrSvg(uri));
    }

    @Transactional
    public boolean ativar(Long usuarioId, String segredo, String codigo) {
        Usuario u = usuarios.findById(usuarioId).orElseThrow(() -> new IllegalArgumentException("conta não encontrada"));
        long passo = passoValido(segredo, codigo, -1);
        if (passo < 0) return false;
        u.setTotpSegredo(cifra.cifra(nomeDoSegredo(usuarioId), segredo));
        u.setTotpPasso(passo);
        usuarios.save(u);
        return true;
    }

    @Transactional
    public boolean confere(Long usuarioId, String codigo) {
        Usuario u = usuarios.findById(usuarioId).orElse(null);
        if (u == null || !u.temDuasEtapas()) return false;
        long passo = passoValido(cifra.decifra(nomeDoSegredo(usuarioId), u.getTotpSegredo()), codigo, u.getTotpPasso() == null ? -1 : u.getTotpPasso());
        return passo >= 0 && usuarios.avancaPasso(usuarioId, passo) == 1;
    }

    @Transactional
    public void desligar(Long usuarioId) {
        Usuario u = usuarios.findById(usuarioId).orElseThrow(() -> new IllegalArgumentException("conta não encontrada"));
        u.setTotpSegredo(null);
        u.setTotpPasso(null);
        usuarios.save(u);
    }

    long passoValido(String segredo, String codigo, long ultimo) {
        String c = codigo == null ? "" : codigo.replaceAll("\\s", "");
        if (segredo == null || segredo.isBlank() || !c.matches("\\d{6}")) return -1;
        byte[] chave = base32Volta(segredo);
        long agora = relogio.millis() / 1000 / PERIODO;
        long achou = -1;
        for (long p = agora - JANELA; p <= agora + JANELA; p++) {
            boolean igual = MessageDigest.isEqual(gerar(chave, p).getBytes(StandardCharsets.US_ASCII),
                    c.getBytes(StandardCharsets.US_ASCII));
            if (igual && p > ultimo && achou < 0) achou = p;
        }
        return achou;
    }

    static String gerar(byte[] chave, long passo) {
        try {
            Mac mac = Mac.getInstance(HMAC); // NOSONAR
            mac.init(new SecretKeySpec(chave, HMAC));
            byte[] h = mac.doFinal(ByteBuffer.allocate(8).putLong(passo).array());
            int o = h[h.length - 1] & 0x0F;
            int bin = ((h[o] & 0x7F) << 24) | ((h[o + 1] & 0xFF) << 16) | ((h[o + 2] & 0xFF) << 8) | (h[o + 3] & 0xFF);
            return String.format("%06d", bin % 1_000_000);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(HMAC + " indisponível", e);
        }
    }

    static String base32(byte[] b) {
        StringBuilder sb = new StringBuilder();
        int buffer = 0;
        int bits = 0;
        for (byte x : b) {
            buffer = (buffer << 8) | (x & 0xFF);
            bits += 8;
            while (bits >= 5) {
                sb.append(BASE32.charAt((buffer >> (bits - 5)) & 31));
                bits -= 5;
            }
        }
        if (bits > 0) sb.append(BASE32.charAt((buffer << (5 - bits)) & 31));
        return sb.toString();
    }

    static byte[] base32Volta(String s) {
        String t = s.replace("=", "").toUpperCase();
        ByteBuffer out = ByteBuffer.allocate(t.length() * 5 / 8);
        int buffer = 0;
        int bits = 0;
        for (char ch : t.toCharArray()) {
            int v = BASE32.indexOf(ch);
            if (v < 0) throw new IllegalArgumentException("segredo inválido");
            buffer = (buffer << 5) | v;
            bits += 5;
            if (bits >= 8) {
                out.put((byte) ((buffer >> (bits - 8)) & 0xFF));
                bits -= 8;
            }
        }
        return out.array();
    }

    public static String qrSvg(String texto) {
        try {
            BitMatrix m = new QRCodeWriter().encode(texto, BarcodeFormat.QR_CODE, 0, 0,
                    Map.of(EncodeHintType.MARGIN, 2, EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M));
            int w = m.getWidth();
            int h = m.getHeight();
            StringBuilder p = new StringBuilder();
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    if (m.get(x, y)) p.append('M').append(x).append(' ').append(y).append("h1v1h-1z");
                }
            }
            return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 " + w + " " + h
                    + "\" shape-rendering=\"crispEdges\"><rect width=\"100%\" height=\"100%\" fill=\"white\"/><path fill=\"black\" d=\""
                    + p + "\"/></svg>";
        } catch (WriterException e) {
            throw new IllegalStateException("não consegui montar o QR", e);
        }
    }
}
