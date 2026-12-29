package br.com.grimorio.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;

@Component
public class CifraDeConfig {
    private static final Logger log = LoggerFactory.getLogger(CifraDeConfig.class);
    static final String PREFIXO = "cifra:v1:";
    private static final String ALGORITMO = "AES/GCM/NoPadding";
    private static final int IV = 12;
    private static final int TAG = 128;

    private static CifraDeConfig vigente;
    private final SecretKeySpec chave;
    private final SecureRandom sorte = new SecureRandom();

    public CifraDeConfig(Environment env) {
        String b64 = env.getProperty("CHAVE_CONFIG", "").trim();
        if (b64.isEmpty()) {
            if (noRailway(env))
                throw new IllegalStateException("CHAVE_CONFIG ausente no Railway: os segredos de integração ficariam sem cifra");
            log.info("CHAVE_CONFIG ausente: os segredos de integração ficam sem cifra nesta máquina.");
            chave = null;
            registra(this);
            return;
        }
        byte[] k;
        try {
            k = Base64.getDecoder().decode(b64);
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException("CHAVE_CONFIG não é base64");
        }
        if (k.length != 32) throw new IllegalStateException("CHAVE_CONFIG precisa de 32 bytes em base64 (openssl rand -base64 32)");
        chave = new SecretKeySpec(k, "AES");
        Arrays.fill(k, (byte) 0);
        registra(this);
    }

    private static boolean noRailway(Environment env) {
        for (String k : new String[] {"RAILWAY_ENVIRONMENT", "RAILWAY_ENVIRONMENT_NAME"}) {
            String v = env.getProperty(k);
            if (v != null && !v.isBlank()) return true;
        }
        return false;
    }

    static synchronized void registra(CifraDeConfig c) {
        vigente = c;
    }

    public static synchronized CifraDeConfig vigente() {
        return vigente;
    }

    public boolean ativa() {
        return chave != null;
    }

    public static boolean cifrado(String valor) {
        return valor != null && valor.startsWith(PREFIXO);
    }

    public String cifra(String nome, String claro) {
        if (chave == null || claro == null || claro.isEmpty() || cifrado(claro)) return claro;
        try {
            byte[] iv = new byte[IV];
            sorte.nextBytes(iv);
            Cipher c = Cipher.getInstance(ALGORITMO);
            c.init(Cipher.ENCRYPT_MODE, chave, new GCMParameterSpec(TAG, iv));
            c.updateAAD(nome.getBytes(StandardCharsets.UTF_8));
            byte[] x = c.doFinal(claro.getBytes(StandardCharsets.UTF_8));
            return PREFIXO + Base64.getEncoder().encodeToString(ByteBuffer.allocate(IV + x.length).put(iv).put(x).array());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Não consegui cifrar " + nome, e);
        }
    }

    public String decifra(String nome, String valor) {
        if (!cifrado(valor)) return valor;
        if (chave == null) {
            log.error("{} está cifrado e CHAVE_CONFIG não foi informada: o valor fica vazio até ser gravado de novo", nome);
            return "";
        }
        try {
            byte[] b = Base64.getDecoder().decode(valor.substring(PREFIXO.length()));
            Cipher c = Cipher.getInstance(ALGORITMO);
            c.init(Cipher.DECRYPT_MODE, chave, new GCMParameterSpec(TAG, b, 0, IV));
            c.updateAAD(nome.getBytes(StandardCharsets.UTF_8));
            return new String(c.doFinal(b, IV, b.length - IV), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            log.error("Não consegui decifrar {}: a CHAVE_CONFIG mudou? O valor fica vazio até ser gravado de novo", nome);
            return "";
        }
    }
}
