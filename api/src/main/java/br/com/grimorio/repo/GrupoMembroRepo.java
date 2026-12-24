package br.com.grimorio.repo;

import br.com.grimorio.model.GrupoMembro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface GrupoMembroRepo extends JpaRepository<GrupoMembro, Long> {
    List<GrupoMembro> findByUsuarioId(Long usuarioId);

    List<GrupoMembro> findByGrupoIdOrderByDesdeAscIdAsc(Long grupoId);

    Optional<GrupoMembro> findByGrupoIdAndUsuarioId(Long grupoId, Long usuarioId);

    long countByGrupoId(Long grupoId);

    @Modifying
    @Query("delete from GrupoMembro m where m.grupoId = :g")
    void apagaDoGrupo(@Param("g") Long grupoId);
}
