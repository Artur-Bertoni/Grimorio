package br.com.grimorio.repo;

import br.com.grimorio.model.PedidoEntrada;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PedidoEntradaRepo extends JpaRepository<PedidoEntrada, Long> {
    List<PedidoEntrada> findByCampanhaIdAndEstadoOrderByCriadoEmAsc(Long campanhaId, String estado);
    List<PedidoEntrada> findByCampanhaIdInAndEstadoAndVistoMestreFalse(Collection<Long> campanhas, String estado);
    List<PedidoEntrada> findByUsuarioIdAndEstado(Long usuarioId, String estado);
    List<PedidoEntrada> findByUsuarioIdAndVistoPessoaFalse(Long usuarioId);
    Optional<PedidoEntrada> findFirstByCampanhaIdAndUsuarioIdAndEstado(Long campanhaId, Long usuarioId, String estado);
    long countByCampanhaIdAndEstado(Long campanhaId, String estado);
    long countByUsuarioIdAndCriadoEmAfter(Long usuarioId, java.time.Instant depois);
    void deleteByCampanhaId(Long campanhaId);
    void deleteByUsuarioId(Long usuarioId);
}
