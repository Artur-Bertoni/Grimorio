package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "pedido_entrada", indexes = {
        @Index(name = "ix_pedido_campanha", columnList = "campanha_id, estado"),
        @Index(name = "ix_pedido_usuario", columnList = "usuario_id")})
public class PedidoEntrada {
    public static final String PENDENTE = "PENDENTE";
    public static final String ACEITO = "ACEITO";
    public static final String RECUSADO = "RECUSADO";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "campanha_id", nullable = false)
    private Long campanhaId;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    @Column(length = 500)
    private String mensagem;

    @Column(nullable = false, length = 12)
    private String estado = PENDENTE;

    @Column(name = "visto_mestre", nullable = false, columnDefinition = "boolean not null default false")
    private boolean vistoMestre = false;

    @Column(name = "visto_pessoa", nullable = false, columnDefinition = "boolean not null default true")
    private boolean vistoPessoa = true;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    @Column(name = "decidido_em")
    private Instant decididoEm;

    public Long getId() { return id; }
    public Long getCampanhaId() { return campanhaId; }
    public void setCampanhaId(Long v) { this.campanhaId = v; }
    public Long getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Long v) { this.usuarioId = v; }
    public String getMensagem() { return mensagem; }
    public void setMensagem(String v) { this.mensagem = v; }
    public String getEstado() { return estado; }
    public void setEstado(String v) { this.estado = v; }
    public boolean isVistoMestre() { return vistoMestre; }
    public void setVistoMestre(boolean v) { this.vistoMestre = v; }
    public boolean isVistoPessoa() { return vistoPessoa; }
    public void setVistoPessoa(boolean v) { this.vistoPessoa = v; }
    public Instant getCriadoEm() { return criadoEm; }
    public Instant getDecididoEm() { return decididoEm; }
    public void setDecididoEm(Instant v) { this.decididoEm = v; }
    public boolean pendente() { return PENDENTE.equals(estado); }
}
