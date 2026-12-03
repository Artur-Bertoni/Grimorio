package br.com.grimorio.service.map;

import br.com.grimorio.model.Mapa;
import br.com.grimorio.model.MapaElemento;

import java.util.List;

record MapaFeito(MapaElemento e, Mapa m, boolean eraVisivel, boolean passou, boolean ordem, List<double[]> trilha) {
    MapaFeito(MapaElemento e, Mapa m, boolean eraVisivel, boolean passou, boolean ordem) {
        this(e, m, eraVisivel, passou, ordem, List.of());
    }

    MapaFeito(MapaElemento e, Mapa m, boolean eraVisivel) {
        this(e, m, eraVisivel, false, false, List.of());
    }

    record Desfeito(MapaFeito feito, boolean removido) { }
}
