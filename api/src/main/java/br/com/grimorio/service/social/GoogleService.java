package br.com.grimorio.service.social;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.service.ConfigService;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class GoogleService extends EntradaExterna {
    private final ConfigService config;
    private final String autorizar;
    private final String acesso;
    private final String conta;

    public GoogleService(ConfigService config, AppProps props) {
        this.config = config;
        String b = props.getGoogleUrl() == null ? "" : semBarraNoFim(props.getGoogleUrl().trim());
        this.autorizar = b.isEmpty() ? "https://accounts.google.com/o/oauth2/v2/auth" : b + "/o/oauth2/v2/auth";
        this.acesso = b.isEmpty() ? "https://oauth2.googleapis.com/token" : b + "/token";
        this.conta = b.isEmpty() ? "https://openidconnect.googleapis.com/v1/userinfo" : b + "/v1/userinfo";
    }

    @Override
    public String nome() { return "google"; }

    @Override
    public String rotulo() { return "Google"; }

    @Override
    public boolean configurado() {
        return config.ligada(ConfigService.GOOGLE_LIGADO) && !config.get(ConfigService.GOOGLE_ID, "").isBlank()
                && !config.get(ConfigService.GOOGLE_SEGREDO, "").isBlank();
    }

    @Override
    public String enderecoDeAutorizar(String volta, String estado) {
        Map<String, String> q = new LinkedHashMap<>();
        q.put("client_id", config.get(ConfigService.GOOGLE_ID, ""));
        q.put("response_type", "code");
        q.put("redirect_uri", volta);
        q.put("scope", "openid email profile");
        q.put("state", estado);
        q.put("prompt", "select_account");
        return autorizar + "?" + forma(q);
    }

    @Override
    public Identidade identidade(String codigo, String volta) throws Falhou {
        Map<String, String> f = new LinkedHashMap<>();
        f.put("grant_type", "authorization_code");
        f.put("code", codigo);
        f.put("redirect_uri", volta);
        f.put("client_id", config.get(ConfigService.GOOGLE_ID, ""));
        f.put("client_secret", config.get(ConfigService.GOOGLE_SEGREDO, ""));
        JsonNode j = pedeConta(conta, pedeAcesso(acesso, f));
        String id = j.path("sub").asString("");
        if (!id.matches("[A-Za-z0-9_-]{1,64}")) throw new Falhou("o Google mandou uma conta sem id");
        String email = j.path("email").asString("").trim();
        boolean verificado = j.path("email_verified").asBoolean(false);
        if (!verificado || email.length() > 200 || !email.contains("@")) email = null;
        String nome = j.path("name").asString("").trim();
        String usuario = email == null ? j.path("given_name").asString("") : email.substring(0, email.indexOf('@'));
        String foto = j.path("picture").asString("").trim();
        if (!foto.startsWith("https://")) foto = null;
        else foto = foto.replaceFirst("=s\\d+(-c)?$", "=s256-c");
        return new Identidade(id, nome.isBlank() ? usuario : nome, usuario, email, foto);
    }

    @Override
    protected boolean fotoDeConfianca(java.net.URI u) {
        String h = u.getHost();
        return h != null && h.endsWith(".googleusercontent.com");
    }
}
