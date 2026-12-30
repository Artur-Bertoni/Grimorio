package br.com.grimorio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "grimorio")
public class AppProps {
    private String midiaDir = "/data/midia";

    private String emailApiBase = "";

    private String suporteEmail = "artur_b_santos@hotmail.com";

    private String urlPublica = "";

    private String iaEndpoint = "https://api.anthropic.com/v1/messages";
    private String discordUrl = "https://discord.com";
    private String googleUrl = "";
    private String hojeDeTeste = "";

    public String getUrlPublica() { return urlPublica; }
    public void setUrlPublica(String urlPublica) { this.urlPublica = urlPublica; }

    public String urlPublicaResolvida() {
        String u = urlPublica == null ? "" : urlPublica.trim();
        if (u.isEmpty()) {
            String railway = System.getenv("RAILWAY_PUBLIC_DOMAIN");
            if (railway != null && !railway.isBlank()) u = "https://" + railway.trim();
        }
        while (u.endsWith("/")) u = u.substring(0, u.length() - 1);
        return u;
    }

    public String getMidiaDir() { return midiaDir; }
    public void setMidiaDir(String midiaDir) { this.midiaDir = midiaDir; }
    public String getEmailApiBase() { return emailApiBase; }
    public void setEmailApiBase(String emailApiBase) { this.emailApiBase = emailApiBase; }
    public String getIaEndpoint() { return iaEndpoint; }
    public void setIaEndpoint(String iaEndpoint) { this.iaEndpoint = iaEndpoint; }
    public String getDiscordUrl() { return discordUrl; }
    public void setDiscordUrl(String discordUrl) { this.discordUrl = discordUrl; }
    public String getGoogleUrl() { return googleUrl; }
    public void setGoogleUrl(String googleUrl) { this.googleUrl = googleUrl; }
    public String getHojeDeTeste() { return hojeDeTeste; }
    public void setHojeDeTeste(String hojeDeTeste) { this.hojeDeTeste = hojeDeTeste; }
    public String getSuporteEmail() { return suporteEmail; }
    public void setSuporteEmail(String suporteEmail) { this.suporteEmail = suporteEmail; }
}
