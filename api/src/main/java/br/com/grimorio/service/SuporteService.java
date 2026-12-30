package br.com.grimorio.service;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Chamado;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.ChamadoRepo;
import jakarta.mail.Authenticator;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import java.io.IOException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeBodyPart;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import br.com.grimorio.service.ModelosDeEmail.Carta;
import br.com.grimorio.service.social.EntradaExterna;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class SuporteService {
    private static final Logger log = LoggerFactory.getLogger(SuporteService.class);
    public static final String SMTP_HOST = "smtp.host";
    public static final String SMTP_PORTA = "smtp.porta";
    public static final String SMTP_USUARIO = "smtp.usuario";
    public static final String SMTP_SENHA = "smtp.senha";
    public static final String SMTP_REMETENTE = "smtp.remetente";
    public static final String CHAVE_DO_DESTINO = "suporte.email";
    public static final String EMAIL_PROVEDOR = "email.provedor";
    public static final String EMAIL_CHAVE = "email.apiKey";
    private static final String UTF8 = "UTF-8";
    private static final String EMAIL = "email";
    public static final Set<String> PROVEDORES = Set.of("smtp", "brevo", "resend");
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper om = JsonMapper.builder().build();
    private static final int POR_HORA = 8;
    private static final DateTimeFormatter QUANDO = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(ZoneId.of("America/Sao_Paulo"));

    private final ChamadoRepo chamados;
    private final ConfigService config;
    private final AppProps props;
    private final ModelosDeEmail modelos;

    public SuporteService(ChamadoRepo chamados, ConfigService config, AppProps props, ModelosDeEmail modelos) {
        this.chamados = chamados;
        this.config = config;
        this.props = props;
        this.modelos = modelos;
    }

    public String destino() { return config.get(CHAVE_DO_DESTINO, props.getSuporteEmail()); }
    public String provedor() {
        String p = config.get(EMAIL_PROVEDOR, "smtp").trim().toLowerCase();
        return PROVEDORES.contains(p) ? p : "smtp";
    }
    public boolean envioConfigurado() {
        return envioPreenchido() && config.ligada(ConfigService.EMAIL_LIGADO);
    }

    public boolean envioPreenchido() {
        return provedor().equals("smtp") ? !config.get(SMTP_HOST, "").isBlank() : !config.get(EMAIL_CHAVE, "").isBlank();
    }

    public Map<String, Object> abrir(Usuario u, String assunto, String mensagem, String contato, String contexto) {
        String a = limpa(assunto, 120);
        String msg = mensagem == null ? "" : mensagem.trim();
        if (a.isEmpty()) a = "Sem assunto";
        if (msg.length() < 5) throw new IllegalArgumentException("escreva um pouco mais sobre o que aconteceu");
        msg = CorteDeTexto.corta(msg, 10000);
        String ct = limpa(contato, 200);
        if (!ct.isEmpty() && !pareceEmail(ct))
            throw new IllegalArgumentException("o e-mail para resposta parece errado");
        if (chamados.countByUsuarioIdAndCriadoEmAfter(u.getId(), Instant.now().minus(Duration.ofHours(1))) >= POR_HORA)
            throw new IllegalArgumentException("muitas mensagens em pouco tempo; tente de novo daqui a pouco");

        Chamado c = new Chamado();
        c.setUsuarioId(u.getId());
        c.setAutorNome(limpa(u.getNome(), 80));
        c.setAutorLogin(limpa(u.getLogin(), 60));
        c.setContato(ct.isEmpty() ? null : ct);
        c.setAssunto(a);
        c.setMensagem(msg);
        c.setContexto(limpa(contexto, 1000));
        return registra(c);
    }

    public void abrirDenuncia(Usuario u, String assunto, String mensagem, Long denunciaId, List<String> tambemPara) {
        Chamado c = new Chamado();
        c.setUsuarioId(u.getId());
        c.setAutorNome(limpa(u.getNome(), 80));
        c.setAutorLogin(limpa(u.getLogin(), 60));
        if (UsuarioService.emailValido(u, true)) c.setContato(u.getEmail());
        c.setAssunto(limpa(assunto, 120));
        c.setMensagem(CorteDeTexto.corta(mensagem, 10000));
        c.setDenunciaId(denunciaId);
        chamados.save(c);
        if (!envioConfigurado()) return;
        Set<String> destinos = new LinkedHashSet<>();
        destinos.add(destino().strip().toLowerCase(Locale.ROOT));
        for (String p : tambemPara) destinos.add(p.strip().toLowerCase(Locale.ROOT));
        Carta carta = carta(c);
        Long id = c.getId();
        Runnable manda = () -> Thread.ofVirtual().name("email-denuncia").start(() -> mandaATodos(id, carta, destinos));
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            manda.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                manda.run();
            }
        });
    }

    private void mandaATodos(Long id, Carta carta, Set<String> destinos) {
        boolean saiu = false;
        String erro = null;
        for (String para : destinos) {
            try {
                enviar(para, null, carta);
                saiu = true;
            } catch (RuntimeException e) {
                log.warn("Denuncia do chamado {}: um e-mail nao saiu: {}", id, e.toString());
                erro = limpa(explica(e), 300);
            }
        }
        chamados.marcaEnvio(id, saiu, saiu ? null : erro);
    }

    private Map<String, Object> registra(Chamado c) {
        chamados.save(c);

        String motivo = null;
        if (!envioConfigurado()) {
            motivo = "o envio de e-mail não está configurado";
        } else {
            try {
                enviar(destino(), c.getContato(), carta(c));
                c.setEnviado(true);
            } catch (RuntimeException e) {
                log.warn("Chamado {} gravado, mas o e-mail nao saiu: {}", c.getId(), e.toString());
                motivo = "o e-mail não saiu agora";
                c.setErro(limpa(explica(e), 300));
            }
            chamados.save(c);
        }
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("id", c.getId());
        r.put("enviado", c.isEnviado());
        if (motivo != null) r.put("motivo", motivo);
        return r;
    }

    public List<Map<String, Object>> recentes() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Chamado c : chamados.findTop100ByOrderByCriadoEmDesc()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("autor", c.getAutorNome() + " (" + c.getAutorLogin() + ")");
            m.put("contato", c.getContato());
            m.put("assunto", c.getAssunto());
            m.put("mensagem", c.getMensagem());
            m.put("contexto", c.getContexto());
            m.put("enviado", c.isEnviado());
            m.put("erro", c.getErro());
            m.put("resolvido", c.isResolvido());
            if (c.getDenunciaId() != null) m.put("denuncia", c.getDenunciaId());
            m.put("em", c.getCriadoEm().toEpochMilli());
            out.add(m);
        }
        return out;
    }

    @Transactional
    public void resolver(Long id, boolean resolvido) {
        Chamado c = chamados.findById(id).orElseThrow(() -> new IllegalArgumentException("mensagem não encontrada"));
        c.setResolvido(resolvido);
    }

    public void enviarModelo(String para, Idioma idioma, String modelo, Map<String, String> dados) {
        if (!envioConfigurado()) throw new IllegalStateException("o envio de e-mail não está configurado");
        enviar(para, null, modelos.monta(idioma, modelo, dados));
    }

    public void testar(String siteDoPedido, Idioma idioma) {
        if (!envioPreenchido()) throw new IllegalStateException(provedor().equals("smtp")
                ? "preencha o servidor SMTP primeiro" : "cole a chave do provedor primeiro");
        if (!envioConfigurado()) throw new IllegalStateException("ligue o envio de e-mail primeiro");
        enviar(destino(), null, modelos.monta(idioma, "teste", Map.of("site", siteDoPedido == null ? "" : siteDoPedido)));
    }

    private Carta carta(Chamado c) {
        Map<String, String> d = new HashMap<>();
        d.put("assunto", c.getAssunto());
        d.put("quando", QUANDO.format(c.getCriadoEm()));
        d.put("autor", c.getAutorNome());
        d.put("login", c.getAutorLogin());
        d.put("contato", c.getContato() == null ? "não informou e-mail" : c.getContato());
        d.put("onde", c.getContexto() == null ? "" : c.getContexto());
        d.put("mensagem", c.getMensagem());
        return modelos.monta(Idioma.PT, "suporte", d);
    }

    public String explicar(Throwable e) { return explica(e); }

    private String explica(Throwable e) {
        String m = e.getMessage() == null ? e.toString() : e.getMessage();
        String baixo = m.toLowerCase();
        boolean rede = java.util.stream.Stream.of("connect", "timed out", "timeout", "reading response", "refused", "unreachable", "reset", "broken pipe").anyMatch(baixo::contains);
        if (provedor().equals("smtp") && rede && !baixo.contains("auth") && !baixo.contains("password") && !baixo.contains("credential"))
            return m + ". A hospedagem pode estar bloqueando SMTP: tente Brevo ou Resend.";
        return m;
    }

    private void enviar(String para, String responderPara, Carta c) {
        try {
            switch (provedor()) {
                case "brevo" -> enviarBrevo(para, responderPara, c);
                case "resend" -> enviarResend(para, responderPara, c);
                default -> enviarSmtp(para, responderPara, c);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw falha(e);
        } catch (IOException | MessagingException e) {
            throw falha(e);
        }
    }

    private static IllegalStateException falha(Exception e) {
        return new IllegalStateException(e.getMessage() == null ? e.toString() : e.getMessage(), e);
    }

    private String base(String padrao) {
        String b = props.getEmailApiBase();
        return b == null || b.isBlank() ? padrao : EntradaExterna.semBarraNoFim(b);
    }

    private void enviarResend(String para, String responderPara, Carta c) throws IOException, InterruptedException {
        String de = config.get(SMTP_REMETENTE, "").trim();
        ObjectNode j = om.createObjectNode();
        j.put("from", de.isEmpty() ? "Grimório <onboarding@resend.dev>" : de);
        j.putArray("to").add(para);
        j.put("subject", c.assunto());
        j.put("text", c.texto());
        j.put("html", c.html());
        if (responderPara != null && !responderPara.isBlank()) j.put("reply_to", responderPara);
        postJson(base("https://api.resend.com") + "/emails", "Authorization", "Bearer " + config.get(EMAIL_CHAVE, "").trim(), j);
    }

    private void enviarBrevo(String para, String responderPara, Carta c) throws IOException, InterruptedException {
        String de = config.get(SMTP_REMETENTE, "").trim();
        if (de.isEmpty()) throw new IllegalStateException("o Brevo exige um remetente verificado: preencha o campo Remetente");
        ObjectNode j = om.createObjectNode();
        j.putObject("sender").put(EMAIL, enderecoDe(de)).put("name", "Grimório");
        j.putArray("to").addObject().put(EMAIL, para);
        if (responderPara != null && !responderPara.isBlank()) j.putObject("replyTo").put(EMAIL, responderPara);
        j.put("subject", c.assunto());
        j.put("textContent", c.texto());
        j.put("htmlContent", c.html());
        postJson(base("https://api.brevo.com") + "/v3/smtp/email", "api-key", config.get(EMAIL_CHAVE, "").trim(), j);
    }

    private void postJson(String url, String cabecalho, String valor, ObjectNode corpo) throws IOException, InterruptedException {
        HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(20))
                .header("Content-Type", "application/json").header("Accept", "application/json")
                .header(cabecalho, valor)
                .POST(HttpRequest.BodyPublishers.ofString(om.writeValueAsString(corpo), StandardCharsets.UTF_8)).build();
        HttpResponse<String> r = http.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (r.statusCode() / 100 != 2)
            throw new IllegalStateException("o provedor respondeu " + r.statusCode() + ": " + limpa(detalheDo(r.body()), 200));
    }

    private String detalheDo(String corpo) {
        try {
            JsonNode n = om.readTree(corpo);
            return n.path("message").asString(n.path("error").asString(corpo));
        } catch (Exception _) {
            return corpo;
        }
    }

    private void enviarSmtp(String para, String responderPara, Carta c) throws MessagingException {
        String host = config.get(SMTP_HOST, "").trim();
        int porta;
        try { porta = Integer.parseInt(config.get(SMTP_PORTA, "587").trim()); } catch (NumberFormatException _) { porta = 587; }
        String usuario = config.get(SMTP_USUARIO, "").trim();
        String senha = config.get(SMTP_SENHA, "");
        String de = config.get(SMTP_REMETENTE, usuario).trim();
        if (de.isEmpty()) de = para;
        Properties p = new Properties();
        p.put("mail.smtp.host", host);
        p.put("mail.smtp.port", String.valueOf(porta));
        p.put("mail.smtp.auth", String.valueOf(!usuario.isEmpty()));
        if (porta == 465) p.put("mail.smtp.ssl.enable", "true");
        else p.put("mail.smtp.starttls.enable", "true");
        p.put("mail.smtp.connectiontimeout", "10000");
        p.put("mail.smtp.timeout", "15000");
        p.put("mail.smtp.writetimeout", "15000");
        Session s = usuario.isEmpty() ? Session.getInstance(p) : Session.getInstance(p, new Authenticator() {
            @Override protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(usuario, senha);
            }
        });
        MimeMessage m = new MimeMessage(s);
        m.setFrom(new InternetAddress(de));
        m.setRecipients(Message.RecipientType.TO, InternetAddress.parse(para));
        if (responderPara != null && !responderPara.isBlank()) m.setReplyTo(InternetAddress.parse(responderPara));
        m.setSubject(c.assunto(), UTF8);
        MimeBodyPart texto = new MimeBodyPart();
        texto.setText(c.texto(), UTF8);
        MimeBodyPart html = new MimeBodyPart();
        html.setText(c.html(), UTF8, "html");
        MimeMultipart partes = new MimeMultipart("alternative");
        partes.addBodyPart(texto);
        partes.addBodyPart(html);
        m.setContent(partes);
        Transport.send(m);
    }

    private static boolean pareceEmail(String s) {
        int arroba = s.indexOf('@');
        int ponto = s.lastIndexOf('.');
        return arroba > 0 && arroba == s.lastIndexOf('@') && ponto > arroba + 1 && ponto < s.length() - 1
                && s.chars().noneMatch(Character::isWhitespace);
    }

    private static String enderecoDe(String remetente) {
        int ini = remetente.indexOf('<');
        int fim = remetente.lastIndexOf('>');
        return ini >= 0 && fim > ini + 1 ? remetente.substring(ini + 1, fim).trim() : remetente;
    }

    private static String limpa(String s, int max) {
        if (s == null) return "";
        String t = s.trim().replaceAll("[\\r\\n]+", " ");
        return CorteDeTexto.corta(t, max);
    }
}
