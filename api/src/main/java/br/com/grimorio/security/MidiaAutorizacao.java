package br.com.grimorio.security;

import br.com.grimorio.model.Membro;
import br.com.grimorio.model.Midia;
import br.com.grimorio.model.Papel;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.MapaRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.MidiaRepo;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.TrilhaDaMesa;
import org.springframework.web.util.UriUtils;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class MidiaAutorizacao implements AuthorizationManager<RequestAuthorizationContext> {
    private static final Pattern CAMINHO = Pattern.compile("^/midia/c(\\d{1,18})/(pdf|audio|img)/(.+)$");
    private static final AuthorizationDecision NAO = new AuthorizationDecision(false);
    private static final AuthorizationDecision SIM = new AuthorizationDecision(true);

    private final UsuarioRepo usuarios;
    private final MembroRepo membros;
    private final MidiaRepo midias;
    private final MapaRepo mapas;
    private final TrilhaDaMesa trilha;

    public MidiaAutorizacao(UsuarioRepo usuarios, MembroRepo membros, MidiaRepo midias, MapaRepo mapas,
                            TrilhaDaMesa trilha) {
        this.usuarios = usuarios;
        this.membros = membros;
        this.midias = midias;
        this.mapas = mapas;
        this.trilha = trilha;
    }

    @Override
    public AuthorizationDecision authorize(Supplier<? extends Authentication> auth, RequestAuthorizationContext ctx) {
        Authentication a = auth.get();
        if (a == null || !a.isAuthenticated()) return NAO;

        Matcher m = CAMINHO.matcher(ctx.getRequest().getRequestURI());
        if (!m.matches()) return NAO;

        long campanhaId;
        try { campanhaId = Long.parseLong(m.group(1)); } catch (NumberFormatException _) { return NAO; }
        String tipo = m.group(2);
        String resto = m.group(3);

        Long usuarioId = usuarios.findByLoginIgnoreCase(a.getName()).map(Usuario::getId).orElse(null);
        if (usuarioId == null) return NAO;

        Papel papel = membros.findByCampanhaIdAndUsuarioId(campanhaId, usuarioId)
                .map(Membro::getPapel).orElse(null);
        if (papel == null) return NAO;
        if (papel == Papel.MESTRE) return SIM;

        if ("img".equals(tipo)) return imagemDeMapa(campanhaId, resto) ? NAO : SIM;
        if ("audio".equals(tipo))
            return trilha.permite(campanhaId, "audio/" + UriUtils.decode(resto, StandardCharsets.UTF_8)) ? SIM : NAO;
        return pdfPublico(campanhaId, resto);
    }

    private AuthorizationDecision pdfPublico(long campanhaId, String resto) {
        String abrev = resto;
        int barra = abrev.lastIndexOf('/');
        if (barra >= 0) abrev = abrev.substring(barra + 1);
        int ponto = abrev.lastIndexOf('.');
        if (ponto > 0) abrev = abrev.substring(0, ponto);

        return midias.findByCampanhaIdAndTipoAndChaveIgnoreCase(campanhaId, Midia.Tipo.PDF, abrev)
                .map(x -> x.isPublico() ? SIM : NAO)
                .orElse(NAO);
    }

    private boolean imagemDeMapa(long campanhaId, String resto) {
        String rel = UriUtils.decode(resto, StandardCharsets.UTF_8);
        for (String pasta : new String[] { ".mini/", ".mapa/" }) {
            if (rel.startsWith(pasta)) {
                rel = rel.substring(pasta.length());
                if (rel.endsWith(".jpg") || rel.endsWith(".png")) rel = rel.substring(0, rel.length() - 4);
            }
        }
        return mapas.existsByCampanhaIdAndImagem(campanhaId, "img/" + rel);
    }
}
