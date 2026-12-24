package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "bloqueio",
       uniqueConstraints = @UniqueConstraint(name = "uk_bloqueio", columnNames = {"quem_id", "alvo_id"}),
       indexes = @Index(name = "ix_bloqueio_alvo", columnList = "alvo_id"))
public class Bloqueio {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "quem_id", nullable = false)
    private Long quemId;

    @Column(name = "alvo_id", nullable = false)
    private Long alvoId;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    public Bloqueio() { }

    public Bloqueio(Long quemId, Long alvoId) {
        this.quemId = quemId;
        this.alvoId = alvoId;
    }

    public Long getId() { return id; }
    public Long getQuemId() { return quemId; }
    public Long getAlvoId() { return alvoId; }
    public Instant getCriadoEm() { return criadoEm; }
}
