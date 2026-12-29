package br.com.grimorio.repo;

import br.com.grimorio.model.MensagemGrupo;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface MensagemGrupoRepo extends JpaRepository<MensagemGrupo, Long> {
    @Query(value = "select id, texto from mensagem_grupo where texto <> '' and texto not like 'cifra:v1:%' order by id limit 500", nativeQuery = true)
    List<Object[]> semCifra();

    @Modifying
    @Query(value = "update mensagem_grupo set texto = :texto where id = :id", nativeQuery = true)
    int gravaCifrado(@Param("id") Long id, @Param("texto") String texto);

    @Query("select m from MensagemGrupo m where m.grupoId = :g and m.id < :antes order by m.id desc")
    List<MensagemGrupo> doGrupo(@Param("g") Long grupoId, @Param("antes") Long antes, Pageable p);

    @Query("select count(m) from MensagemGrupo m where m.grupoId = :g and m.id > :depois and m.deId <> :eu")
    long naoLidas(@Param("g") Long grupoId, @Param("depois") long depois, @Param("eu") Long eu);

    Optional<MensagemGrupo> findFirstByGrupoIdOrderByIdDesc(Long grupoId);
    long countByDeId(Long deId);

    @Modifying
    @Query("delete from MensagemGrupo m where m.criadoEm < :antes")
    int apagaAntes(@Param("antes") Instant antes);

    @Modifying
    @Query("delete from MensagemGrupo m where m.grupoId = :g")
    void apagaDoGrupo(@Param("g") Long grupoId);

    @Modifying
    @Query("delete from MensagemGrupo m where m.deId = :u")
    void apagaDe(@Param("u") Long u);
}
