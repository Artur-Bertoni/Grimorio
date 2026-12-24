package br.com.grimorio.repo;

import br.com.grimorio.model.Grupo;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GrupoRepo extends JpaRepository<Grupo, Long> {
    boolean existsByFoto(String foto);
}
