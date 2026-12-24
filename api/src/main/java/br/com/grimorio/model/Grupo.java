package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "grupo")
public class Grupo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String nome;

    @Column(length = 64)
    private String foto;

    @Column(name = "dono_id", nullable = false)
    private Long donoId;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    public Grupo() { }

    public Grupo(String nome, Long donoId) {
        this.nome = nome;
        this.donoId = donoId;
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String v) { this.nome = v; }
    public String getFoto() { return foto; }
    public void setFoto(String v) { this.foto = v; }
    public Long getDonoId() { return donoId; }
    public void setDonoId(Long v) { this.donoId = v; }
    public Instant getCriadoEm() { return criadoEm; }
}
