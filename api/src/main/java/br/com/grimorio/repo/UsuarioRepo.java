package br.com.grimorio.repo;

import br.com.grimorio.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UsuarioRepo extends JpaRepository<Usuario, Long> {
    List<Usuario> findByTotpSegredoIsNotNull();
    Optional<Usuario> findByLoginIgnoreCase(String login);
    boolean existsByLoginIgnoreCase(String login);

    @Query("select u from Usuario u where u.ativo = true and lower(u.login) like :padrao order by length(u.login), u.login")
    List<Usuario> loginsParecidos(@Param("padrao") String padrao, org.springframework.data.domain.Pageable p);
    List<Usuario> findAllByOrderByPapelAscNomeAsc();
    long countByAdminTrue();
    Optional<Usuario> findByEmailIgnoreCase(String email);
    Optional<Usuario> findByResetHash(String resetHash);
    Optional<Usuario> findByEmailTokenHash(String emailTokenHash);
    boolean existsByFoto(String foto);
    Optional<Usuario> findByDiscordId(String discordId);
    Optional<Usuario> findByGoogleId(String googleId);

    @Modifying(clearAutomatically = true)
    @Query("update Usuario u set u.totpPasso = :passo where u.id = :id and (u.totpPasso is null or u.totpPasso < :passo)")
    int avancaPasso(@Param("id") Long id, @Param("passo") long passo);
}
