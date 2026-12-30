package br.com.grimorio.web;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.security.Freio;
import br.com.grimorio.service.CampanhaService;
import br.com.grimorio.service.Idioma;
import br.com.grimorio.service.social.AgendaService;
import br.com.grimorio.service.social.CanalDiscordService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AgendaController {
    private static final Map<String, Object> OK = Map.of("ok", true);
    private static final Duration HORA = Duration.ofHours(1);

    private final AgendaService agenda;
    private final CanalDiscordService discord;
    private final CampanhaService camp;
    private final Atual atual;
    private final Freio freio;
    private final AppProps props;

    public AgendaController(AgendaService agenda, CanalDiscordService discord, CampanhaService camp, Atual atual, Freio freio,
                            AppProps props) {
        this.agenda = agenda;
        this.discord = discord;
        this.camp = camp;
        this.atual = atual;
        this.freio = freio;
        this.props = props;
    }

    // ---------- agenda ----------

    @GetMapping("/eu/agenda")
    public List<Map<String, Object>> minha() {
        return agenda.proximosDe(atual.id());
    }

    @GetMapping("/c/{cid}/agenda")
    public List<Map<String, Object>> daCampanha(@PathVariable Long cid) {
        return agenda.daCampanha(cid, atual.id());
    }

    @PostMapping("/c/{cid}/agenda")
    public ResponseEntity<Object> marcar(@PathVariable Long cid, @RequestBody AgendaService.Pedido p) {
        camp.exigeMestre(cid, atual.id());
        ResponseEntity<Object> r = freio.recusaSeExcedeu("agenda:" + atual.id(), 40, HORA);
        return r != null ? r : ResponseEntity.ok(Map.of("id", agenda.marcar(cid, atual.id(), p)));
    }

    @PutMapping("/c/{cid}/agenda/{id}")
    public ResponseEntity<Object> mudar(@PathVariable Long cid, @PathVariable Long id, @RequestBody AgendaService.Pedido p) {
        camp.exigeMestre(cid, atual.id());
        ResponseEntity<Object> r = freio.recusaSeExcedeu("agenda:" + atual.id(), 40, HORA);
        if (r != null) return r;
        agenda.mudar(cid, atual.id(), id, p);
        return ResponseEntity.ok(OK);
    }

    @DeleteMapping("/c/{cid}/agenda/{id}")
    public Map<String, Object> desmarcar(@PathVariable Long cid, @PathVariable Long id) {
        agenda.desmarcar(cid, atual.id(), id);
        return OK;
    }

    @PutMapping("/c/{cid}/agenda/{id}/presenca")
    public Map<String, Object> responder(@PathVariable Long cid, @PathVariable Long id, @RequestBody Map<String, String> c) {
        agenda.responder(cid, atual.id(), id, c.get("resposta"));
        return OK;
    }

    @GetMapping("/c/{cid}/agenda/{id}/sessao.ics")
    public ResponseEntity<byte[]> ics(@PathVariable Long cid, @PathVariable Long id) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/calendar;charset=utf-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().filename("sessao.ics").build().toString())
                .body(agenda.ics(cid, atual.id(), id, props.urlPublicaResolvida()).getBytes(StandardCharsets.UTF_8));
    }

    // ---------- canal do discord ----------

    public static class CorpoCanal {
        public String endereco;
        public List<String> avisos;
    }

    public static class CorpoResumo {
        public Integer n;
        public String titulo;
        public String texto;
    }

    @GetMapping("/c/{cid}/discord")
    public Map<String, Object> canal(@PathVariable Long cid) {
        camp.exigeMestre(cid, atual.id());
        return discord.ver(cid);
    }

    @PutMapping("/c/{cid}/discord")
    public Map<String, Object> gravarCanal(@PathVariable Long cid, @RequestBody CorpoCanal c) {
        camp.exigeMestre(cid, atual.id());
        discord.gravar(cid, c.endereco, c.avisos);
        return discord.ver(cid);
    }

    @DeleteMapping("/c/{cid}/discord")
    public Map<String, Object> desligarCanal(@PathVariable Long cid) {
        camp.exigeMestre(cid, atual.id());
        discord.desligar(cid);
        return discord.ver(cid);
    }

    @PostMapping("/c/{cid}/discord/teste")
    public ResponseEntity<Object> testarCanal(@PathVariable Long cid) {
        camp.exigeMestre(cid, atual.id());
        ResponseEntity<Object> r = freio.recusaSeExcedeu("discord:" + atual.id(), 10, HORA);
        if (r != null) return r;
        boolean foi = discord.testar(camp.porId(cid), Idioma.de(atual.usuario().getIdioma()));
        return ResponseEntity.ok(Map.of("ok", foi, "canal", discord.ver(cid)));
    }

    @PostMapping("/c/{cid}/discord/resumo")
    public ResponseEntity<Object> mandarResumo(@PathVariable Long cid, @RequestBody CorpoResumo c) {
        camp.exigeMestre(cid, atual.id());
        if (c.texto == null || c.texto.isBlank()) throw new IllegalArgumentException("o resumo está vazio");
        ResponseEntity<Object> r = freio.recusaSeExcedeu("discord:" + atual.id(), 10, HORA);
        if (r != null) return r;
        Idioma i = Idioma.de(atual.usuario().getIdioma());
        String semTitulo = c.n == null ? i.diz("Resumo") : i.diz("Resumo {0}", c.n);
        String titulo = c.titulo == null || c.titulo.isBlank() ? semTitulo : c.titulo.strip();
        discord.avisar(camp.porId(cid), CanalDiscordService.RESUMO,
                new CanalDiscordService.Recado(titulo, CanalDiscordService.limpo(c.texto.strip()), "/#/c/" + cid + "/diario", null));
        return ResponseEntity.ok(OK);
    }
}
