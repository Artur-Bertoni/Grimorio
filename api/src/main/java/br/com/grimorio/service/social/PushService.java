package br.com.grimorio.service.social;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.PushInscricao;
import br.com.grimorio.repo.PushInscricaoRepo;
import br.com.grimorio.service.ConfigService;
import br.com.grimorio.service.CorteDeTexto;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPublicKeySpec;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.locks.ReentrantLock;

@Service
public class PushService {
    private static final Logger log = LoggerFactory.getLogger(PushService.class);
    private static final Set<String> SERVICOS = Set.of("fcm.googleapis.com", "updates.push.services.mozilla.com",
            "push.services.mozilla.com", "web.push.apple.com");
    private static final List<String> SUFIXOS = List.of(".push.apple.com", ".notify.windows.com", ".push.services.mozilla.com");
    private static final int MAX_POR_CONTA = 10;
    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder D64 = Base64.getUrlDecoder();
    private static final SecureRandom SORTE = new SecureRandom();

    private final PushInscricaoRepo repo;
    private final ConfigService config;
    private final AppProps props;
    private final ObjectMapper om = JsonMapper.builder().build();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NEVER).build();
    private final ExecutorService envio = Executors.newThreadPerTaskExecutor(Thread.ofVirtual().name("push-", 0).factory());
    private final ReentrantLock gerando = new ReentrantLock();
    private volatile KeyPair chaves;

    public PushService(PushInscricaoRepo repo, ConfigService config, AppProps props) {
        this.repo = repo;
        this.config = config;
        this.props = props;
    }

    @PreDestroy
    void parar() {
        envio.shutdown();
    }

    /* ---------- CHAVES ---------- */

    public String chavePublica() {
        return B64.encodeToString(ponto((ECPublicKey) chaves().getPublic()));
    }

    private KeyPair chaves() {
        KeyPair k = chaves;
        if (k != null) return k;
        gerando.lock();
        try {
            if (chaves == null) chaves = carregaOuGera();
            return chaves;
        } finally {
            gerando.unlock();
        }
    }

    private KeyPair carregaOuGera() {
        try {
            String priv = config.get(ConfigService.PUSH_PRIVADA, "");
            String pub = config.get(ConfigService.PUSH_PUBLICA, "");
            if (!priv.isBlank() && !pub.isBlank()) {
                PrivateKey p = KeyFactory.getInstance("EC").generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(priv)));
                return new KeyPair(chavePublicaDe(D64.decode(pub)), p);
            }
            KeyPair novo = geraPar();
            config.set(ConfigService.PUSH_PRIVADA, Base64.getEncoder().encodeToString(novo.getPrivate().getEncoded()));
            config.set(ConfigService.PUSH_PUBLICA, B64.encodeToString(ponto((ECPublicKey) novo.getPublic())));
            return novo;
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new IllegalStateException("não consegui preparar as chaves das notificações", e);
        }
    }

    private static KeyPair geraPar() throws GeneralSecurityException {
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(new ECGenParameterSpec("secp256r1"), SORTE);
        return g.generateKeyPair();
    }

    private static ECParameterSpec curva() throws GeneralSecurityException {
        AlgorithmParameters p = AlgorithmParameters.getInstance("EC");
        p.init(new ECGenParameterSpec("secp256r1"));
        return p.getParameterSpec(ECParameterSpec.class);
    }

    private static ECPublicKey chavePublicaDe(byte[] ponto) throws GeneralSecurityException {
        if (ponto.length != 65 || ponto[0] != 4) throw new GeneralSecurityException("chave pública inválida");
        BigInteger x = new BigInteger(1, java.util.Arrays.copyOfRange(ponto, 1, 33));
        BigInteger y = new BigInteger(1, java.util.Arrays.copyOfRange(ponto, 33, 65));
        return (ECPublicKey) KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(new ECPoint(x, y), curva()));
    }

    private static byte[] ponto(ECPublicKey k) {
        byte[] r = new byte[65];
        r[0] = 4;
        copia32(k.getW().getAffineX(), r, 1);
        copia32(k.getW().getAffineY(), r, 33);
        return r;
    }

    private static void copia32(BigInteger n, byte[] destino, int pos) {
        byte[] b = n.toByteArray();
        int ini = Math.max(0, b.length - 32);
        int len = b.length - ini;
        System.arraycopy(b, ini, destino, pos + 32 - len, len);
    }

    /* ---------- INSCRIÇÕES ---------- */

    public static boolean endpointAceito(String endpoint) {
        if (endpoint == null || endpoint.length() > 1000) return false;
        try {
            URI u = URI.create(endpoint);
            String h = u.getHost();
            if (!"https".equals(u.getScheme()) || h == null || u.getPort() != -1 || u.getUserInfo() != null) return false;
            String host = h.toLowerCase();
            return SERVICOS.contains(host) || SUFIXOS.stream().anyMatch(host::endsWith);
        } catch (IllegalArgumentException _) {
            return false;
        }
    }

    @Transactional
    public void inscrever(Long uid, String endpoint, String p256dh, String auth) {
        if (!endpointAceito(endpoint)) throw new IllegalArgumentException("este navegador não tem um serviço de notificação aceito");
        byte[] chave;
        byte[] segredo;
        try {
            chave = D64.decode(p256dh == null ? "" : p256dh.trim());
            segredo = D64.decode(auth == null ? "" : auth.trim());
            chavePublicaDe(chave);
        } catch (IllegalArgumentException | GeneralSecurityException _) {
            throw new IllegalArgumentException("a inscrição de notificação veio incompleta");
        }
        if (segredo.length < 16) throw new IllegalArgumentException("a inscrição de notificação veio incompleta");
        PushInscricao p = repo.findByEndpoint(endpoint).orElseGet(PushInscricao::new);
        if (p.getId() == null && repo.countByUsuarioId(uid) >= MAX_POR_CONTA) {
            repo.findByUsuarioId(uid).stream().min(java.util.Comparator.comparing(PushInscricao::getCriadoEm)).ifPresent(repo::delete);
        }
        p.setUsuarioId(uid);
        p.setEndpoint(endpoint);
        p.setP256dh(B64.encodeToString(chave));
        p.setAuth(B64.encodeToString(segredo));
        repo.save(p);
    }

    @Transactional
    public void desinscrever(Long uid, String endpoint) {
        repo.findByEndpoint(endpoint == null ? "" : endpoint).filter(p -> p.getUsuarioId().equals(uid)).ifPresent(repo::delete);
    }

    @Transactional(readOnly = true)
    public boolean inscrito(Long uid) {
        return repo.countByUsuarioId(uid) > 0;
    }

    /* ---------- ENVIO ---------- */

    public void enviar(Long uid, String titulo, String texto, String url, String marca) {
        List<PushInscricao> l = repo.findByUsuarioId(uid);
        if (l.isEmpty()) return;
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("titulo", CorteDeTexto.corta(titulo, 120));
        m.put("texto", CorteDeTexto.corta(texto == null ? "" : texto, 400));
        m.put("url", url == null || !url.startsWith("/") ? "/" : url);
        m.put("marca", marca == null ? "grimorio" : marca);
        byte[] corpo = om.writeValueAsString(m).getBytes(StandardCharsets.UTF_8);
        for (PushInscricao p : l) {
            try {
                envio.execute(() -> entregar(p, corpo));
            } catch (java.util.concurrent.RejectedExecutionException _) {
                return;
            }
        }
    }

    private void entregar(PushInscricao p, byte[] corpo) {
        try {
            byte[] cifrado = cifra(corpo, D64.decode(p.getP256dh()), D64.decode(p.getAuth()));
            URI u = URI.create(p.getEndpoint());
            HttpRequest req = HttpRequest.newBuilder(u).timeout(Duration.ofSeconds(15))
                    .header("TTL", "86400")
                    .header("Urgency", "normal")
                    .header("Content-Encoding", "aes128gcm")
                    .header("Content-Type", "application/octet-stream")
                    .header("Authorization", "vapid t=" + jwt(u.getScheme() + "://" + u.getHost()) + ", k=" + chavePublica())
                    .POST(HttpRequest.BodyPublishers.ofByteArray(cifrado)).build();
            HttpResponse<Void> r = http.send(req, HttpResponse.BodyHandlers.discarding());
            int s = r.statusCode();
            if (s == 404 || s == 410) apagar(p.getEndpoint());
            else if (s / 100 != 2) log.debug("Push recusado ({}) por {}", s, u.getHost());
        } catch (InterruptedException _) {
            Thread.currentThread().interrupt();
        } catch (Exception e) { // NOSONAR
            log.debug("Push nao saiu: {}", e.toString());
        }
    }

    private void apagar(String endpoint) {
        repo.findByEndpoint(endpoint).ifPresent(repo::delete);
    }

    private String jwt(String publico) throws GeneralSecurityException {
        String cab = B64.encodeToString("{\"typ\":\"JWT\",\"alg\":\"ES256\"}".getBytes(StandardCharsets.UTF_8));
        Map<String, Object> c = new LinkedHashMap<>();
        c.put("aud", publico);
        c.put("exp", Instant.now().plus(Duration.ofHours(12)).getEpochSecond());
        c.put("sub", assunto());
        String corpo = B64.encodeToString(om.writeValueAsString(c).getBytes(StandardCharsets.UTF_8));
        Signature s = Signature.getInstance("SHA256withECDSAinP1363Format");
        s.initSign(chaves().getPrivate());
        s.update((cab + "." + corpo).getBytes(StandardCharsets.US_ASCII));
        return cab + "." + corpo + "." + B64.encodeToString(s.sign());
    }

    private String assunto() {
        String url = props.urlPublicaResolvida();
        if (url != null && url.startsWith("https://")) return url;
        String email = props.getSuporteEmail();
        return email == null || email.isBlank() ? "mailto:suporte@example.com" : "mailto:" + email;
    }

    static byte[] cifra(byte[] texto, byte[] chaveDoNavegador, byte[] segredo) throws GeneralSecurityException {
        KeyPair efemero = geraPar();
        byte[] meuPonto = ponto((ECPublicKey) efemero.getPublic());
        KeyAgreement ka = KeyAgreement.getInstance("ECDH");
        ka.init(efemero.getPrivate());
        ka.doPhase(chavePublicaDe(chaveDoNavegador), true);
        byte[] compartilhado = ka.generateSecret();

        byte[] prkChave = hmac(segredo, compartilhado);
        byte[] info = junta("WebPush: info".getBytes(StandardCharsets.US_ASCII), new byte[] {0}, chaveDoNavegador, meuPonto, new byte[] {1});
        byte[] ikm = hmac(prkChave, info);

        byte[] sal = new byte[16];
        SORTE.nextBytes(sal);
        byte[] prk = hmac(sal, ikm);
        byte[] cek = java.util.Arrays.copyOf(hmac(prk, junta("Content-Encoding: aes128gcm".getBytes(StandardCharsets.US_ASCII), new byte[] {0, 1})), 16);
        byte[] nonce = java.util.Arrays.copyOf(hmac(prk, junta("Content-Encoding: nonce".getBytes(StandardCharsets.US_ASCII), new byte[] {0, 1})), 12);

        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(128, nonce));
        byte[] cifrado = c.doFinal(junta(texto, new byte[] {2}));

        ByteBuffer cab = ByteBuffer.allocate(16 + 4 + 1 + meuPonto.length);
        cab.put(sal).putInt(4096).put((byte) meuPonto.length).put(meuPonto);
        return junta(cab.array(), cifrado);
    }

    private static byte[] hmac(byte[] chave, byte[] dados) throws GeneralSecurityException {
        Mac m = Mac.getInstance("HmacSHA256");
        m.init(new SecretKeySpec(chave, "HmacSHA256"));
        return m.doFinal(dados);
    }

    private static byte[] junta(byte[]... partes) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        for (byte[] p : partes) o.writeBytes(p);
        return o.toByteArray();
    }
}
