package br.com.grimorio.model;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "denuncia", indexes = @Index(name = "ix_denuncia_alvo", columnList = "alvo_id"))
public class Denuncia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "quem_id", nullable = false)
    private Long quemId;

    @Column(name = "alvo_id", nullable = false)
    private Long alvoId;

    @Column(nullable = false, length = 30)
    private String tipo;

    @Column(length = 2000)
    private String texto;

    @Column(name = "grupo_id")
    private Long grupoId;

    @Convert(converter = TextoCifrado.class)
    @Column(length = 400000)
    private String trecho;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    public Denuncia() { }

    public Denuncia(Long quemId, Long alvoId, String tipo, String texto) {
        this.quemId = quemId;
        this.alvoId = alvoId;
        this.tipo = tipo;
        this.texto = texto;
    }

    public Long getId() { return id; }
    public Long getQuemId() { return quemId; }
    public Long getAlvoId() { return alvoId; }
    public String getTipo() { return tipo; }
    public String getTexto() { return texto; }
    public Long getGrupoId() { return grupoId; }
    public String getTrecho() { return trecho; }
    public Instant getCriadoEm() { return criadoEm; }

    public void anexa(Long grupo, String conteudo) {
        this.grupoId = grupo;
        this.trecho = conteudo;
    }
}
