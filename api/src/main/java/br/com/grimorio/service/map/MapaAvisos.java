package br.com.grimorio.service.map;

import br.com.grimorio.model.Mapa;
import br.com.grimorio.model.Papel;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BiFunction;

import static br.com.grimorio.service.map.MapaBase.K_ATIVO;
import static br.com.grimorio.service.map.MapaBase.K_ORDEM;
import static br.com.grimorio.service.map.MapaBase.K_TIPO;

@Component
class MapaAvisos {
    private final MapaEventos eventos;
    private final MapaBase base;

    MapaAvisos(MapaEventos eventos, MapaBase base) {
        this.eventos = eventos;
        this.base = base;
    }

    void publicar(long cid, BiFunction<Papel, Long, Map<String, Object>> paraCada) {
        eventos.publicar(cid, paraCada);
    }

    void publicaLista(long cid) {
        eventos.publicar(cid, (p, u) -> p == Papel.MESTRE ? evento("lista", null) : null);
    }

    void publicaAtivo(long cid, Long ativo) {
        eventos.publicar(cid, (p, u) -> {
            Map<String, Object> ev = evento(K_ATIVO, null);
            ev.put(K_ATIVO, ativo);
            return ev;
        });
    }

    void publicaElemento(long cid, MapaFeito f) {
        boolean pelaVista = pelaVista(f);
        eventos.publicar(cid, (p, u) -> {
            boolean mestre = p == Papel.MESTRE;
            if (!mestre && !f.m().isAtivo()) return null;
            if (!mestre && !f.e().isVisivel()) return f.eraVisivel() ? some(f) : null;
            if (!mestre && pelaVista) return vista(f);
            Map<String, Object> ev = evento("elemento", f.m().getSeq());
            ev.put("mapa", f.m().getId());
            ev.put("el", base.elJson(f.e(), f.m(), mestre, u));
            if (!f.trilha().isEmpty()) ev.put("via", f.trilha().stream().map(q -> List.of(q[0], q[1])).toList());
            return ev;
        });
    }

    void publicaRemocao(long cid, MapaFeito f) {
        boolean pelaVista = pelaVista(f);
        eventos.publicar(cid, (p, u) -> {
            if (p == Papel.MESTRE) return some(f);
            if (!f.m().isAtivo() || !f.eraVisivel()) return null;
            return pelaVista ? vista(f) : some(f);
        });
    }

    void publicaDesfeitos(long cid, List<MapaFeito.Desfeito> ds) {
        for (MapaFeito.Desfeito d : ds) {
            if (d.removido()) publicaRemocao(cid, d.feito()); else publicaElemento(cid, d.feito());
            if (d.feito().ordem()) publicaOrdem(cid, d.feito().m());
        }
    }

    void publicaOrdem(long cid, Mapa m) {
        eventos.publicar(cid, (p, u) -> {
            if (p != Papel.MESTRE && !m.isAtivo()) return null;
            Map<String, Object> ev = evento(K_ORDEM, m.getSeq());
            ev.put("mapa", m.getId());
            return ev;
        });
    }

    private boolean pelaVista(MapaFeito f) {
        return MapaBase.sempreVisivel(f.e().getTipo())
                || !MapaNevoa.NENHUM.equals(base.ler(f.m().getRegras()).path("fog").asString(MapaNevoa.NENHUM));
    }

    private static Map<String, Object> vista(MapaFeito f) {
        Map<String, Object> ev = evento("vista", f.m().getSeq());
        ev.put("mapa", f.m().getId());
        return ev;
    }

    private static Map<String, Object> some(MapaFeito f) {
        Map<String, Object> ev = evento("some", f.m().getSeq());
        ev.put("mapa", f.m().getId());
        ev.put("id", f.e().getId());
        return ev;
    }

    static Map<String, Object> evento(String tipo, Long seq) {
        Map<String, Object> ev = new LinkedHashMap<>();
        ev.put(K_TIPO, tipo);
        if (seq != null) ev.put("seq", seq);
        return ev;
    }
}
