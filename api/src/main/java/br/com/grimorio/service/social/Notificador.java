package br.com.grimorio.service.social;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Encontro;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.Idioma;
import br.com.grimorio.service.MetricaService;
import br.com.grimorio.service.SuporteService;
import br.com.grimorio.service.UsuarioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Function;

@Service
public class Notificador {
    private static final Logger log = LoggerFactory.getLogger(Notificador.class);
    private static final String TIPO = "tipo";
    private static final String GRUPO = "grupo";
    private static final String PEDIDO = "pedido";
    private static final String DECIDIDO = "decidido";
    private static final String AMIZADE = "amizade";
    private static final String MENSAGEM = "mensagem";
    private static final String SESSAO = "sessao";
    private static final String FESTA = "festa";
    private static final String APARENCIA = "/#/configuracoes/aparencia";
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

    private record Aviso(String titulo, String texto) { }

    private void empurra(Long uid, String tipo, String url, String marca, Function<Idioma, Aviso> aviso) {
        usuarios.findById(uid).ifPresent(u -> empurra(u, tipo, url, marca, aviso.apply(Idioma.de(u.getIdioma()))));
    }

    private static boolean recebe(Usuario u, String chave) {
        return u.isAtivo() && !u.estaBloqueada() && u.querNotificacao(chave);
    }

    private void empurra(Usuario u, String tipo, String url, String marca, Aviso a) {
        if (recebe(u, "push." + tipo)) push.enviar(u.getId(), a.titulo(), a.texto(), url, marca);
    }

    public static ZoneId fusoDe(Usuario u) {
        try {
            return u.getFuso() == null ? MetricaService.FUSO : ZoneId.of(u.getFuso());
        } catch (DateTimeException _) {
            return MetricaService.FUSO;
        }
    }

    private void manda(String nomeDaLinha, Usuario u, String tipo, String modelo, Map<String, String> dados) {
        if (!recebe(u, "email." + tipo) || !email.envioConfigurado() || !UsuarioService.emailValido(u, true)) return;
        String para = u.getEmail();
        Thread.ofVirtual().name(nomeDaLinha).start(() -> {
            try {
                email.enviarModelo(para, Idioma.de(u.getIdioma()), modelo, dados);
            } catch (Exception e) {
                log.warn("E-mail {} nao saiu para a conta {}: {}", modelo, u.getId(), e.toString());
            }
        });
    }

    public void pedidoDeEntrada(Usuario mestre, Usuario quem, Campanha c, String mensagem) {
        String url = "/#/c/" + c.getId() + "/configuracoes/mesa";
        eventos.avisar(mestre.getId(), Map.of(TIPO, PEDIDO, "campanhaId", c.getId()));
        Idioma i = Idioma.de(mestre.getIdioma());
        empurra(mestre, PEDIDO, url, "pedido-" + c.getId(), new Aviso(i.diz("{0} quer entrar em {1}", quem.nomeVisivel(), c.getNome()),
                mensagem == null || mensagem.isBlank() ? i.diz("Abra para aceitar ou recusar.") : mensagem));
        manda("email-pedido", mestre, PEDIDO, "pedido-de-entrada", Map.of(
                "nome", mestre.nomeVisivel(), "quem", quem.nomeVisivel(), "login", quem.getLogin(),
                "campanha", c.getNome(), "mensagem", mensagem == null ? "" : mensagem.strip(), "link", base() + url));
    }

    public void pedidoDecidido(Long uid, Campanha c, boolean aceito) {
        eventos.avisar(uid, Map.of(TIPO, DECIDIDO, "campanhaId", c.getId(), "aceito", aceito));
        if (!aceito) return;
        String url = "/#/c/" + c.getId() + "/mesa";
        empurra(uid, DECIDIDO, url, "aceito-" + c.getId(),
                i -> new Aviso(i.diz("Você entrou em {0}", c.getNome()), i.diz("O mestre aceitou o seu pedido.")));
        usuarios.findById(uid).ifPresent(u -> manda("email-aceito", u, DECIDIDO, "entrada-aceita", Map.of(
                "nome", u.nomeVisivel(), "campanha", c.getNome(), "link", base() + url)));
    }

