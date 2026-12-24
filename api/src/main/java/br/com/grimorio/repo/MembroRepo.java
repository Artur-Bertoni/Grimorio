package br.com.grimorio.repo;

import br.com.grimorio.model.Membro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface MembroRepo extends JpaRepository<Membro, Long> {
    Optional<Membro> findByCampanhaIdAndUsuarioId(Long campanhaId, Long usuarioId);
    List<Membro> findByUsuarioId(Long usuarioId);

    @Query("select m.usuarioId, count(m) from Membro m group by m.usuarioId")
    List<Object[]> campanhasPorUsuario();

    @Query("select distinct o.usuarioId from Membro m, Membro o where m.usuarioId = :u and o.campanhaId = m.campanhaId and o.usuarioId <> :u")
    List<Long> colegasDeMesa(@org.springframework.data.repository.query.Param("u") Long u);

    List<Membro> findByCampanhaIdOrderByPapelAscIdAsc(Long campanhaId);
    void deleteByCampanhaId(Long campanhaId);
    void deleteByUsuarioId(Long usuarioId);
    long countByCampanhaId(Long campanhaId);
}
