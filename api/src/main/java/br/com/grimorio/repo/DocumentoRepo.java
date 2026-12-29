package br.com.grimorio.repo;

import br.com.grimorio.model.Documento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface DocumentoRepo extends JpaRepository<Documento, Long> {
    Optional<Documento> findByCampanhaIdAndChave(Long campanhaId, String chave);

    @Query("select d.versao from Documento d where d.campanhaId = :cid and d.chave = :chave")
    Optional<Long> versaoDe(@Param("cid") Long campanhaId, @Param("chave") String chave);
    List<Documento> findByCampanhaId(Long campanhaId);
    @Query("select d.conteudo from Documento d where d.campanhaId in :ids and d.chave = :chave")
    List<String> conteudosDe(@Param("ids") java.util.Collection<Long> campanhaIds, @Param("chave") String chave);

    @Query("select d.campanhaId, max(d.atualizadoEm) from Documento d group by d.campanhaId")
    List<Object[]> ultimaGravacaoPorCampanha();
    void deleteByCampanhaId(Long campanhaId);
}
