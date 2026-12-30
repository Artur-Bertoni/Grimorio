package br.com.grimorio.repo;

import br.com.grimorio.model.Encontro;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface EncontroRepo extends JpaRepository<Encontro, Long> {
    List<Encontro> findByCampanhaIdOrderByQuandoAsc(Long campanhaId);

    List<Encontro> findByCampanhaIdInAndQuandoAfterOrderByQuandoAsc(Collection<Long> campanhas, Instant depois);

    List<Encontro> findByQuandoBetweenAndAvisoDiaFalse(Instant de, Instant ate);

    long countByCampanhaId(Long campanhaId);

    void deleteByCampanhaId(Long campanhaId);
}
