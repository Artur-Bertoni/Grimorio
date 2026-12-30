package br.com.grimorio.repo;

import br.com.grimorio.model.Presenca;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PresencaRepo extends JpaRepository<Presenca, Long> {
    List<Presenca> findByEncontroIdIn(Collection<Long> encontros);

    Optional<Presenca> findByEncontroIdAndUsuarioId(Long encontro, Long usuario);

    void deleteByEncontroIdIn(Collection<Long> encontros);

    void deleteByUsuarioId(Long usuario);
}
