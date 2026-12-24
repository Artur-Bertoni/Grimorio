package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "push_inscricao",
       uniqueConstraints = @UniqueConstraint(name = "uk_push_endpoint", columnNames = "endpoint"),
       indexes = @Index(name = "ix_push_usuario", columnList = "usuario_id"))
public class PushInscricao {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(nullable = false, length = 1000)
    private String endpoint;

    @Column(nullable = false, length = 200)
    private String p256dh;

    @Column(nullable = false, length = 100)
    private String auth;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    public Long getId() { return id; }
    public Long getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Long v) { this.usuarioId = v; }
    public String getEndpoint() { return endpoint; }
    public void setEndpoint(String v) { this.endpoint = v; }
    public String getP256dh() { return p256dh; }
    public void setP256dh(String v) { this.p256dh = v; }
    public String getAuth() { return auth; }
    public void setAuth(String v) { this.auth = v; }
    public Instant getCriadoEm() { return criadoEm; }
}
