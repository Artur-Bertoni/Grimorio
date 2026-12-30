package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "mensagem_chat", indexes = {
        @Index(name = "ix_chat_par", columnList = "de_id, para_id, id"),
        @Index(name = "ix_chat_lida", columnList = "para_id, lida"),
        @Index(name = "ix_chat_criado", columnList = "criado_em"),
        @Index(name = "ix_chat_convite", columnList = "para_id, campanha_id")})
public class MensagemChat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "de_id", nullable = false)
    private Long deId;

    @Column(name = "para_id", nullable = false)
    private Long paraId;

    @Convert(converter = TextoCifrado.class)
    @Column(nullable = false, length = 16000)
    private String texto;

    @Column(name = "campanha_id")
    private Long campanhaId;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean lida = false;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    @Column(name = "editada_em")
    private Instant editadaEm;

    @Convert(converter = TextoCifrado.class)
    @Column(name = "texto_original", length = 16000)
    private String textoOriginal;

    public MensagemChat() { }

    public MensagemChat(Long deId, Long paraId, String texto) {
        this.deId = deId;
        this.paraId = paraId;
        this.texto = texto;
    }

    public MensagemChat(Long deId, Long paraId, String texto, Long campanhaId) {
        this(deId, paraId, texto);
        this.campanhaId = campanhaId;
    }

    public Long getId() { return id; }
    public Long getCampanhaId() { return campanhaId; }
    public Long getDeId() { return deId; }
    public Long getParaId() { return paraId; }
    public String getTexto() { return texto; }
    public boolean isLida() { return lida; }
    public void setLida(boolean v) { this.lida = v; }
    public Instant getCriadoEm() { return criadoEm; }
    public Instant getEditadaEm() { return editadaEm; }
    public String getTextoOriginal() { return textoOriginal; }

    public void edita(String novo) {
        if (textoOriginal == null) this.textoOriginal = texto;
        this.texto = novo;
        this.editadaEm = Instant.now();
    }
}
