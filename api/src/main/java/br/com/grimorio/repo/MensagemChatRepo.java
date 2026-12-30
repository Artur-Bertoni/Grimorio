package br.com.grimorio.repo;

import br.com.grimorio.model.MensagemChat;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;

public interface MensagemChatRepo extends JpaRepository<MensagemChat, Long> {
    @Query(value = "select id, texto from mensagem_chat where texto <> '' and texto not like 'cifra:v1:%' order by id limit 500", nativeQuery = true)
    List<Object[]> semCifra();

    @Modifying
    @Query(value = "update mensagem_chat set texto = :texto where id = :id", nativeQuery = true)
    int gravaCifrado(@Param("id") Long id, @Param("texto") String texto);

    @Query("select m from MensagemChat m where ((m.deId = :a and m.paraId = :b) or (m.deId = :b and m.paraId = :a))"
            + " and m.id < :antes order by m.id desc")
    List<MensagemChat> conversa(@Param("a") Long a, @Param("b") Long b, @Param("antes") Long antes, Pageable p);

    @Query("select m.deId, count(m) from MensagemChat m where m.paraId = :u and m.lida = false group by m.deId")
    List<Object[]> naoLidasPorAutor(@Param("u") Long u);

    @Modifying
    @Query("update MensagemChat m set m.lida = true where m.paraId = :eu and m.deId = :de and m.lida = false")
    int marcaLidas(@Param("eu") Long eu, @Param("de") Long de);

    @Modifying
    @Query("delete from MensagemChat m where m.criadoEm < :antes")
    int apagaAntes(@Param("antes") Instant antes);

    @Modifying
    @Query("delete from MensagemChat m where m.deId = :u or m.paraId = :u")
    void apagaDe(@Param("u") Long u);

    @Query("select distinct m.deId from MensagemChat m where m.paraId = :eu and m.campanhaId = :cid")
    List<Long> quemConvidou(@Param("eu") Long eu, @Param("cid") Long cid);

    @Query("select count(m) > 0 from MensagemChat m where m.campanhaId is not null and ((m.deId = :a and m.paraId = :b) or (m.deId = :b and m.paraId = :a))")
    boolean temConvite(@Param("a") Long a, @Param("b") Long b);

    @Query("select distinct case when m.deId = :eu then m.paraId else m.deId end from MensagemChat m where m.deId = :eu or m.paraId = :eu")
    List<Long> comQuemConversei(@Param("eu") Long eu);

    long countByDeIdAndCampanhaIdNotNullAndCriadoEmAfter(Long deId, Instant depois);

    long countByDeIdAndCriadoEmAfter(Long deId, Instant depois);
    long countByDeId(Long deId);

    @Query("select count(m) > 0 from MensagemChat m where (m.deId = :a and m.paraId = :b) or (m.deId = :b and m.paraId = :a)")
    boolean temConversa(@Param("a") Long a, @Param("b") Long b);
}
