package br.com.grimorio.repo;

import br.com.grimorio.model.RegistroSensivel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RegistroSensivelRepo extends JpaRepository<RegistroSensivel, Long> {
    List<RegistroSensivel> findTop100ByOrderByIdDesc();
}
