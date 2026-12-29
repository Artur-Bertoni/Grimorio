package br.com.grimorio.model;

import br.com.grimorio.service.CifraDeConfig;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class TextoCifrado implements AttributeConverter<String, String> {
    private static final String NOME = "conversa";

    @Override
    public String convertToDatabaseColumn(String claro) {
        CifraDeConfig c = CifraDeConfig.vigente();
        return c == null ? claro : c.cifra(NOME, claro);
    }

    @Override
    public String convertToEntityAttribute(String guardado) {
        CifraDeConfig c = CifraDeConfig.vigente();
        return c == null ? guardado : c.decifra(NOME, guardado);
    }
}
