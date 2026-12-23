package br.com.grimorio.service;

import br.com.grimorio.model.Campanha;
import br.com.grimorio.model.Papel;
import br.com.grimorio.model.Rolagem;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.CampanhaRepo;
import br.com.grimorio.repo.RolagemRepo;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class RolagemService {
    private static final Pattern TERMO = Pattern.compile(
            "([+-]?)(?:(\\d{0,2})d(\\d{1,4})(?:(kh|kl|dh|dl)(\\d{1,2}))?|(\\d{1,4}))");
    private static final Pattern ESPACO_ENTRE_NUMEROS = Pattern.compile("\\d\\s+\\d");
    private static final int MAX_TERMOS = 8;
    private static final int MAX_DADOS = 100;
    private static final int GUARDA = 2000;

    private final RolagemRepo rolagens;
    private final CampanhaRepo campanhas;
    private final CampanhaService camp;
    private final SecureRandom sorte = new SecureRandom();

    public RolagemService(RolagemRepo rolagens, CampanhaRepo campanhas, CampanhaService camp) {
        this.rolagens = rolagens;
        this.campanhas = campanhas;
        this.camp = camp;
    }

    public record Resultado(String formula, String detalhe, int total, int lados, int extremo) { }

    private static final class Conta {
        final StringBuilder norma = new StringBuilder();
        final StringBuilder det = new StringBuilder();
        int termos;
        int dados;
        int total;
        int tipos;
        int lados;
        boolean todosMax = true;
        boolean todosUm = true;
        boolean teveDado;
    }

    public Resultado sortear(String bruta) {
        String f = formulaLimpa(bruta);
        Matcher m = TERMO.matcher(f);
        Conta c = new Conta();
        int pos = 0;
        while (pos < f.length()) {
            m.region(pos, f.length());
            if (!m.lookingAt() || m.end() == pos) throw new IllegalArgumentException("não entendi a rolagem perto de \"" + f.substring(pos) + "\"");
            if (pos > 0 && m.group(1).isEmpty()) throw new IllegalArgumentException("falta + ou - entre as partes");
            if (++c.termos > MAX_TERMOS) throw new IllegalArgumentException("partes demais numa rolagem só");
            int sinal = "-".equals(m.group(1)) ? -1 : 1;
            String op = operador(pos == 0, sinal, " - ", " + ");
            String opN = operador(pos == 0, sinal, "-", "+");
            if (m.group(6) != null) {
                int n = Integer.parseInt(m.group(6));
                c.total += sinal * n;
                c.norma.append(opN).append(n);
                c.det.append(op).append(n);
            } else {
                dados(c, m, sinal, op, opN);
            }
            pos = m.end();
        }
        if (!c.teveDado) throw new IllegalArgumentException("a rolagem precisa de pelo menos um dado, como d20");
        return new Resultado(c.norma.toString(), c.det.toString(), c.total, c.tipos == 1 ? c.lados : 0, extremo(c));
    }

    private static String formulaLimpa(String bruta) {
        if (bruta != null && ESPACO_ENTRE_NUMEROS.matcher(bruta).find()) throw new IllegalArgumentException("falta + ou - entre as partes");
        String f = bruta == null ? "" : bruta.toLowerCase(Locale.ROOT).replaceAll("\\s+", "");
        if (f.isEmpty()) throw new IllegalArgumentException("escreva a rolagem, por exemplo 2d6+3");
        if (f.length() > 60) throw new IllegalArgumentException("rolagem comprida demais");
        return f;
    }

    private static String operador(boolean primeiro, int sinal, String menos, String mais) {
        if (primeiro) return sinal < 0 ? "-" : "";
        return sinal < 0 ? menos : mais;
    }

    private static int extremo(Conta c) {
        if (c.todosMax) return 1;
        return c.todosUm ? -1 : 0;
    }

    private void dados(Conta c, Matcher m, int sinal, String op, String opN) {
        int qtd = m.group(2).isEmpty() ? 1 : Integer.parseInt(m.group(2));
        int l = Integer.parseInt(m.group(3));
        if (qtd < 1 || qtd > 50) throw new IllegalArgumentException("de 1 a 50 dados por parte");
        if (l < 2 || l > 1000) throw new IllegalArgumentException("dado de 2 a 1000 lados");
        c.dados += qtd;
        if (c.dados > MAX_DADOS) throw new IllegalArgumentException("dados demais numa rolagem só");
        int[] v = new int[qtd];
        for (int i = 0; i < qtd; i++) v[i] = 1 + sorte.nextInt(l);
        String mod = m.group(4);
        boolean[] fora = mod == null ? new boolean[qtd] : descartados(v, mod, Integer.parseInt(m.group(5)));
        StringBuilder lista = new StringBuilder("[");
        c.total += sinal * mantidos(c, v, fora, l, lista);
        lista.append(']');
        c.teveDado = true;
        if (c.lados != l) {
            c.tipos++;
            c.lados = l;
        }
        c.norma.append(opN).append(qtd).append('d').append(l);
        if (mod != null) c.norma.append(mod).append(m.group(5));
        c.det.append(op).append(lista);
    }

    private static boolean[] descartados(int[] v, String mod, int k) {
        int qtd = v.length;
        if (k < 1 || (k >= qtd && mod.startsWith("d")) || k > qtd)
            throw new IllegalArgumentException("não dá para manter ou descartar " + k + " de " + qtd);
        int tirar = mod.startsWith("k") ? qtd - k : k;
        boolean tiraMenores = mod.equals("kh") || mod.equals("dl");
        Integer[] ordem = new Integer[qtd];
        for (int i = 0; i < qtd; i++) ordem[i] = i;
        Arrays.sort(ordem, (a, b) -> tiraMenores ? v[a] - v[b] : v[b] - v[a]);
        boolean[] fora = new boolean[qtd];
        for (int i = 0; i < tirar; i++) fora[ordem[i]] = true;
        return fora;
    }

    private static int mantidos(Conta c, int[] v, boolean[] fora, int l, StringBuilder lista) {
        int soma = 0;
        for (int i = 0; i < v.length; i++) {
            if (i > 0) lista.append(", ");
            if (fora[i]) {
                lista.append('(').append(v[i]).append(')');
                continue;
            }
            lista.append(v[i]);
            soma += v[i];
            if (v[i] != l) c.todosMax = false;
            if (v[i] != 1) c.todosUm = false;
        }
        return soma;
    }

    @Transactional
    public Map<String, Object> rolar(Long cid, Usuario u, String formula, Boolean publicaPedida,
                                     String rotulo, Long pedidoId) {
        Papel papel = camp.exigeMembro(cid, u.getId());
        Resultado res = sortear(formula);
        Campanha c = campanhas.findById(cid).orElseThrow();
        boolean mestre = papel == Papel.MESTRE;
        Rolagem r = nova(cid, u, mestre);
        r.setFormula(res.formula());
        r.setDetalhe(corta(res.detalhe(), 400));
        r.setValor(res.total());
        r.setLados(res.lados());
        r.setExtremo(res.extremo());
        r.setRotulo(corta(rotulo == null ? "" : rotulo.trim(), 80));
        r.setPublica(mestre ? !Boolean.FALSE.equals(publicaPedida) : c.isRolagensAbertas());
        if (pedidoId != null && rolagens.findById(pedidoId)
                .filter(p -> p.isPedido() && Objects.equals(p.getCampanhaId(), cid)).isPresent())
            r.setPedidoId(pedidoId);
        rolagens.save(r);
        List<Long> corte = rolagens.idsDaCampanha(cid, PageRequest.of(GUARDA, 1));
        if (!corte.isEmpty()) rolagens.apagarAntigas(cid, corte.getFirst() + 1);
        return mapa(r, u.getId());
    }

    @Transactional
    public Map<String, Object> pedir(Long cid, Usuario u, String formula, String rotulo) {
        camp.exigeMestre(cid, u.getId());
        Resultado res = sortear(formula);
        Rolagem r = nova(cid, u, true);
        r.setFormula(res.formula());
        r.setRotulo(corta(rotulo == null ? "" : rotulo.trim(), 80));
        r.setLados(res.lados());
        r.setPedido(true);
        r.setPublica(true);
        rolagens.save(r);
        return mapa(r, u.getId());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> recentes(Long cid, Long uid, Long desde) {
        boolean mestre = camp.exigeMembro(cid, uid) == Papel.MESTRE;
        List<Map<String, Object>> out = new ArrayList<>();
        for (Rolagem r : rolagens.findTop60ByCampanhaIdAndIdGreaterThanOrderByIdDesc(cid, desde == null ? 0L : desde)) {
            if (!mestre && !r.isPublica() && !Objects.equals(r.getUsuarioId(), uid)) continue;
            out.add(mapa(r, uid));
        }
        return out;
    }

    private Rolagem nova(Long cid, Usuario u, boolean mestre) {
        Rolagem r = new Rolagem();
        r.setCampanhaId(cid);
        r.setUsuarioId(u.getId());
        r.setAutorNome(u.getNome());
        r.setMestre(mestre);
        return r;
    }

    private static String corta(String s, int n) { return CorteDeTexto.corta(s, n); }

    private static Map<String, Object> mapa(Rolagem r, Long uid) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("autor", r.getAutorNome());
        m.put("minha", Objects.equals(r.getUsuarioId(), uid));
        m.put("mestre", r.isMestre());
        m.put("formula", r.getFormula());
        m.put("detalhe", r.getDetalhe());
        m.put("rotulo", r.getRotulo());
        m.put("lados", r.getLados());
        m.put("valor", r.getValor());
        m.put("extremo", r.getExtremo());
        m.put("publica", r.isPublica());
        m.put("pedido", r.isPedido());
        m.put("pedidoId", r.getPedidoId());
        m.put("em", r.getCriadoEm().toEpochMilli());
        return m;
    }
}
