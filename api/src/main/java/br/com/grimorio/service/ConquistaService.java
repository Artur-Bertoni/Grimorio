package br.com.grimorio.service;

import br.com.grimorio.model.Amizade;
import br.com.grimorio.model.ConquistaConta;
import br.com.grimorio.model.Membro;
import br.com.grimorio.model.Papel;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.AmizadeRepo;
import br.com.grimorio.repo.ConquistaContaRepo;
import br.com.grimorio.repo.DocumentoRepo;
import br.com.grimorio.repo.FichaRepo;
import br.com.grimorio.repo.MapaRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.MensagemChatRepo;
import br.com.grimorio.repo.MensagemGrupoRepo;
import br.com.grimorio.repo.RolagemRepo;
import br.com.grimorio.service.social.ContaEventos;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.ToLongFunction;

@Service
public class ConquistaService {
    public static final int MAX_INSIGNIAS = 5;
    public static final int NIVEL_MAXIMO = 3;
    private static final ObjectMapper JSON = JsonMapper.builder().build();
    private static final String ID = "id";
    private static final String NIVEL = "nivel";
    public static final String APOIO = "apoio";
    public static final String ADMIN = "admin";

    public record Conquista(String id, List<Long> limiares, ToLongFunction<Contagem> conta, boolean unica) {
        Conquista(String id, List<Long> limiares, ToLongFunction<Contagem> conta) {
            this(id, limiares, conta, false);
        }

        int nivelDe(long valor) {
            int n = 0;
            for (long l : limiares) if (valor >= l) n++;
            return n;
        }
    }

    public record Contagem(Long uid, List<Long> mestra, List<Long> joga, Usuario conta) { }

    public record Pecas(MembroRepo membros, DocumentoRepo documentos, RolagemRepo rolagens, MapaRepo mapas,
                        FichaRepo fichas, AmizadeRepo amizades, MensagemChatRepo mensagens, MensagemGrupoRepo mensagensDeGrupo) { }

    private final ConquistaContaRepo repo;
    private final Pecas p;
    private final List<Conquista> lista;
    private final ContaEventos eventos;

    public ConquistaService(ConquistaContaRepo repo, MembroRepo membros, DocumentoRepo documentos, // NOSONAR
                            RolagemRepo rolagens, MapaRepo mapas, FichaRepo fichas, AmizadeRepo amizades,
                            MensagemChatRepo mensagens, MensagemGrupoRepo mensagensDeGrupo, ContaEventos eventos) {
        this.repo = repo;
        this.eventos = eventos;
        this.p = new Pecas(membros, documentos, rolagens, mapas, fichas, amizades, mensagens, mensagensDeGrupo);
        this.lista = List.of(
                new Conquista("sessoes", List.of(1L, 10L, 50L), this::sessoesEncerradas),
                new Conquista("mestra", List.of(1L, 3L, 10L), c -> c.mestra().size()),
                new Conquista("joga", List.of(1L, 3L, 10L), c -> c.joga().size()),
                new Conquista("dados", List.of(10L, 100L, 1000L), c -> p.rolagens().countByUsuarioIdAndPedidoFalse(c.uid())),
                new Conquista("mapas", List.of(1L, 5L, 20L), c -> c.mestra().isEmpty() ? 0 : p.mapas().countByCampanhaIdIn(c.mestra())),
                new Conquista("fichas", List.of(1L, 5L, 20L), c -> p.fichas().countByUsuarioId(c.uid())),
                new Conquista("amigos", List.of(1L, 5L, 20L), this::amigos),
                new Conquista("mensagens", List.of(10L, 100L, 1000L),
                        c -> p.mensagens().countByDeId(c.uid()) + p.mensagensDeGrupo().countByDeId(c.uid())),
                new Conquista("guias", List.of(1L, 5L, 10L), ConquistaService::guiasVistos),
                new Conquista(APOIO, List.of(1L), c -> c.conta().isApoiador() ? 1 : 0, true),
                new Conquista(ADMIN, List.of(1L), c -> c.conta().isAdmin() ? 1 : 0, true));
    }

    /* ---------- CONTAGENS ---------- */

    private long sessoesEncerradas(Contagem c) {
        if (c.mestra().isEmpty()) return 0;
        long n = 0;
        for (String conteudo : p.documentos().conteudosDe(c.mestra(), DocumentoService.GUIA)) n += encerradasNoGuia(conteudo);
        return n;
    }

    static long encerradasNoGuia(String conteudo) {
        if (conteudo == null || conteudo.isBlank()) return 0;
        try {
            long n = 0;
            for (JsonNode s : JSON.readTree(conteudo).path("sessoes")) {
                if ("encerrada".equals(s.path("status").asString(""))) n++;
            }
            return n;
        } catch (RuntimeException _) {
            return 0;
        }
    }

    private long amigos(Contagem c) {
        long n = 0;
        for (Amizade a : p.amizades().deQuem(c.uid())) if (a.aceita()) n++;
        return n;
    }

    private static long guiasVistos(Contagem c) {
        long n = 0;
        for (String t : UsuarioService.toursVistos(c.conta())) if (t.startsWith("guia-")) n++;
        return n;
    }

    /* ---------- NIVEIS GUARDADOS ---------- */

    static Map<String, Integer> leNiveis(String s) {
        Map<String, Integer> m = new LinkedHashMap<>();
        if (s == null || s.isBlank()) return m;
        for (String par : s.split(",")) {
            int i = par.indexOf(':');
            if (i <= 0) continue;
            try {
                m.put(par.substring(0, i), Math.clamp(Integer.parseInt(par.substring(i + 1)), 0, NIVEL_MAXIMO));
            } catch (NumberFormatException _) {
                m.remove(par.substring(0, i));
            }
        }
        return m;
    }

