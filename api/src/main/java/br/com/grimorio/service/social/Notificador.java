package br.com.grimorio.service.social;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.UsuarioRepo;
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
    private static final String PEDIDO = "pedido";
    private static final String DECIDIDO = "decidido";
    private static final String AMIZADE = "amizade";
    private static final String MENSAGEM = "mensagem";
    private static final String CAMPANHAS = "/#/campanhas";

    private final ContaEventos eventos;
    private final PushService push;
    private final SuporteService email;
    private final AppProps props;
    private final UsuarioRepo usuarios;

    public Notificador(ContaEventos eventos, PushService push, SuporteService email, AppProps props, UsuarioRepo usuarios) {
        this.eventos = eventos;
        this.push = push;
        this.email = email;
        this.props = props;
        this.usuarios = usuarios;
    }

    private boolean quer(Long uid, String chave) {
        return usuarios.findById(uid).map(u -> u.querNotificacao(chave)).orElse(false);
    }

    private void empurra(Long uid, String tipo, String titulo, String texto, String url, String marca) {
        if (quer(uid, "push." + tipo)) push.enviar(uid, titulo, texto, url, marca);
    }

    private void manda(String nomeDaLinha, Usuario u, String tipo, String modelo, Map<String, String> dados) {
        if (!u.querNotificacao("email." + tipo) || !email.envioConfigurado() || !UsuarioService.emailValido(u, true)) return;
        String para = u.getEmail();
        Thread.ofVirtual().name(nomeDaLinha).start(() -> {
            try {
                email.enviarModelo(para, modelo, dados);
            } catch (Exception e) {
                log.warn("E-mail {} nao saiu para a conta {}: {}", modelo, u.getId(), e.toString());
            }
        });
    }

    public void pedidoDeEntrada(Usuario mestre, Usuario quem, Campanha c, String mensagem) {
        String url = "/#/c/" + c.getId() + "/configuracoes/mesa";
        eventos.avisar(mestre.getId(), Map.of(TIPO, PEDIDO, "campanhaId", c.getId()));
        String titulo = quem.nomeVisivel() + " quer entrar em " + c.getNome();
        String texto = mensagem == null || mensagem.isBlank() ? "Abra para aceitar ou recusar." : mensagem;
        empurra(mestre.getId(), PEDIDO, titulo, texto, url, "pedido-" + c.getId());
        manda("email-pedido", mestre, PEDIDO, "pedido-de-entrada", Map.of(
                "nome", mestre.nomeVisivel(), "quem", quem.nomeVisivel(), "login", quem.getLogin(),
                "campanha", c.getNome(), "mensagem", mensagem == null ? "" : mensagem.strip(), "link", base() + url));
    }

    public void pedidoDecidido(Long uid, Campanha c, boolean aceito) {
        eventos.avisar(uid, Map.of(TIPO, DECIDIDO, "campanhaId", c.getId(), "aceito", aceito));
        if (!aceito) return;
        String url = "/#/c/" + c.getId() + "/mesa";
        empurra(uid, DECIDIDO, "Você entrou em " + c.getNome(), "O mestre aceitou o seu pedido.", url, "aceito-" + c.getId());
        usuarios.findById(uid).ifPresent(u -> manda("email-aceito", u, DECIDIDO, "entrada-aceita", Map.of(
                "nome", u.nomeVisivel(), "campanha", c.getNome(), "link", base() + url)));
    }

    public void amizadePedida(Usuario de, Long para) {
        eventos.avisar(para, Map.of(TIPO, AMIZADE));
        empurra(para, AMIZADE, de.nomeVisivel() + " quer ser seu amigo", "Abra os amigos para aceitar.", CAMPANHAS, "amizade-" + de.getId());
    }

    public void amizadeMudou(Long uid) {
        eventos.avisar(uid, Map.of(TIPO, AMIZADE));
    }

    public void mensagem(Usuario de, Long para, Map<String, Object> msg) {
        Map<String, Object> ev = new LinkedHashMap<>();
        ev.put(TIPO, MENSAGEM);
        ev.put("com", de.getId());
        ev.put("msg", msg);
        eventos.avisar(para, ev);
        Map<String, Object> eco = new LinkedHashMap<>(ev);
        eco.put("com", para);
        eventos.avisar(de.getId(), eco);
        if (!eventos.conectado(para))
            empurra(para, MENSAGEM, de.nomeVisivel(), String.valueOf(msg.get("texto")), CAMPANHAS, "chat-" + de.getId());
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
                empurra(u, GRUPO, nomeDoGrupo, de.nomeVisivel() + ": " + msg.get("texto"), CAMPANHAS, "grupo-" + grupo);
        }
    }

    public void confirmacaoDeEmail(Usuario u, String token, String baseDoPedido) {
        String b = base().isEmpty() ? baseDoPedido : base();
        String link = b + "/login?confirmar=" + token;
        String para = u.getEmail();
        Thread.ofVirtual().name("email-confirmacao").start(() -> {
            try {
                email.enviarModelo(para, "confirmar-email", Map.of(
                        "nome", u.nomeVisivel(), "login", u.getLogin(), "link", link, "site", b));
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
