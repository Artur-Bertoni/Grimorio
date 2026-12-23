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
import br.com.grimorio.service.media.CaminhoDeMidia;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.stereotype.Component;

import java.util.function.Supplier;

@Component
public class MidiaAutorizacao implements AuthorizationManager<RequestAuthorizationContext> {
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

        CaminhoDeMidia c = CaminhoDeMidia.de(ctx.getRequest().getRequestURI()).orElse(null);
        if (c == null) return NAO;
        long campanhaId = c.campanhaId();
        String tipo = c.pasta();

        Long usuarioId = usuarios.findByLoginIgnoreCase(a.getName()).map(Usuario::getId).orElse(null);
        if (usuarioId == null) return NAO;

        Papel papel = membros.findByCampanhaIdAndUsuarioId(campanhaId, usuarioId)
                .map(Membro::getPapel).orElse(null);
        if (papel == null) return NAO;
        if (papel == Papel.MESTRE) return SIM;

        if ("img".equals(tipo)) return mapas.existsByCampanhaIdAndImagem(campanhaId, c.rel()) ? NAO : SIM;
        if ("audio".equals(tipo)) return trilha.permite(campanhaId, c.rel()) ? SIM : NAO;
        return midias.findFirstByCampanhaIdAndArquivo(campanhaId, c.rel())
                .filter(x -> x.getTipo() == Midia.Tipo.PDF && x.isPublico())
                .map(x -> SIM).orElse(NAO);
    }
}
