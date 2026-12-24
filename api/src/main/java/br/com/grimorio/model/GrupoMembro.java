package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "grupo_membro",
       uniqueConstraints = @UniqueConstraint(name = "uk_grupo_membro", columnNames = {"grupo_id", "usuario_id"}),
       indexes = @Index(name = "ix_grupo_membro_usuario", columnList = "usuario_id"))
public class GrupoMembro {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "grupo_id", nullable = false)
    private Long grupoId;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(nullable = false)
    private Instant desde = Instant.now();

    @Column(name = "lida_ate", nullable = false, columnDefinition = "bigint default 0 not null")
    private long lidaAte;

    public GrupoMembro() { }

    public GrupoMembro(Long grupoId, Long usuarioId) {
        this.grupoId = grupoId;
        this.usuarioId = usuarioId;
    }

    public Long getId() { return id; }
    public Long getGrupoId() { return grupoId; }
    public Long getUsuarioId() { return usuarioId; }
    public Instant getDesde() { return desde; }
    public long getLidaAte() { return lidaAte; }
    public void setLidaAte(long v) { this.lidaAte = v; }
}
