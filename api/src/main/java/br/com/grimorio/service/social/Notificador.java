package br.com.grimorio.service.social;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.service.SuporteService;
import br.com.grimorio.service.UsuarioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class Notificador {
    private static final Logger log = LoggerFactory.getLogger(Notificador.class);
    private static final String TIPO = "tipo";
    private static final String GRUPO = "grupo";
    private static final String CAMPANHAS = "/#/campanhas";

    private final ContaEventos eventos;
    private final PushService push;
    private final SuporteService email;
    private final AppProps props;

    public Notificador(ContaEventos eventos, PushService push, SuporteService email, AppProps props) {
        this.eventos = eventos;
        this.push = push;
        this.email = email;
        this.props = props;
    }

    public void pedidoDeEntrada(Usuario mestre, Usuario quem, Campanha c, String mensagem) {
        String url = "/#/c/" + c.getId() + "/configuracoes/mesa";
        eventos.avisar(mestre.getId(), Map.of(TIPO, "pedido", "campanhaId", c.getId()));
        String titulo = quem.nomeVisivel() + " quer entrar em " + c.getNome();
        String texto = mensagem == null || mensagem.isBlank() ? "Abra para aceitar ou recusar." : mensagem;
        push.enviar(mestre.getId(), titulo, texto, url, "pedido-" + c.getId());
        if (!UsuarioService.emailValido(mestre, email.envioConfigurado()) || !email.envioConfigurado()) return;
        String link = base() + url;
        String para = mestre.getEmail();
        Thread.ofVirtual().name("email-pedido").start(() -> {
            try {
                email.enviarPara(para, "[Grimório] " + titulo,
                        "Olá, " + mestre.nomeVisivel() + ".\n\n"
                        + quem.nomeVisivel() + " (login " + quem.getLogin() + ") pediu para entrar na campanha \"" + c.getNome() + "\".\n"
                        + (mensagem == null || mensagem.isBlank() ? "" : "\nMensagem:\n" + mensagem + "\n")
                        + "\nPara aceitar ou recusar, abra:\n" + link + "\n\n"
                        + "Você recebe este e-mail porque a campanha está aberta no Descobrir. Para parar, deixe-a privada em Configurações.\n");
            } catch (Exception e) {
                log.warn("E-mail de pedido de entrada nao saiu para a conta {}: {}", mestre.getId(), e.toString());
            }
        });
    }

    public void pedidoDecidido(Long uid, Campanha c, boolean aceito) {
        eventos.avisar(uid, Map.of(TIPO, "decidido", "campanhaId", c.getId(), "aceito", aceito));
        if (aceito) push.enviar(uid, "Você entrou em " + c.getNome(), "O mestre aceitou o seu pedido.", "/#/c/" + c.getId() + "/mesa", "aceito-" + c.getId());
    }

    public void amizadePedida(Usuario de, Long para) {
        eventos.avisar(para, Map.of(TIPO, "amizade"));
        push.enviar(para, de.nomeVisivel() + " quer ser seu amigo", "Abra os amigos para aceitar.", CAMPANHAS, "amizade-" + de.getId());
    }

    public void amizadeMudou(Long uid) {
        eventos.avisar(uid, Map.of(TIPO, "amizade"));
    }

    public void mensagem(Usuario de, Long para, Map<String, Object> msg) {
        Map<String, Object> ev = new LinkedHashMap<>();
        ev.put(TIPO, "mensagem");
        ev.put("com", de.getId());
        ev.put("msg", msg);
        eventos.avisar(para, ev);
        Map<String, Object> eco = new LinkedHashMap<>(ev);
        eco.put("com", para);
        eventos.avisar(de.getId(), eco);
        if (!eventos.conectado(para))
            push.enviar(para, de.nomeVisivel(), String.valueOf(msg.get("texto")), CAMPANHAS, "chat-" + de.getId());
    }

    public void grupoMudou(java.util.Collection<Long> uids, Long grupo) {
        for (Long u : uids) eventos.avisar(u, Map.of(TIPO, GRUPO, GRUPO, grupo));
    }

    public void mensagemDeGrupo(Usuario de, Long grupo, String nomeDoGrupo, java.util.Collection<Long> uids, Map<String, Object> msg) {
        Map<String, Object> ev = new LinkedHashMap<>();
        ev.put(TIPO, "mensagem-grupo");
        ev.put(GRUPO, grupo);
        ev.put("msg", msg);
        for (Long u : uids) {
            eventos.avisar(u, ev);
            if (!u.equals(de.getId()) && !eventos.conectado(u))
                push.enviar(u, nomeDoGrupo, de.nomeVisivel() + ": " + msg.get("texto"), CAMPANHAS, "grupo-" + grupo);
        }
    }

    public void confirmacaoDeEmail(Usuario u, String token, String baseDoPedido) {
        String b = base().isEmpty() ? baseDoPedido : base();
        String link = b + "/login?confirmar=" + token;
        String para = u.getEmail();
        Thread.ofVirtual().name("email-confirmacao").start(() -> {
            try {
                email.enviarPara(para, "[Grimório] Confirme o seu e-mail",
                        "Olá, " + u.nomeVisivel() + ".\n\n"
                        + "Para confirmar este e-mail na conta \"" + u.getLogin() + "\" do Grimório, abra o link abaixo. Ele vale por dois dias.\n\n"
                        + link + "\n\n"
                        + "Se não foi você, ignore este e-mail.\n");
            } catch (Exception e) {
                log.warn("E-mail de confirmacao nao saiu para a conta {}: {}", u.getId(), e.toString());
            }
        });
    }

    private String base() {
        String b = props.urlPublicaResolvida();
        return b == null ? "" : EntradaExterna.semBarraNoFim(b);
    }
}
