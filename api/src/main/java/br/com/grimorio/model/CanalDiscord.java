package br.com.grimorio.model;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.List;

@Entity
@Table(name = "canal_discord")
public class CanalDiscord {
    @Id
    @Column(name = "campanha_id")
    private Long campanhaId;

    @Convert(converter = TextoCifrado.class)
    @Column(nullable = false, length = 2000)
    private String endereco;

    @Column(nullable = false, length = 80)
    private String avisos;

    @Column(length = 200)
    private String falha;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    public CanalDiscord() { }

    public CanalDiscord(Long campanhaId) {
        this.campanhaId = campanhaId;
    }

    public Long getCampanhaId() { return campanhaId; }
    public String getEndereco() { return endereco; }
    public void setEndereco(String v) { this.endereco = v; }
    public List<String> avisos() { return avisos == null || avisos.isBlank() ? List.of() : List.of(avisos.split(",")); }
    public void setAvisos(List<String> v) { this.avisos = String.join(",", v); }
    public String getFalha() { return falha; }
    public void setFalha(String v) { this.falha = v; }
    public Instant getCriadoEm() { return criadoEm; }
}
