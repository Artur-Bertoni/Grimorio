package br.com.grimorio.service;

import br.com.grimorio.model.Config;
import br.com.grimorio.repo.ConfigRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

@Service
public class ConfigService {

    public static final String IA_CHAVE = "ia.apiKey";
    public static final String IA_MODELO = "ia.modelo";
    public static final String LEMBRAR = "seguranca.lembrar";
    public static final String PUSH_PRIVADA = "push.vapid.privada";
    public static final String PUSH_PUBLICA = "push.vapid.publica";
    public static final String DISCORD_ID = "discord.clientId";
    public static final String DISCORD_SEGREDO = "discord.segredo";
    public static final String GOOGLE_ID = "google.clientId";
    public static final String GOOGLE_SEGREDO = "google.segredo";
    public static final String IA_LIGADA = "ia.ligada";
    public static final String EMAIL_LIGADO = "email.ligado";
    public static final String DISCORD_LIGADO = "discord.ligado";
    public static final String GOOGLE_LIGADO = "google.ligado";
    public static final Map<String, String> CHAVES_DE_LIGAR = Map.of("iaLigada", IA_LIGADA, "emailLigado", EMAIL_LIGADO,
            "discordLigado", DISCORD_LIGADO, "googleLigado", GOOGLE_LIGADO);
    static final Set<String> SEGREDOS = Set.of(IA_CHAVE, LEMBRAR, PUSH_PRIVADA, DISCORD_SEGREDO, GOOGLE_SEGREDO,
            SuporteService.SMTP_SENHA, SuporteService.EMAIL_CHAVE);

    private final ConfigRepo repo;
    private final CifraDeConfig cifra;

    public ConfigService(ConfigRepo repo, CifraDeConfig cifra) {
        this.repo = repo;
        this.cifra = cifra;
    }

    @Transactional(readOnly = true)
    public String get(String chave, String padrao) {
        return valor(chave, padrao);
    }

    private String valor(String chave, String padrao) {
        return repo.findById(chave).map(Config::getValor)
                .map(v -> SEGREDOS.contains(chave) ? cifra.decifra(chave, v) : v)
                .filter(v -> v != null && !v.isBlank())
                .orElse(padrao);
    }

    @Transactional(readOnly = true)
    public boolean ligada(String chave) {
        return !"0".equals(valor(chave, ""));
    }

    @Transactional
    public void set(String chave, String valor) {
        repo.save(new Config(chave, SEGREDOS.contains(chave) ? cifra.cifra(chave, valor) : valor));
    }

    @Transactional
    public int cifraOsSegredos() {
        if (!cifra.ativa()) return 0;
        int n = 0;
        for (String k : SEGREDOS) {
            String v = repo.findById(k).map(Config::getValor).orElse(null);
            if (v == null || v.isBlank() || CifraDeConfig.cifrado(v)) continue;
            repo.save(new Config(k, cifra.cifra(k, v)));
            n++;
        }
        return n;
    }

    @Transactional
    public void apaga(String chave) {
        repo.deleteById(chave);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> publico() {
        Map<String, Object> m = new LinkedHashMap<>();
        String k = valor(IA_CHAVE, "");
        m.put("iaConfigurada", !k.isBlank() && ligada(IA_LIGADA));
        m.put("iaModelo", valor(IA_MODELO, IaService.MODELO_PADRAO));
        m.put("discordDisponivel", ligada(DISCORD_LIGADO) && !valor(DISCORD_ID, "").isBlank() && !valor(DISCORD_SEGREDO, "").isBlank());
        m.put("googleDisponivel", ligada(GOOGLE_LIGADO) && !valor(GOOGLE_ID, "").isBlank() && !valor(GOOGLE_SEGREDO, "").isBlank());
        return m;
    }
}
