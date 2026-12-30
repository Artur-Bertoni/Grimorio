package br.com.grimorio.service.social;

import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Encontro;
import br.com.grimorio.model.Membro;
import br.com.grimorio.model.Papel;
import br.com.grimorio.model.Presenca;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.EncontroRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.PresencaRepo;
import br.com.grimorio.repo.UsuarioRepo;
import br.com.grimorio.service.CampanhaEventos;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.CorteDeTexto;
import br.com.grimorio.service.Idioma;
import br.com.grimorio.service.social.CanalDiscordService.Recado;
import br.com.grimorio.service.social.Notificador.Situacao;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AgendaService {
    private static final Logger log = LoggerFactory.getLogger(AgendaService.class);
    private static final Set<String> RESPOSTAS = Set.of("vou", "talvez", "nao");
    private static final String NA_CAMPANHA = "/#/c/";
    private static final int MAX_POR_CAMPANHA = 300;
    private static final int PASSADOS = 6;
    private static final Duration OUTRA_HORA = Duration.ofHours(2);
    private static final Duration LONGE = Duration.ofDays(730);
    private static final Duration OLHA_ATE = Duration.ofDays(3);
    private static final Duration OLHA_DE_NOVO = Duration.ofDays(1);
    private static final Duration DEPOIS_DE_FALHA = Duration.ofMinutes(5);

    private final EncontroRepo encontros;
    private final PresencaRepo presencas;
    private final MembroRepo membros;
    private final UsuarioRepo usuarios;
    private final CampanhaRepo campanhas;
    private final CampanhaService camp;
    private final CampanhaEventos eventos;
    private final Notificador notificador;
    private final CanalDiscordService discord;
    private final TransactionTemplate tx;
    private ScheduledExecutorService relogio;
    private ScheduledFuture<?> marcado;

    public AgendaService(EncontroRepo encontros, PresencaRepo presencas, MembroRepo membros, UsuarioRepo usuarios, // NOSONAR
                         CampanhaRepo campanhas, CampanhaService camp, CampanhaEventos eventos, Notificador notificador,
                         CanalDiscordService discord, TransactionTemplate tx) {
        this.encontros = encontros;
        this.presencas = presencas;
        this.membros = membros;
        this.usuarios = usuarios;
        this.campanhas = campanhas;
        this.camp = camp;
        this.eventos = eventos;
        this.notificador = notificador;
        this.discord = discord;
        this.tx = tx;
    }

    public record Pedido(String titulo, String quando, Integer minutos, String nota, String sessaoId) { }

    // ---------- ler ----------

    public List<Map<String, Object>> daCampanha(Long cid, Long uid) {
        camp.exigeMembro(cid, uid);
        Instant agora = Instant.now();
        List<Encontro> todos = encontros.findByCampanhaIdOrderByQuandoAsc(cid);
        List<Encontro> foram = todos.stream().filter(e -> e.fim().isBefore(agora)).toList();
        List<Encontro> lista = new ArrayList<>(foram.subList(Math.max(0, foram.size() - PASSADOS), foram.size()));
        todos.stream().filter(e -> !e.fim().isBefore(agora)).forEach(lista::add);
        return monta(cid, uid, lista);
    }

    private List<Map<String, Object>> monta(Long cid, Long uid, List<Encontro> lista) {
        if (lista.isEmpty()) return List.of();
        List<Membro> mesa = membros.findByCampanhaIdOrderByPapelAscIdAsc(cid);
        Map<Long, Usuario> gente = usuarios.findAllById(mesa.stream().map(Membro::getUsuarioId).toList()).stream()
                .collect(Collectors.toMap(Usuario::getId, Function.identity()));
        Map<Long, List<Presenca>> por = presencas.findByEncontroIdIn(lista.stream().map(Encontro::getId).toList()).stream()
                .collect(Collectors.groupingBy(Presenca::getEncontroId));
        boolean mestra = mesa.stream().anyMatch(x -> Objects.equals(x.getUsuarioId(), uid) && x.getPapel() == Papel.MESTRE);
        List<Map<String, Object>> out = new ArrayList<>();
        for (Encontro e : lista) {
            Map<Long, String> ditas = por.getOrDefault(e.getId(), List.of()).stream()
                    .collect(Collectors.toMap(Presenca::getUsuarioId, Presenca::getResposta));
            Map<String, Object> m = resumo(e, mestra);
            m.put("minha", ditas.getOrDefault(uid, ""));
            m.put("pessoas", mesa.stream().filter(x -> gente.containsKey(x.getUsuarioId())).map(x -> {
                Usuario u = gente.get(x.getUsuarioId());
                Map<String, Object> p = PerfilService.cartao(u);
                p.put("mestre", x.getPapel() == Papel.MESTRE);
                p.put("resposta", ditas.getOrDefault(u.getId(), ""));
                return p;
            }).toList());
            out.add(m);
        }
        return out;
    }

    private static Map<String, Object> resumo(Encontro e, boolean mestra) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("campanhaId", e.getCampanhaId());
        m.put("titulo", e.getTitulo());
        m.put("quando", e.getQuando().toString());
        m.put("minutos", e.getMinutos());
        m.put("nota", e.getNota() == null ? "" : e.getNota());
        m.put("sessaoId", !mestra || e.getSessaoId() == null ? "" : e.getSessaoId());
        m.put("passou", e.fim().isBefore(Instant.now()));
        return m;
    }

    public List<Map<String, Object>> proximosDe(Long uid) {
        Map<Long, Papel> minhas = membros.findByUsuarioId(uid).stream().collect(Collectors.toMap(Membro::getCampanhaId, Membro::getPapel));
        if (minhas.isEmpty()) return List.of();
        Map<Long, Campanha> por = campanhas.findAllById(minhas.keySet()).stream().filter(c -> !c.isArquivada())
                .collect(Collectors.toMap(Campanha::getId, Function.identity()));
        Instant agora = Instant.now();
        List<Encontro> lista = encontros.findByCampanhaIdInAndQuandoAfterOrderByQuandoAsc(por.keySet(), agora.minus(Duration.ofHours(12)))
                .stream().filter(e -> !e.fim().isBefore(agora)).toList();
        Map<Long, String> ditas = presencas.findByEncontroIdIn(lista.stream().map(Encontro::getId).toList()).stream()
                .filter(p -> Objects.equals(p.getUsuarioId(), uid))
                .collect(Collectors.toMap(Presenca::getEncontroId, Presenca::getResposta));
        return lista.stream().map(e -> {
            boolean mestra = minhas.get(e.getCampanhaId()) == Papel.MESTRE;
            Map<String, Object> m = resumo(e, mestra);
            m.put("campanha", por.get(e.getCampanhaId()).getNome());
            m.put("minha", ditas.getOrDefault(e.getId(), ""));
            m.put("mestre", mestra);
            return m;
        }).toList();
    }

    // ---------- marcar ----------

    public Long marcar(Long cid, Long uid, Pedido p) {
        camp.exigeMestre(cid, uid);
        if (encontros.countByCampanhaId(cid) >= MAX_POR_CAMPANHA) throw new IllegalArgumentException("encontros demais nesta campanha");
        Encontro e = new Encontro();
        e.setCampanhaId(cid);
        preenche(e, p);
        encontros.save(e);
        marca(Duration.ZERO);
        anuncia(cid, uid, e, Situacao.MARCADA);
        return e.getId();
    }

    public void mudar(Long cid, Long uid, Long id, Pedido p) {
        camp.exigeMestre(cid, uid);
        Encontro remarcado = tx.execute(_ -> {
            Encontro e = doMestre(cid, id);
            Instant antes = e.getQuando();
            preenche(e, p);
            e.setVersao(e.getVersao() + 1);
            encontros.save(e);
            if (Duration.between(antes, e.getQuando()).abs().compareTo(OUTRA_HORA) >= 0) presencas.deleteByEncontroIdIn(List.of(id));
            return antes.equals(e.getQuando()) ? null : e;
        });
        marca(Duration.ZERO);
        if (remarcado == null) eventos.agendaMudou(cid);
        else anuncia(cid, uid, remarcado, Situacao.REMARCADA);
    }

    public void desmarcar(Long cid, Long uid, Long id) {
        camp.exigeMestre(cid, uid);
        Encontro e = doMestre(cid, id);
        boolean vinha = e.getQuando().isAfter(Instant.now());
        tx.executeWithoutResult(_ -> {
            presencas.deleteByEncontroIdIn(List.of(id));
            encontros.deleteById(id);
        });
        if (vinha) anuncia(cid, uid, e, Situacao.DESMARCADA);
        else eventos.agendaMudou(cid);
    }

    private void preenche(Encontro e, Pedido p) {
        String t = p.titulo() == null ? "" : p.titulo().strip();
        if (t.isEmpty()) throw new IllegalArgumentException("dê um nome ao encontro");
        e.setTitulo(CorteDeTexto.corta(t, 120));
        e.setNota(p.nota() == null || p.nota().isBlank() ? null : CorteDeTexto.corta(p.nota().strip(), 500));
        e.setSessaoId(p.sessaoId() == null || !p.sessaoId().matches("[\\w-]{1,60}") ? null : p.sessaoId());
        e.setMinutos(p.minutos() == null ? 240 : Math.clamp(p.minutos(), 15, 1440));
        Instant q = instante(p.quando());
        if (e.getQuando() == null || !e.getQuando().equals(q)) {
            if (q.isBefore(Instant.now())) throw new IllegalArgumentException("escolha uma data que ainda vai chegar");
            e.marca(q);
        }
    }

    private static Instant instante(String s) {
        Instant q;
        try {
            q = Instant.parse(s == null ? "" : s);
        } catch (java.time.format.DateTimeParseException _) {
            throw new IllegalArgumentException("escolha o dia e a hora");
        }
        if (q.isAfter(Instant.now().plus(LONGE))) throw new IllegalArgumentException("essa data está longe demais");
        return q;
    }

    private Encontro doMestre(Long cid, Long id) {
        return encontros.findById(id).filter(e -> Objects.equals(e.getCampanhaId(), cid)).orElseThrow(PerfilService.NaoAchado::new);
    }

    // ---------- quem vai ----------

    public void responder(Long cid, Long uid, Long id, String resposta) {
        camp.exigeMembro(cid, uid);
        Encontro e = doMestre(cid, id);
        if (e.fim().isBefore(Instant.now())) throw new IllegalArgumentException("esse encontro já passou");
        if (resposta == null || resposta.isBlank()) presencas.findByEncontroIdAndUsuarioId(id, uid).ifPresent(presencas::delete);
        else {
            if (!RESPOSTAS.contains(resposta)) throw new IllegalArgumentException("resposta desconhecida");
            try {
                guardaResposta(uid, id, resposta);
            } catch (DataIntegrityViolationException _) {
                guardaResposta(uid, id, resposta);
            }
        }
        eventos.agendaMudou(cid);
    }

    private void guardaResposta(Long uid, Long id, String resposta) {
        Presenca p = presencas.findByEncontroIdAndUsuarioId(id, uid).orElseGet(() -> new Presenca(id, uid));
        p.responde(resposta);
        presencas.save(p);
    }

    @Transactional
    public void apagaDaCampanha(Long cid) {
        List<Long> ids = encontros.findByCampanhaIdOrderByQuandoAsc(cid).stream().map(Encontro::getId).toList();
        if (!ids.isEmpty()) presencas.deleteByEncontroIdIn(ids);
        encontros.deleteByCampanhaId(cid);
        discord.desligar(cid);
    }

    @Transactional
    public void apagaDe(Long uid) {
        presencas.deleteByUsuarioId(uid);
    }

    // ---------- avisar ----------

    private void anuncia(Long cid, Long autor, Encontro e, Situacao que) {
        eventos.agendaMudou(cid);
        Campanha c = camp.porId(cid);
        String link = NA_CAMPANHA + cid;
        for (Membro m : membros.findByCampanhaIdOrderByPapelAscIdAsc(cid))
            if (!Objects.equals(m.getUsuarioId(), autor))
                notificador.sessao(m.getUsuarioId(), c, e, que, link);
        Idioma i = usuarios.findById(autor).map(u -> Idioma.de(u.getIdioma())).orElse(Idioma.PT);
        discord.avisar(c, CanalDiscordService.AGENDA, new Recado(que.diz(i, CanalDiscordService.limpo(e.getTitulo())),
                que == Situacao.DESMARCADA ? i.diz("Seria em {0}.", noDiscord(e)) : noDiscord(e) + nota(e), link,
                que == Situacao.DESMARCADA ? null : i.diz("Responda no Grimório se você vai.")));
    }

    private static String nota(Encontro e) {
        return e.getNota() == null ? "" : "\n\n" + CanalDiscordService.limpo(e.getNota());
    }

    private static String noDiscord(Encontro e) {
        long s = e.getQuando().getEpochSecond();
        return "<t:" + s + ":F> (<t:" + s + ":R>)";
    }

    @EventListener(ApplicationReadyEvent.class)
    void ligaRelogio() {
        relogio = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "agenda-lembretes");
            t.setDaemon(true);
            return t;
        });
        marca(Duration.ofSeconds(20));
    }

    private synchronized void marca(Duration daqui) {
        if (relogio == null || relogio.isShutdown()) return;
        if (marcado != null) marcado.cancel(false);
        marcado = relogio.schedule(this::toca, Math.max(1000, daqui.toMillis()), TimeUnit.MILLISECONDS);
    }

    private void toca() {
        Duration daqui = DEPOIS_DE_FALHA;
        try {
            daqui = Duration.between(Instant.now(), lembra());
        } catch (RuntimeException e) {
            log.warn("Lembretes da agenda falharam: {}", e.toString());
        }
        marca(daqui);
    }

    @PreDestroy
    void paraRelogio() {
        if (relogio != null) relogio.shutdownNow();
    }

    Instant lembra() {
        Instant agora = Instant.now();
        Instant proximo = agora.plus(OLHA_DE_NOVO);
        for (Encontro e : encontros.findByQuandoBetweenAndAvisoDiaFalse(agora, agora.plus(OLHA_ATE))) {
            Instant falta = e.horaDoAvisoDia();
            if (!agora.isBefore(falta)) lembra(e.getId());
            else if (falta.isBefore(proximo)) proximo = falta;
        }
        return proximo;
    }

    private void lembra(Long id) {
        Encontro e = tx.execute(s -> encontros.findById(id).map(x -> {
            x.setAvisoDia(true);
            return encontros.save(x);
        }).orElse(null));
        if (e == null) return;
        Campanha c = campanhas.findById(e.getCampanhaId()).filter(x -> !x.isArquivada()).orElse(null);
        if (c == null) return;
        String link = NA_CAMPANHA + c.getId();
        Set<Long> fora = presencas.findByEncontroIdIn(List.of(id)).stream()
                .filter(p -> "nao".equals(p.getResposta())).map(Presenca::getUsuarioId).collect(Collectors.toSet());
        List<Membro> mesa = membros.findByCampanhaIdOrderByPapelAscIdAsc(c.getId());
        for (Membro m : mesa)
            if (!fora.contains(m.getUsuarioId()))
                notificador.sessao(m.getUsuarioId(), c, e, Situacao.DIA, link);
        Idioma i = mesa.stream().filter(m -> m.getPapel() == Papel.MESTRE).findFirst().flatMap(m -> usuarios.findById(m.getUsuarioId()))
                .map(u -> Idioma.de(u.getIdioma())).orElse(Idioma.PT);
        discord.avisar(c, CanalDiscordService.LEMBRETE, new Recado(Situacao.DIA.diz(i, CanalDiscordService.limpo(e.getTitulo())),
                noDiscord(e) + nota(e), link, null));
    }

    // ---------- calendario ----------

    public String ics(Long cid, Long uid, Long id, String base) {
        camp.exigeMembro(cid, uid);
        Encontro e = doMestre(cid, id);
        DateTimeFormatter f = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(java.time.ZoneOffset.UTC);
        String nome = camp.porId(cid).getNome();
        List<String> l = new ArrayList<>(List.of("BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Grimorio//Agenda//PT", "METHOD:PUBLISH",
                "BEGIN:VEVENT", "UID:encontro-" + id + "@grimorio", "SEQUENCE:" + e.getVersao(),
                "DTSTAMP:" + f.format(Instant.now()), "DTSTART:" + f.format(e.getQuando()), "DTEND:" + f.format(e.fim()),
                "SUMMARY:" + doIcs(e.getTitulo() + " · " + nome)));
        String link = base == null || base.isEmpty() ? "" : base + NA_CAMPANHA + cid;
        String desc = (e.getNota() == null ? "" : e.getNota() + "\n\n") + link;
        if (!desc.isBlank()) l.add("DESCRIPTION:" + doIcs(desc.strip()));
        if (!link.isEmpty()) l.add("URL:" + link);
        for (String antes : List.of("-P1D", "-PT1H"))
            l.addAll(List.of("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + doIcs(e.getTitulo()), "TRIGGER:" + antes, "END:VALARM"));
        l.addAll(List.of("END:VEVENT", "END:VCALENDAR"));
        return l.stream().map(AgendaService::dobra).collect(Collectors.joining("\r\n", "", "\r\n"));
    }

    static String doIcs(String s) {
        return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\r", "").replace("\n", "\\n");
    }

    static String dobra(String linha) {
        StringBuilder b = new StringBuilder();
        int bytes = 0;
        for (int cp : linha.codePoints().toArray()) {
            String c = Character.toString(cp);
            int n = c.getBytes(java.nio.charset.StandardCharsets.UTF_8).length;
            if (bytes + n > 73) {
                b.append("\r\n ");
                bytes = 1;
            }
            b.append(c);
            bytes += n;
        }
        return b.toString();
    }
}
