package br.com.grimorio.service.media;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Path;
import java.util.Optional;

public interface Cofre {
    boolean existe(String chave) throws IOException;

    long tamanho(String chave) throws IOException;

    void guardar(String chave, Path arquivo, boolean podeMover) throws IOException;

    InputStream abrir(String chave) throws IOException;

    InputStream abrir(String chave, long inicio, long fim) throws IOException;

    void apagar(String chave) throws IOException;

    default Optional<Path> arquivoLocal(String chave) { return Optional.empty(); }

    String descricao();

    boolean remoto();
}
