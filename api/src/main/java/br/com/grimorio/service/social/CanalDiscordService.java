package br.com.grimorio.service.social;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.CanalDiscord;
import br.com.grimorio.repo.CanalDiscordRepo;
import br.com.grimorio.service.CorteDeTexto;
import br.com.grimorio.service.Idioma;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class CanalDiscordService {
    private static final Logger log = LoggerFactory.getLogger(CanalDiscordService.class);
    public static final String AGENDA = "agenda";
    public static final String LEMBRETE = "lembrete";
    public static final String RESUMO = "resumo";
    public static final List<String> TIPOS = List.of(AGENDA, LEMBRETE, RESUMO);

    private static final Pattern ENDERECO = Pattern.compile(
            "https://(?:(?:ptb|canary)\\.)?discord(?:app)?\\.com/api/(?:v\\d{1,2}/)?webhooks/(\\d{5,25})/([\\w-]{20,120})/?");
    private static final int DOURADO = 0xC9A227;

    private final CanalDiscordRepo repo;
    private final AppProps props;
    private final ObjectMapper om = JsonMapper.builder().build();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public CanalDiscordService(CanalDiscordRepo repo, AppProps props) {
        this.repo = repo;
        this.props = props;
    }

    public record Recado(String titulo, String texto, String link, String rodape) { }

    // ---------- configurar ----------

    public Map<String, Object> ver(Long cid) {
        Map<String, Object> m = new LinkedHashMap<>();
        CanalDiscord c = repo.findById(cid).orElse(null);
        m.put("ligado", c != null);
        m.put("avisos", c == null ? TIPOS : c.avisos());
        m.put("falha", c == null || c.getFalha() == null ? "" : c.getFalha());
        return m;
    }

    public void gravar(Long cid, String endereco, List<String> avisos) {
        CanalDiscord c = repo.findById(cid).orElseGet(() -> new CanalDiscord(cid));
        if (endereco != null && !endereco.isBlank()) {
            Matcher m = ENDERECO.matcher(endereco.strip());
            if (!m.matches()) throw new IllegalArgumentException("esse não é o endereço de um webhook do Discord");
            c.setEndereco(m.group(1) + "/" + m.group(2));
            c.setFalha(null);
        }
        if (c.getEndereco() == null) throw new IllegalArgumentException("cole o endereço do webhook do canal");
        c.setAvisos(avisos == null ? TIPOS : TIPOS.stream().filter(avisos::contains).toList());
        repo.save(c);
    }

    public void desligar(Long cid) {
        repo.findById(cid).ifPresent(repo::delete);
    }

    // ---------- mandar ----------

    public boolean testar(Campanha c, Idioma i) {
        return repo.findById(c.getId()).map(canal -> envia(canal, c, new Recado(i.diz("O Grimório está aqui"),
                i.diz("Os avisos de **{0}** vão chegar neste canal.", limpo(c.getNome())), null, null))).orElse(false);
    }

    public void avisar(Campanha c, String tipo, Recado r) {
        CanalDiscord canal = repo.findById(c.getId()).orElse(null);
        if (canal == null || !canal.avisos().contains(tipo)) return;
        Thread.ofVirtual().name("canal-discord").start(() -> envia(canal, c, r));
    }

    private boolean envia(CanalDiscord canal, Campanha c, Recado r) {
        String falha = null;
        try {
            HttpResponse<Void> resp = http.send(HttpRequest.newBuilder(URI.create(
                            EntradaExterna.semBarraNoFim(props.getDiscordUrl()) + "/api/webhooks/" + canal.getEndereco()))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(corpo(c, r))).build(), HttpResponse.BodyHandlers.discarding());
            if (resp.statusCode() == 404 || resp.statusCode() == 401) falha = "O Discord não achou mais esse webhook.";
            else if (resp.statusCode() >= 300) falha = "O Discord recusou o último aviso (" + resp.statusCode() + ").";
        } catch (IOException e) {
            log.warn("Aviso ao Discord da campanha {} nao saiu: {}", c.getId(), e.toString());
            falha = "Não consegui falar com o Discord no último aviso.";
        } catch (InterruptedException _) {
            Thread.currentThread().interrupt();
            return false;
        }
        guardaFalha(canal.getCampanhaId(), falha);
        return falha == null;
    }

    private void guardaFalha(Long cid, String falha) {
        repo.findById(cid).filter(x -> !java.util.Objects.equals(x.getFalha(), falha)).ifPresent(x -> {
            x.setFalha(falha);
            repo.save(x);
        });
    }

    private String corpo(Campanha c, Recado r) {
        String base = props.urlPublicaResolvida();
        ObjectNode raiz = om.createObjectNode();
        raiz.put("username", "Grimório");
        if (!base.isEmpty()) raiz.put("avatar_url", base + "/images/icon-192.png");
        raiz.putObject("allowed_mentions").putArray("parse");
        ObjectNode e = raiz.putArray("embeds").addObject();
        e.put("title", CorteDeTexto.comReticencias(r.titulo(), 240));
        e.put("description", CorteDeTexto.comReticencias(r.texto(), 3500));
        e.put("color", DOURADO);
        if (r.link() != null && !base.isEmpty()) e.put("url", base + r.link());
        e.putObject("author").put("name", CorteDeTexto.comReticencias(c.getNome(), 200));
        if (r.rodape() != null) e.putObject("footer").put("text", r.rodape());
        return om.writeValueAsString(raiz);
    }

    public static String limpo(String s) {
        return s == null ? "" : s.replaceAll("([*_~`|>\\\\\\[\\]])", "\\\\$1");
    }
}
