package br.com.grimorio.repo;

import br.com.grimorio.model.PushInscricao;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PushInscricaoRepo extends JpaRepository<PushInscricao, Long> {
    List<PushInscricao> findByUsuarioId(Long usuarioId);
    Optional<PushInscricao> findByEndpoint(String endpoint);
    long countByUsuarioId(Long usuarioId);
    void deleteByUsuarioId(Long usuarioId);
}
