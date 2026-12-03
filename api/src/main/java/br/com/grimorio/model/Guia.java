package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "guia")
public class Guia {
    @Id
    @Column(length = 80)
    private String slug;

    @Column(nullable = false, length = 200)
    private String titulo;

    @Column(nullable = false, length = 400)
    private String descricao;

    @Column(nullable = false, length = 10)
    private String atualizado;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean rascunho = false;

    @Column(nullable = false, length = 300000)
    private String conteudo;

    @Column(name = "enviado_em", nullable = false)
    private Instant enviadoEm = Instant.now();

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public String getAtualizado() { return atualizado; }
    public void setAtualizado(String atualizado) { this.atualizado = atualizado; }
    public boolean isRascunho() { return rascunho; }
    public void setRascunho(boolean rascunho) { this.rascunho = rascunho; }
    public String getConteudo() { return conteudo; }
    public void setConteudo(String conteudo) { this.conteudo = conteudo; }
    public Instant getEnviadoEm() { return enviadoEm; }
    public void setEnviadoEm(Instant enviadoEm) { this.enviadoEm = enviadoEm; }
}
