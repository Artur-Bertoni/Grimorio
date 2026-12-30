package br.com.grimorio.repo;

import br.com.grimorio.model.Denuncia;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface DenunciaRepo extends JpaRepository<Denuncia, Long> {
    @Query("select d.alvoId, count(d) from Denuncia d group by d.alvoId")
    List<Object[]> porAlvo();

    boolean existsByQuemIdAndAlvoIdAndCriadoEmAfter(Long quem, Long alvo, Instant depois);

    @Modifying
    @Query("update Denuncia d set d.trecho = null where d.criadoEm < :antes and d.trecho is not null")
    int esqueceTrechos(@Param("antes") Instant antes);
}
