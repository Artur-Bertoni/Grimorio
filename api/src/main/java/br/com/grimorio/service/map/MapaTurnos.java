package br.com.grimorio.service.map;

import br.com.grimorio.service.ConfigService;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class MapaTurnos {
    public record Turno(boolean ativo, int rodada, String vez, Set<String> ids) {
        public static final Turno PARADO = new Turno(false, 0, "", Set.of());
    }

    private static final String CHAVE = "mapa.turno.c";
    private static final String K_ATIVO = "ativo";
    private static final String K_RODADA = "rodada";
    private static final String K_VEZ = "vez";
    private static final String K_IDS = "ids";

    private final ConfigService config;
    private final ObjectMapper om = JsonMapper.builder().build();
    private final Map<Long, Turno> cache = new ConcurrentHashMap<>();

    public MapaTurnos(ConfigService config) {
        this.config = config;
    }

    static String id(String s) {
        return s == null ? "" : s.trim();
    }

    public Turno de(long cid) {
        return cache.computeIfAbsent(cid, this::le);
    }

    private Turno le(long cid) {
        String json = config.get(CHAVE + cid, "");
        if (json.isBlank()) return Turno.PARADO;
        try {
            JsonNode n = om.readTree(json);
            Set<String> ids = new LinkedHashSet<>();
            for (JsonNode x : n.path(K_IDS)) ids.add(x.asString(""));
            return new Turno(n.path(K_ATIVO).asBoolean(false), n.path(K_RODADA).asInt(0), n.path(K_VEZ).asString(""), ids);
        } catch (JacksonException _) {
            return Turno.PARADO;
        }
    }

    public void grava(long cid, Turno t) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put(K_ATIVO, t.ativo());
        m.put(K_RODADA, t.rodada());
        m.put(K_VEZ, t.vez());
        m.put(K_IDS, List.copyOf(t.ids()));
        config.set(CHAVE + cid, om.writeValueAsString(m));
        cache.put(cid, t);
    }

    public void apaga(long cid) {
        config.apaga(CHAVE + cid);
        cache.remove(cid);
    }

    public boolean espera(long cid, String elencoId) {
        Turno t = de(cid);
        String n = id(elencoId);
        return t.ativo() && !n.isEmpty() && t.ids().contains(n) && !n.equals(t.vez());
    }

    public boolean daVez(long cid, String elencoId) {
        Turno t = de(cid);
        String n = id(elencoId);
        return t.ativo() && !n.isEmpty() && n.equals(t.vez());
    }
}
