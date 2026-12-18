package br.com.grimorio.service;

import br.com.grimorio.model.Midia;
import br.com.grimorio.repo.MidiaRepo;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class TrilhaDaMesa {
    private static final long FOLGA_DA_TROCA_MS = 30_000;

    private record Estado(long midiaId, String arquivo, String nome, boolean tocando, double pos, long em,
                          boolean repete, String anterior, long trocouEm) { }

    private final Map<Long, Estado> porCampanha = new ConcurrentHashMap<>();
    private final MidiaRepo midias;
    private final CampanhaEventos eventos;

    public TrilhaDaMesa(MidiaRepo midias, CampanhaEventos eventos) {
        this.midias = midias;
        this.eventos = eventos;
    }

    public Map<String, Object> estado(long cid) {
        Estado e = porCampanha.get(cid);
        Map<String, Object> r = new LinkedHashMap<>();
        if (e == null) {
            r.put("tocando", false);
            return r;
        }
        long agora = System.currentTimeMillis();
        r.put("id", e.midiaId());
        r.put("nome", e.nome());
        r.put("url", url(cid, e.arquivo()));
        r.put("tocando", e.tocando());
        r.put("pos", e.tocando() ? e.pos() + (agora - e.em()) / 1000.0 : e.pos());
        r.put("repete", e.repete());
        return r;
    }

    public boolean tocar(long cid, long midiaId, boolean tocando, double pos, boolean repete) {
        Midia m = midias.findById(midiaId).orElse(null);
        if (m == null || !Objects.equals(m.getCampanhaId(), cid) || m.getTipo() != Midia.Tipo.AUDIO) return false;
        long agora = System.currentTimeMillis();
        double inicio = Double.isFinite(pos) ? Math.max(0, pos) : 0;
        porCampanha.compute(cid, (_, antes) -> {
            if (antes == null)
                return new Estado(midiaId, m.getArquivo(), m.getNome(), tocando, inicio, agora, repete, null, agora);
            boolean trocou = !antes.arquivo().equals(m.getArquivo());
            return new Estado(midiaId, m.getArquivo(), m.getNome(), tocando, inicio, agora, repete,
                    trocou ? antes.arquivo() : antes.anterior(), trocou ? agora : antes.trocouEm());
        });
        eventos.trilhaMudou(cid);
        return true;
    }

    public void parar(long cid) {
        if (porCampanha.remove(cid) != null) eventos.trilhaMudou(cid);
    }

    public boolean permite(long cid, String arquivo) {
        Estado e = porCampanha.get(cid);
        if (e == null || arquivo == null) return false;
        if (arquivo.equals(e.arquivo())) return true;
        return arquivo.equals(e.anterior()) && System.currentTimeMillis() - e.trocouEm() < FOLGA_DA_TROCA_MS;
    }

    private static String url(long cid, String relativo) {
        StringBuilder sb = new StringBuilder("/midia/c").append(cid);
        for (String parte : relativo.split("/")) {
            if (parte.isEmpty()) continue;
            sb.append('/').append(URLEncoder.encode(parte, StandardCharsets.UTF_8).replace("+", "%20"));
        }
        return sb.toString();
    }
}
