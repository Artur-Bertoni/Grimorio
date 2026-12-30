package br.com.grimorio.service.social;

import br.com.grimorio.service.Idioma;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.Optional;

public enum Festa {
    PASCOA("pascoa", "A Páscoa está chegando", "Páscoa"),
    HALLOWEEN("halloween", "O Halloween está chegando", "Halloween"),
    NATAL("natal", "O Natal está chegando", "Natal"),
    ANO_NOVO("anonovo", "O Ano Novo está chegando", "Ano Novo");

    static final int DIAS_EM_VOLTA = 7;

    private final String id;
    private final String titulo;
    private final String tema;

    Festa(String id, String titulo, String tema) {
        this.id = id;
        this.titulo = titulo;
        this.tema = tema;
    }

    public record Data(Festa festa, LocalDate dia) {
        String chave() { return festa.id + "-" + dia.getYear(); }
        LocalDate ate() { return dia.plusDays(DIAS_EM_VOLTA); }
        boolean chegando(LocalDate hoje) { return !hoje.isBefore(dia.minusDays(DIAS_EM_VOLTA)) && !hoje.isAfter(dia); }
    }

    public String titulo(Idioma i) { return i.diz(titulo); }
    public String tema(Idioma i) { return i.diz(tema); }

    LocalDate dia(int ano) {
        return switch (this) {
            case PASCOA -> pascoa(ano);
            case HALLOWEEN -> LocalDate.of(ano, 10, 31);
            case NATAL -> LocalDate.of(ano, 12, 25);
            case ANO_NOVO -> LocalDate.of(ano, 1, 1);
        };
    }

    static Optional<Data> chegando(LocalDate hoje) {
        return Arrays.stream(values())
                .flatMap(f -> java.util.stream.Stream.of(hoje.getYear(), hoje.getYear() + 1).map(a -> new Data(f, f.dia(a))))
                .filter(d -> d.chegando(hoje))
                .min(java.util.Comparator.comparing(Data::dia).reversed());
    }

    static LocalDate pascoa(int ano) {
        int a = ano % 19;
        int b = ano / 100;
        int c = ano % 100;
        int g = (b - (b + 8) / 25 + 1) / 3;
        int h = (19 * a + b - b / 4 - g + 15) % 30;
        int l = (32 + 2 * (b % 4) + 2 * (c / 4) - h - c % 4) % 7;
        int n = h + l - 7 * ((a + 11 * h + 22 * l) / 451) + 114;
        return LocalDate.of(ano, n / 31, n % 31 + 1);
    }
}