    static String gravaNiveis(Map<String, Integer> m) {
        List<String> l = new ArrayList<>();
        m.forEach((k, v) -> { if (v > 0) l.add(k + ":" + v); });
        return String.join(",", l);
    }

    static List<String> leInsignias(String s) {
        if (s == null || s.isBlank()) return List.of();
        return List.of(s.split(","));
    }

    private boolean escolhivel(String id) {
        return lista.stream().anyMatch(q -> q.id().equals(id) && !q.unica());
    }

    private ConquistaConta daConta(Long uid) {
        return repo.findById(uid).orElseGet(() -> new ConquistaConta(uid));
    }

    private void guarda(ConquistaConta c) {
        try {
            repo.save(c);
        } catch (DataIntegrityViolationException _) {
            repo.findById(c.getUsuarioId()).ifPresent(atual -> {
                atual.setNiveis(c.getNiveis());
                atual.setInsignias(c.getInsignias());
                atual.setEsconde(c.isEsconde());
                atual.setAvisados(c.getAvisados());
                repo.save(atual);
            });
        }
    }

    /* ---------- DA PROPRIA CONTA ---------- */

    private record Calculo(ConquistaConta conta, Map<String, Integer> niveis, Map<String, Long> valores) { }

    private Calculo calcula(Usuario u) {
        Long uid = u.getId();
        List<Long> mestra = new ArrayList<>();
        List<Long> joga = new ArrayList<>();
        for (Membro m : p.membros().findByUsuarioId(uid)) (m.getPapel() == Papel.MESTRE ? mestra : joga).add(m.getCampanhaId());
        Contagem contagem = new Contagem(uid, mestra, joga, u);
        ConquistaConta conta = daConta(uid);
        Map<String, Integer> guardados = leNiveis(conta.getNiveis());
        Map<String, Integer> niveis = new LinkedHashMap<>();
        Map<String, Long> valores = new LinkedHashMap<>();
        for (Conquista q : lista) {
            long valor = q.conta().applyAsLong(contagem);
            valores.put(q.id(), valor);
            int nivel = q.nivelDe(valor);
            niveis.put(q.id(), q.unica() ? nivel : Math.max(nivel, guardados.getOrDefault(q.id(), 0)));
        }
        String novo = gravaNiveis(niveis);
        if (!novo.equals(conta.getNiveis())) {
            conta.setNiveis(novo);
            guarda(conta);
        }
        return new Calculo(conta, niveis, valores);
    }

    public Map<String, Object> minhas(Usuario u) {
        Calculo c = calcula(u);
        Map<String, Integer> avisados = leNiveis(c.conta().getAvisados());
        List<Map<String, Object>> conquistas = new ArrayList<>();
        List<Map<String, Object>> novas = new ArrayList<>();
        List<Map<String, Object>> selos = new ArrayList<>();
        for (Conquista q : lista) {
            int nivel = c.niveis().get(q.id());
            if (nivel > avisados.getOrDefault(q.id(), 0)) novas.add(Map.of(ID, q.id(), NIVEL, nivel));
            if (q.unica()) {
                selos.add(Map.of(ID, q.id(), "tem", nivel > 0));
                continue;
            }
            Map<String, Object> x = new LinkedHashMap<>();
            x.put(ID, q.id());
            x.put("valor", c.valores().get(q.id()));
            x.put(NIVEL, nivel);
            x.put("limiares", q.limiares());
            conquistas.add(x);
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("conquistas", conquistas);
        m.put("selos", selos);
        m.put("mostraApoio", u.isMostraApoio());
        m.put("insignias", leInsignias(c.conta().getInsignias()).stream()
                .filter(i -> escolhivel(i) && c.niveis().getOrDefault(i, 0) > 0).toList());
        m.put("esconde", c.conta().isEsconde());
        m.put("maximo", MAX_INSIGNIAS);
        m.put("novas", novas);
        return m;
    }

    public void avisadas(Long uid) {
        ConquistaConta c = daConta(uid);
        if (c.getAvisados().equals(c.getNiveis())) return;
        c.setAvisados(c.getNiveis());
        guarda(c);
    }

    public void escolhe(Usuario u, List<String> insignias, Boolean esconde) {
        Calculo c = calcula(u);
        ConquistaConta conta = c.conta();
        if (insignias != null) {
            Set<String> escolhidas = new LinkedHashSet<>(insignias);
            if (escolhidas.size() > MAX_INSIGNIAS)
                throw new IllegalArgumentException("escolha até " + MAX_INSIGNIAS + " insígnias");
            for (String i : escolhidas) {
                if (!escolhivel(i) || c.niveis().getOrDefault(i, 0) < 1) throw new IllegalArgumentException("essa insígnia ainda não foi conquistada");
            }
            conta.setInsignias(String.join(",", escolhidas));
        }
        if (esconde != null) conta.setEsconde(esconde);
        guarda(conta);
    }

    /* ---------- NO PERFIL ---------- */

    public List<Map<String, Object>> doPerfil(Long uid) {
        ConquistaConta c = repo.findById(uid).orElse(null);
        if (c == null || c.isEsconde()) return List.of();
        Map<String, Integer> niveis = leNiveis(c.getNiveis());
        List<Map<String, Object>> out = new ArrayList<>();
        for (String i : leInsignias(c.getInsignias())) {
            int n = niveis.getOrDefault(i, 0);
            if (n > 0 && escolhivel(i)) out.add(Map.of(ID, i, NIVEL, n));
        }
        return out;
    }

    public void mudou(Usuario u) {
        calcula(u);
        eventos.avisar(u.getId(), Map.of("tipo", "conquista"));
    }

    public void apagaDe(Long uid) {
        repo.deleteById(uid);
    }
}