    public enum Situacao {
        MARCADA("{0} foi marcada"), REMARCADA("{0} foi remarcada"), DESMARCADA("{0} foi desmarcada"),
        DIA("{0} está chegando");

        private final String frase;

        Situacao(String frase) { this.frase = frase; }

        public String diz(Idioma i, String titulo) { return i.diz(frase, titulo); }
    }

    public void sessao(Long uid, Campanha c, Encontro e, Situacao que, String link) {
        eventos.avisar(uid, Map.of(TIPO, SESSAO, "campanhaId", c.getId()));
        Usuario u = usuarios.findById(uid).orElse(null);
        if (u == null) return;
        Idioma i = Idioma.de(u.getIdioma());
        String titulo = que.diz(i, e.getTitulo());
        String quando = i.diaEHora(e.getQuando(), fusoDe(u));
        empurra(u, SESSAO, link, "sessao-" + e.getId(), new Aviso(c.getNome() + ": " + titulo, quando));
        manda("email-sessao", u, SESSAO, "sessao", Map.of(
                "nome", u.nomeVisivel(), "campanha", c.getNome(), "titulo", titulo,
                "quando", que == Situacao.DESMARCADA ? "" : quando, "nota", e.getNota() == null ? "" : e.getNota(), "link", base() + link));
    }

    public Boolean festa(Usuario u, Festa.Data data) {
        Idioma i = Idioma.de(u.getIdioma());
        String titulo = data.festa().titulo(i);
        String tema = data.festa().tema(i);
        String ate = i.dia(data.ate());
        empurra(u, FESTA, APARENCIA, "festa-" + data.chave(), new Aviso(titulo, i.diz("O tema {0} está aberto até {1}.", tema, ate)));
        if (!recebe(u, "email." + FESTA) || !email.envioConfigurado() || !UsuarioService.emailValido(u, true)) return null; // NOSONAR
        try {
            email.enviarModelo(u.getEmail(), i, FESTA, Map.of("nome", u.nomeVisivel(), "titulo", titulo,
                    "tema", tema, "ate", ate, "link", base() + APARENCIA));
            return true;
        } catch (Exception e) {
            log.warn("E-mail de festa nao saiu para a conta {}: {}", u.getId(), e.toString());
            return false;
        }
    }

    public void amizadePedida(Usuario de, Long para) {
        eventos.avisar(para, Map.of(TIPO, AMIZADE));
        empurra(para, AMIZADE, CAMPANHAS, "amizade-" + de.getId(),
                i -> new Aviso(i.diz("{0} quer ser seu amigo", de.nomeVisivel()), i.diz("Abra os amigos para aceitar.")));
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
            empurra(para, MENSAGEM, CAMPANHAS, "chat-" + de.getId(), _ -> new Aviso(de.nomeVisivel(), String.valueOf(msg.get("texto"))));
    }

    public void mensagemEditada(Long de, Long para, Map<String, Object> msg) {
        eventos.avisar(para, Map.of(TIPO, "mensagem-editada", "com", de, "msg", msg));
        eventos.avisar(de, Map.of(TIPO, "mensagem-editada", "com", para, "msg", msg));
    }

    public void mensagemDeGrupoEditada(Long grupo, java.util.Collection<Long> uids, Map<String, Object> msg) {
        for (Long u : uids) eventos.avisar(u, Map.of(TIPO, "mensagem-grupo-editada", GRUPO, grupo, "msg", msg));
    }

    public void contaBloqueada(Long uid) {
        eventos.avisar(uid, Map.of(TIPO, "bloqueio"));
        eventos.derruba(uid);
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
                empurra(u, GRUPO, CAMPANHAS, "grupo-" + grupo, _ -> new Aviso(nomeDoGrupo, de.nomeVisivel() + ": " + msg.get("texto")));
        }
    }

    public void confirmacaoDeEmail(Usuario u, String token, String baseDoPedido) {
        String b = base().isEmpty() ? baseDoPedido : base();
        Idioma i = Idioma.de(u.getIdioma());
        String link = b + i.caminho("/login") + "?confirmar=" + token;
        String para = u.getEmail();
        Thread.ofVirtual().name("email-confirmacao").start(() -> {
            try {
                email.enviarModelo(para, i, "confirmar-email", Map.of(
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
