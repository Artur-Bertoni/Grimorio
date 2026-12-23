package br.com.grimorio.service;

public final class CorteDeTexto {
    private CorteDeTexto() { }

    public static String corta(String s, int max) {
        if (s == null || s.length() <= max) return s;
        int fim = max > 0 && Character.isHighSurrogate(s.charAt(max - 1)) ? max - 1 : max;
        return s.substring(0, fim);
    }

    public static String comReticencias(String s, int max) {
        if (s == null || s.length() <= max) return s;
        return corta(s, max - 1) + "…";
    }
}
