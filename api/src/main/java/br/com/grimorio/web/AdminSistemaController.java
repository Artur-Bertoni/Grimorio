package br.com.grimorio.web;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.ChamadoRepo;
import br.com.grimorio.service.CanalSse;
import br.com.grimorio.service.ConfigService;
import br.com.grimorio.service.IaService;
import br.com.grimorio.service.ModeloService;
import br.com.grimorio.service.SuporteService;
import br.com.grimorio.service.UsuarioService;
import br.com.grimorio.service.media.ArmazenamentoMidia;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.lang.management.ManagementFactory;
import java.nio.file.Paths;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/admin")
public class AdminSistemaController {
    public static final String LIMITE_COFRE = "cofre.limiteGb";

    private final UsuarioService usuarios;
    private final CampanhaRepo campanhas;
    private final ArmazenamentoMidia midia;
    private final ChamadoRepo chamados;
    private final DataSource banco;
    private final AppProps props;
    private final ModeloService modelos;
    private final List<CanalSse> canais;
    private final IaService ia;
    private final SuporteService suporte;
    private final ConfigService config;

    public AdminSistemaController(UsuarioService usuarios, CampanhaRepo campanhas, ArmazenamentoMidia midia, // NOSONAR
                                  ChamadoRepo chamados, DataSource banco, AppProps props, ModeloService modelos,
                                  List<CanalSse> canais, IaService ia, SuporteService suporte, ConfigService config) {
        this.config = config;
        this.canais = canais;
        this.ia = ia;
        this.suporte = suporte;
        this.modelos = modelos;
        this.usuarios = usuarios;
        this.campanhas = campanhas;
        this.midia = midia;
        this.chamados = chamados;
        this.banco = banco;
        this.props = props;
    }

    @GetMapping("/sistema")
    public Map<String, Object> sistema() throws java.io.IOException {
        Map<Long, String> nomes = new HashMap<>();
        campanhas.findAll().forEach(c -> nomes.put(c.getId(), c.getNome()));
        Map<String, Object> m = new LinkedHashMap<>();
        Map<String, Object> a = new LinkedHashMap<>(midia.estadoArmazenamento(nomes));
        Map<String, Long> mod = modelos.estadoNoCofre();
        a.put("modelos", mod.get("bytes"));
        a.put("usado", ((Number) a.get("usado")).longValue() + mod.get("bytes"));
        a.put("pendentes", ((Number) a.get("pendentes")).longValue() + mod.get("pendentes"));
        a.put("noVolume", ((Number) a.get("noVolume")).longValue() + mod.get("noVolume"));
        a.put("limite", limiteDoCofre());
        m.put("armazenamento", a);
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("banco", nomeDoBanco());
        s.put("volumeDir", Paths.get(props.getMidiaDir()).toAbsolutePath().normalize().toString());
        s.put("java", System.getProperty("java.version"));
        Runtime rt = Runtime.getRuntime();
        s.put("memoriaUsada", rt.totalMemory() - rt.freeMemory());
        s.put("memoriaMax", rt.maxMemory());
        s.put("noArDesde", ManagementFactory.getRuntimeMXBean().getStartTime());
        s.put("contas", usuarios.quantos());
        s.put("campanhas", nomes.size());
        s.put("suporteNaoEnviado", chamados.countByEnviadoFalse());
        s.put("suporteAberto", chamados.countByResolvidoFalse());
        s.put("conectados", conectados());
        s.put("urlPublica", props.urlPublicaResolvida());
        s.put("iaConfigurada", ia.configurada());
        s.put("emailConfigurado", suporte.envioConfigurado());
        m.put("sistema", s);
        m.put("deploy", deploy());
        return m;
    }

    private long limiteDoCofre() {
        try {
            double gb = Double.parseDouble(config.get(LIMITE_COFRE, "0").replace(',', '.'));
            return gb > 0 ? (long) (gb * 1024 * 1024 * 1024) : 0;
        } catch (NumberFormatException _) {
            return 0;
        }
    }

    private int conectados() {
        Set<Long> uids = new HashSet<>();
        for (CanalSse c : canais) c.conectados().values().forEach(uids::addAll);
        return uids.size();
    }

    private static Map<String, Object> deploy() {
        Map<String, Object> d = new LinkedHashMap<>();
        for (String[] k : new String[][]{{"servico", "RAILWAY_SERVICE_NAME"}, {"ambiente", "RAILWAY_ENVIRONMENT_NAME"},
                {"commit", "RAILWAY_GIT_COMMIT_SHA"}, {"mensagem", "RAILWAY_GIT_COMMIT_MESSAGE"},
                {"ramo", "RAILWAY_GIT_BRANCH"}, {"id", "RAILWAY_DEPLOYMENT_ID"},
                {"privado", "RAILWAY_PRIVATE_DOMAIN"}}) {
            String v = System.getenv(k[1]);
            if (v != null && !v.isBlank()) d.put(k[0], v.trim());
        }
        return d;
    }

    private String nomeDoBanco() {
        try (var c = banco.getConnection()) {
            var md = c.getMetaData();
            return md.getDatabaseProductName() + " " + md.getDatabaseProductVersion().split(" ")[0];
        } catch (SQLException e) {
            return "indisponível (" + e.getMessage() + ")";
        }
    }

    @PostMapping("/armazenamento/migrar")
    public Map<String, Object> migrar() throws java.io.IOException {
        Map<String, Object> r = new LinkedHashMap<>(midia.migrarParaCofre());
        r.put("modelos", modelos.migrarParaCofre());
        return r;
    }

    @PostMapping("/armazenamento/liberar")
    public Map<String, Object> liberar() throws java.io.IOException {
        return Map.of("liberado", midia.liberarVolume() + modelos.liberarVolume());
    }
}
