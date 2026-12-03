package br.com.grimorio.service.media;

public class ArmazenamentoCheioException extends RuntimeException {
    public ArmazenamentoCheioException() {
        super("o armazenamento esta cheio");
    }
}
