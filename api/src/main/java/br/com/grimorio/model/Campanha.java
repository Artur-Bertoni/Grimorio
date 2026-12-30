package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "campanha")
public class Campanha {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(length = 120)
    private String sistema = "";

    @Column(length = 400)
    private String descricao = "";

    @Column(length = 40)
    private String tema = "sangue";

    @Column(length = 300)
    private String capa = "";

    @Column(name = "rolagens_abertas", nullable = false, columnDefinition = "boolean not null default true")
    private boolean rolagensAbertas = true;

    @Column(name = "dono_id", nullable = false)
    private Long donoId;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean arquivada = false;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    @Column(name = "acessada_em")
    private Instant acessadaEm;

    @Column(name = "sessao_guia", length = 400)
    private String sessaoGuia;

    @Column(name = "sessao_mesa", length = 400)
    private String sessaoMesa;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean publica = false;

    @Column(nullable = false, columnDefinition = "integer not null default 0")
    private int vagas = 0;

    @Column(name = "resumo_publico", length = 2000)
    private String resumoPublico;

    @Column(length = 120)
    private String frequencia;

    @Column(name = "tema_publico", length = 40)
    private String temaPublico;

    @Column(name = "esconde_lotada", nullable = false, columnDefinition = "boolean not null default false")
    private boolean escondeLotada = false;

    @Column(name = "publica_resumos", nullable = false, columnDefinition = "boolean not null default false")
    private boolean publicaResumos = false;

    public boolean isPublicaResumos() { return publicaResumos; }
    public void setPublicaResumos(boolean v) { this.publicaResumos = v; }
    public boolean isPublica() { return publica; }
    public void setPublica(boolean v) { this.publica = v; }
    public int getVagas() { return vagas; }
    public void setVagas(int v) { this.vagas = v; }
    public String getResumoPublico() { return resumoPublico; }
    public void setResumoPublico(String v) { this.resumoPublico = v; }
    public String getTemaPublico() { return temaPublico; }
    public void setTemaPublico(String v) { this.temaPublico = v; }
    public String temaDaDivulgacao() { return temaPublico == null || temaPublico.isBlank() ? tema : temaPublico; }
    public String getFrequencia() { return frequencia; }
    public void setFrequencia(String v) { this.frequencia = v; }
    public boolean isEscondeLotada() { return escondeLotada; }
    public void setEscondeLotada(boolean v) { this.escondeLotada = v; }
    public String getSessaoGuia() { return sessaoGuia; }
    public void setSessaoGuia(String v) { this.sessaoGuia = v; }
    public String getSessaoMesa() { return sessaoMesa; }
    public void setSessaoMesa(String v) { this.sessaoMesa = v; }
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getSistema() { return sistema; }
    public void setSistema(String sistema) { this.sistema = sistema; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public String getTema() { return tema; }
    public void setTema(String tema) { this.tema = tema; }
    public boolean isRolagensAbertas() { return rolagensAbertas; }
    public void setRolagensAbertas(boolean v) { this.rolagensAbertas = v; }
    public String getCapa() { return capa; }
    public void setCapa(String capa) { this.capa = capa; }
    public Long getDonoId() { return donoId; }
    public void setDonoId(Long donoId) { this.donoId = donoId; }
    public boolean isArquivada() { return arquivada; }
    public void setArquivada(boolean arquivada) { this.arquivada = arquivada; }
    public Instant getCriadoEm() { return criadoEm; }
    public void setCriadoEm(Instant criadoEm) { this.criadoEm = criadoEm; }
    public Instant getAcessadaEm() { return acessadaEm; }
    public void setAcessadaEm(Instant acessadaEm) { this.acessadaEm = acessadaEm; }
}
