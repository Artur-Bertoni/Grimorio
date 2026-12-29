package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "mensagem_grupo", indexes = {
        @Index(name = "ix_msg_grupo", columnList = "grupo_id, id"),
        @Index(name = "ix_msg_grupo_criado", columnList = "criado_em")})
public class MensagemGrupo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "grupo_id", nullable = false)
    private Long grupoId;

    @Column(name = "de_id", nullable = false)
    private Long deId;

    @Convert(converter = TextoCifrado.class)
    @Column(nullable = false, length = 16000)
    private String texto;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    public MensagemGrupo() { }

    public MensagemGrupo(Long grupoId, Long deId, String texto) {
        this.grupoId = grupoId;
        this.deId = deId;
        this.texto = texto;
    }

    public Long getId() { return id; }
    public Long getGrupoId() { return grupoId; }
    public Long getDeId() { return deId; }
    public String getTexto() { return texto; }
    public Instant getCriadoEm() { return criadoEm; }
}
