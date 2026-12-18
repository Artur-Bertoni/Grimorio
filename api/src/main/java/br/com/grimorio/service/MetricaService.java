package br.com.grimorio.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import br.com.grimorio.model.Metrica;
import br.com.grimorio.repo.MetricaRepo;

@Service
public class MetricaService {
    public static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final String PESSOAS = "pessoas";
    private static final Pattern EVENTO = Pattern.compile("[a-z0-9:_-]{1,60}");
    private static final Set<String> PAGINAS_DO_SITE = Set.of("inicio", "sobre", "apoie", "guias", "guia", "novidades", "privacidade", "termos", "login");
    private final MetricaRepo repo;

    public MetricaService(MetricaRepo repo) {
        this.repo = repo;
    }

    public void contar(String evento, boolean primeiraDoDia) {
        String e = evento == null ? "" : evento.trim().toLowerCase();
        if (!EVENTO.matcher(e).matches() || PESSOAS.equals(e)) throw new IllegalArgumentException("evento inválido");
        somar(e);
        if (primeiraDoDia) somar(PESSOAS);
    }

    public void contarVisita(String pagina, boolean primeiraDoDia) {
        String p = pagina == null ? "" : pagina.trim().toLowerCase();
        if (!PAGINAS_DO_SITE.contains(p)) throw new IllegalArgumentException("página inválida");
        contar("site:" + p, primeiraDoDia);
    }

    private void somar(String e) {
        LocalDate hoje = LocalDate.now(FUSO);
        Metrica m = repo.findByDiaAndEvento(hoje, e).orElseGet(() -> {
            Metrica n = new Metrica();
            n.setDia(hoje);
            n.setEvento(e);
            return n;
        });
        m.setTotal(m.getTotal() + 1);
        try {
            repo.saveAndFlush(m);
        } catch (DataIntegrityViolationException corrida) {
            /* ignorado */
        }
    }

    public Map<String, Object> resumo(int dias) {
        int d = Math.max(1, Math.min(dias, 365));
        LocalDate inicio = LocalDate.now(FUSO).minusDays(d - 1L);
        Optional<LocalDate> primeiro = repo.findFirstByEventoOrderByDiaAsc(PESSOAS).map(Metrica::getDia);
        LocalDate desde = primeiro.filter(inicio::isBefore).orElse(inicio);
        boolean porPessoa = primeiro.isPresent();
        Map<String, Long> porEvento = new TreeMap<>();
        Map<String, Long> porDia = new TreeMap<>();
        for (Metrica m : repo.findByDiaGreaterThanEqualOrderByDiaAsc(desde)) {
            if (PESSOAS.equals(m.getEvento())) porDia.merge(m.getDia().toString(), m.getTotal(), Long::sum);
            else {
                porEvento.merge(m.getEvento(), m.getTotal(), Long::sum);
                if (!porPessoa) porDia.merge(m.getDia().toString(), m.getTotal(), Long::sum);
            }
        }
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("dias", d);
        r.put("desde", desde.toString());
        r.put("hoje", LocalDate.now(FUSO).toString());
        r.put("porEvento", porEvento);
        r.put("porDia", porDia);
        return r;
    }
}
