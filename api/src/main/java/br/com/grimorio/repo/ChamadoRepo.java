package br.com.grimorio.repo;

import br.com.grimorio.model.Chamado;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;

public interface ChamadoRepo extends JpaRepository<Chamado, Long> {
    List<Chamado> findTop100ByOrderByCriadoEmDesc();
    long countByUsuarioIdAndCriadoEmAfter(Long usuarioId, Instant desde);
    long countByEnviadoFalse();

    @Transactional
    @Modifying
    @Query("update Chamado c set c.enviado = :enviado, c.erro = :erro where c.id = :id")
    void marcaEnvio(@Param("id") Long id, @Param("enviado") boolean enviado, @Param("erro") String erro);

    long countByResolvidoFalse();
}
