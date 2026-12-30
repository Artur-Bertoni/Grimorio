package br.com.grimorio.service.social;

import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Documento;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.DocumentoRepo;
import br.com.grimorio.service.CorteDeTexto;
import br.com.grimorio.service.DocumentoService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PaginaPublicaService {
    private static final int MAX_RESUMOS = 30;
    private static final int MAX_TEXTO = 4000;
    private static final int MAX_DESCRICAO = 155;

    private final DescobrirService descobrir;
    private final CampanhaRepo campanhas;
    private final DocumentoRepo documentos;
    private final ObjectMapper om = JsonMapper.builder().build();

    public PaginaPublicaService(DescobrirService descobrir, CampanhaRepo campanhas, DocumentoRepo documentos) {
        this.descobrir = descobrir;
        this.campanhas = campanhas;
        this.documentos = documentos;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> pagina(Long cid) {
        Map<String, Object> m = new LinkedHashMap<>();
        Campanha c = campanhas.findById(cid).filter(Campanha::isPublica).orElse(null);
        if (c == null) return Map.of("existe", false);
        Map<String, Object> cartao;
        try {
            cartao = descobrir.detalhePublico(cid);
        } catch (PerfilService.NaoAchado _) {
            return Map.of("existe", false);
        }
        m.put("existe", true);
        m.putAll(cartao);
        m.remove("mestre");
        m.remove("situacao");
        m.remove("convidado");
        m.remove("aberta");
        String resumo = String.valueOf(cartao.get("resumo"));
        m.put("descricao", CorteDeTexto.comReticencias(resumo.replaceAll("\\s+", " ").strip(), MAX_DESCRICAO));
        m.put("paragrafos", paragrafos(resumo));
        m.put("sessoes", c.isPublicaResumos() ? resumos(cid) : List.of());
        return m;
    }

    private static List<String> paragrafos(String s) {
        return s.lines().map(String::strip).filter(l -> !l.isEmpty()).toList();
    }

    private List<Map<String, Object>> resumos(Long cid) {
        String mesa = documentos.findByCampanhaIdAndChave(cid, DocumentoService.MESA).map(Documento::getConteudo).orElse("");
        JsonNode raiz;
        try {
            raiz = om.readTree(mesa.isBlank() ? "{}" : mesa);
        } catch (RuntimeException _) {
            return List.of();
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (JsonNode r : raiz.path("resumos")) {
            String texto = CorteDeTexto.comReticencias(r.path("texto").asString("").strip(), MAX_TEXTO);
            if (texto.isEmpty()) continue;
            Map<String, Object> x = new LinkedHashMap<>();
            x.put("n", String.valueOf(r.path("n").asInt()));
            x.put("titulo", CorteDeTexto.corta(r.path("titulo").asString("").strip(), 160));
            x.put("paragrafos", paragrafos(texto));
            out.add(x);
        }
        return out.size() <= MAX_RESUMOS ? out : out.subList(out.size() - MAX_RESUMOS, out.size());
    }
}
