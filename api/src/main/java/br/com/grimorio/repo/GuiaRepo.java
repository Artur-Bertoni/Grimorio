package br.com.grimorio.repo;

import br.com.grimorio.model.Guia;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GuiaRepo extends JpaRepository<Guia, String> {
    List<Guia> findAllByOrderBySlugAsc();
}
