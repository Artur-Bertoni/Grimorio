package br.com.grimorio.model;

import jakarta.persistence.*;

@Entity
@Table(name = "conquista_conta")
public class ConquistaConta {
    @Id
    @Column(name = "usuario_id")
    private Long usuarioId;

    @Column(nullable = false, length = 100, columnDefinition = "varchar(100) default '' not null")
    private String insignias = "";

    @Column(nullable = false, columnDefinition = "boolean default false not null")
    private boolean esconde = false;

    @Column(nullable = false, length = 400, columnDefinition = "varchar(400) default '' not null")
    private String niveis = "";

    @Column(nullable = false, length = 400, columnDefinition = "varchar(400) default '' not null")
    private String avisados = "";

    public ConquistaConta() { }

    public ConquistaConta(Long usuarioId) {
        this.usuarioId = usuarioId;
    }

    public Long getUsuarioId() { return usuarioId; }
    public String getInsignias() { return insignias == null ? "" : insignias; }
    public void setInsignias(String v) { this.insignias = v == null ? "" : v; }
    public boolean isEsconde() { return esconde; }
    public void setEsconde(boolean v) { this.esconde = v; }
    public String getNiveis() { return niveis == null ? "" : niveis; }
    public void setNiveis(String v) { this.niveis = v == null ? "" : v; }
    public String getAvisados() { return avisados == null ? "" : avisados; }
    public void setAvisados(String v) { this.avisados = v == null ? "" : v; }
}
