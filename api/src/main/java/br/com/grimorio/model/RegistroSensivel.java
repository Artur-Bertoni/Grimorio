package br.com.grimorio.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "registro_sensivel", indexes = @Index(name = "ix_registro_sensivel_criado", columnList = "criado_em"))
public class RegistroSensivel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "quem_id", nullable = false)
    private Long quemId;

    @Column(nullable = false, length = 40)
    private String acao;

    @Column(nullable = false, length = 300)
    private String alvo;

    @Column(length = 1000)
    private String motivo;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    public RegistroSensivel() { }

    public RegistroSensivel(Long quemId, String acao, String alvo, String motivo) {
        this.quemId = quemId;
        this.acao = acao;
        this.alvo = alvo;
        this.motivo = motivo;
    }

    public Long getId() { return id; }
    public Long getQuemId() { return quemId; }
    public String getAcao() { return acao; }
    public String getAlvo() { return alvo; }
    public String getMotivo() { return motivo; }
    public Instant getCriadoEm() { return criadoEm; }
}
