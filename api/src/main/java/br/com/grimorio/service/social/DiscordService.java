package br.com.grimorio.service.social;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.service.ConfigService;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class DiscordService extends EntradaExterna {
    private final ConfigService config;
    private final String base;

    public DiscordService(ConfigService config, AppProps props) {
        this.config = config;
        this.base = semBarraNoFim(props.getDiscordUrl());
    }

    @Override
    public String nome() { return "discord"; }

    @Override
    public String rotulo() { return "Discord"; }

    @Override
    public boolean configurado() {
        return config.ligada(ConfigService.DISCORD_LIGADO) && !config.get(ConfigService.DISCORD_ID, "").isBlank()
                && !config.get(ConfigService.DISCORD_SEGREDO, "").isBlank();
    }

    @Override
    public String enderecoDeAutorizar(String volta, String estado) {
        Map<String, String> q = new LinkedHashMap<>();
        q.put("client_id", config.get(ConfigService.DISCORD_ID, ""));
        q.put("response_type", "code");
        q.put("redirect_uri", volta);
        q.put("scope", "identify");
        q.put("state", estado);
        q.put("prompt", "none");
        return base + "/oauth2/authorize?" + forma(q);
    }

    @Override
    public Identidade identidade(String codigo, String volta) throws Falhou {
        Map<String, String> f = new LinkedHashMap<>();
        f.put("grant_type", "authorization_code");
        f.put("code", codigo);
        f.put("redirect_uri", volta);
        f.put("client_id", config.get(ConfigService.DISCORD_ID, ""));
        f.put("client_secret", config.get(ConfigService.DISCORD_SEGREDO, ""));
        JsonNode j = pedeConta(base + "/api/users/@me", pedeAcesso(base + "/api/oauth2/token", f));
        String id = j.path("id").asString("");
        if (!id.matches("\\d{5,30}")) throw new Falhou("o Discord mandou uma conta sem id");
        String usuario = j.path("username").asString("");
        String nome = j.path("global_name").asString("");
        String avatar = j.path("avatar").asString("");
        String foto = avatar.matches("(a_)?[0-9a-f]{32}") ? "https://cdn.discordapp.com/avatars/" + id + "/" + avatar + ".png?size=256" : null;
        return new Identidade(id, nome.isBlank() ? usuario : nome, usuario, null, foto);
    }

    @Override
    protected boolean fotoDeConfianca(java.net.URI u) {
        return "cdn.discordapp.com".equals(u.getHost());
    }
}
