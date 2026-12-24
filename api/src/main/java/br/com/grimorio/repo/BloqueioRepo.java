package br.com.grimorio.repo;

import br.com.grimorio.model.Bloqueio;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface BloqueioRepo extends JpaRepository<Bloqueio, Long> {
    Optional<Bloqueio> findByQuemIdAndAlvoId(Long quemId, Long alvoId);
    List<Bloqueio> findByQuemIdOrderByCriadoEmDesc(Long quemId);

    @Query("select count(b) > 0 from Bloqueio b where (b.quemId = :a and b.alvoId = :b) or (b.quemId = :b and b.alvoId = :a)")
    boolean algumEntre(@Param("a") Long a, @Param("b") Long b);

    @Modifying
    @Query("delete from Bloqueio b where b.quemId = :u or b.alvoId = :u")
    void apagaDe(@Param("u") Long u);
}
