package br.com.grimorio.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;

@Entity
@Table(name = "presenca",
        uniqueConstraints = @UniqueConstraint(name = "uk_presenca", columnNames = {"encontro_id", "usuario_id"}),
        indexes = @Index(name = "ix_presenca_usuario", columnList = "usuario_id"))
public class Presenca {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "encontro_id", nullable = false)
    private Long encontroId;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(nullable = false, length = 10)
    private String resposta;

    @Column(nullable = false)
    private Instant em = Instant.now();

    public Presenca() { }

    public Presenca(Long encontroId, Long usuarioId) {
        this.encontroId = encontroId;
        this.usuarioId = usuarioId;
    }

    public Long getId() { return id; }
    public Long getEncontroId() { return encontroId; }
    public Long getUsuarioId() { return usuarioId; }
    public String getResposta() { return resposta; }
    public Instant getEm() { return em; }

    public void responde(String resposta) {
        this.resposta = resposta;
        this.em = Instant.now();
    }
}
