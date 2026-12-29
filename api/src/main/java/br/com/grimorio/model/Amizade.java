package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.Objects;

@Entity
@Table(name = "amizade",
       uniqueConstraints = @UniqueConstraint(name = "uk_amizade", columnNames = {"de_id", "para_id"}),
       indexes = @Index(name = "ix_amizade_para", columnList = "para_id"))
public class Amizade {
    public static final String PENDENTE = "PENDENTE";
    public static final String ACEITA = "ACEITA";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "de_id", nullable = false)
    private Long deId;

    @Column(name = "para_id", nullable = false)
    private Long paraId;

    @Column(nullable = false, length = 12)
    private String estado = PENDENTE;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean visto = false;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    @Column(name = "aceita_em")
    private Instant aceitaEm;

    @Column(length = 300)
    private String nota;

    public Amizade() { }

    public Amizade(Long deId, Long paraId) {
        this(deId, paraId, null);
    }

    public Amizade(Long deId, Long paraId, String nota) {
        this.deId = deId;
        this.paraId = paraId;
        this.nota = nota;
    }

    public Long getId() { return id; }
    public Long getDeId() { return deId; }
    public Long getParaId() { return paraId; }
    public String getEstado() { return estado; }
    public void setEstado(String v) { this.estado = v; }
    public boolean isVisto() { return visto; }
    public void setVisto(boolean v) { this.visto = v; }
    public Instant getCriadoEm() { return criadoEm; }
    public Instant getAceitaEm() { return aceitaEm; }
    public void setAceitaEm(Instant v) { this.aceitaEm = v; }
    public String getNota() { return nota; }
    public boolean aceita() { return ACEITA.equals(estado); }
    public Long outro(Long eu) { return Objects.equals(deId, eu) ? paraId : deId; }
}
