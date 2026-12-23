package br.com.grimorio.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

public final class UltimaSessao {
    private static final ObjectMapper JSON = JsonMapper.builder().build();
    private static final int MAX_TITULO = 120;
    private static final String NUMERO = "numero";
    private static final String TITULO = "titulo";

    private UltimaSessao() { }

    public static String doGuia(String conteudo) {
        JsonNode raiz = le(conteudo);
        if (raiz == null) return "";
        String rotulo = raiz.path("campanha").path("vocab").path("sessao").asString("");
        JsonNode ultima = null;
        JsonNode proxima = null;
        for (JsonNode s : raiz.path("sessoes")) {
            boolean encerrada = "encerrada".equals(s.path("status").asString(""));
            if (encerrada && (ultima == null || s.path(NUMERO).asInt() >= ultima.path(NUMERO).asInt())) ultima = s;
            if (!encerrada && proxima == null) proxima = s;
        }
        if (ultima != null) return monta("ultima", rotulo, ultima.path(NUMERO).asInt(), ultima.path(TITULO).asString(""));
        if (proxima != null) return monta("proxima", rotulo, proxima.path(NUMERO).asInt(), proxima.path(TITULO).asString(""));
        return "";
    }

    public static String daMesa(String conteudo) {
        JsonNode raiz = le(conteudo);
        if (raiz == null) return "";
        String rotulo = raiz.path("vocab").path("sessao").asString("");
        JsonNode ultima = null;
        for (JsonNode r : raiz.path("resumos")) {
            if (ultima == null || r.path("n").asInt() >= ultima.path("n").asInt()) ultima = r;
        }
        return ultima == null ? "" : monta("ultima", rotulo, ultima.path("n").asInt(), ultima.path(TITULO).asString(""));
    }

    private static JsonNode le(String conteudo) {
        if (conteudo == null || conteudo.isBlank()) return null;
        try {
            JsonNode n = JSON.readTree(conteudo);
            return n != null && n.isObject() ? n : null;
        } catch (RuntimeException _) {
            return null;
        }
    }

    private static String monta(String tipo, String rotulo, int n, String titulo) {
        ObjectNode o = JSON.createObjectNode();
        o.put("tipo", tipo);
        o.put("rotulo", corta(rotulo, 40));
        o.put("n", n);
        o.put(TITULO, corta(titulo, MAX_TITULO));
        return JSON.writeValueAsString(o);
    }

    private static String corta(String s, int max) {
        String t = s == null ? "" : s.strip();
        return CorteDeTexto.comReticencias(t, max);
    }
}
