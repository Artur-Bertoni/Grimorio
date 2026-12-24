package br.com.grimorio.repo;

import br.com.grimorio.model.Amizade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface AmizadeRepo extends JpaRepository<Amizade, Long> {
    @Query("select a from Amizade a where a.deId = :u or a.paraId = :u order by a.criadoEm")
    List<Amizade> deQuem(@Param("u") Long u);

    @Query("select a from Amizade a where (a.deId = :a and a.paraId = :b) or (a.deId = :b and a.paraId = :a)")
    List<Amizade> entre(@Param("a") Long a, @Param("b") Long b);

    List<Amizade> findByParaIdAndEstadoAndVistoFalse(Long paraId, String estado);

    @Modifying
    @Query("delete from Amizade a where a.deId = :u or a.paraId = :u")
    void apagaDe(@Param("u") Long u);

    Optional<Amizade> findByDeIdAndParaId(Long deId, Long paraId);
}
