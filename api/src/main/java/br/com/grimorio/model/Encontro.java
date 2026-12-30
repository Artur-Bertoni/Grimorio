package br.com.grimorio.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;

@Entity
@Table(name = "encontro", indexes = {
        @Index(name = "ix_encontro_campanha", columnList = "campanha_id, quando"),
        @Index(name = "ix_encontro_quando", columnList = "quando")})
public class Encontro {
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final LocalTime HORA_DA_VESPERA = LocalTime.of(17, 0);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "campanha_id", nullable = false)
    private Long campanhaId;

    @Column(name = "sessao_id", length = 60)
    private String sessaoId;

    @Column(nullable = false, length = 120)
    private String titulo;

    @Column(nullable = false)
    private Instant quando;

    @Column(nullable = false)
    private int minutos = 240;

    @Column(length = 500)
    private String nota;

    @Column(name = "aviso_dia", nullable = false)
    private boolean avisoDia;

    @Column(nullable = false)
    private int versao;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    public Long getId() { return id; }
    public Long getCampanhaId() { return campanhaId; }
    public void setCampanhaId(Long v) { this.campanhaId = v; }
    public String getSessaoId() { return sessaoId; }
    public void setSessaoId(String v) { this.sessaoId = v; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String v) { this.titulo = v; }
    public Instant getQuando() { return quando; }
    public int getMinutos() { return minutos; }
    public void setMinutos(int v) { this.minutos = v; }
    public String getNota() { return nota; }
    public void setNota(String v) { this.nota = v; }
    public boolean isAvisoDia() { return avisoDia; }
    public void setAvisoDia(boolean v) { this.avisoDia = v; }
    public int getVersao() { return versao; }
    public void setVersao(int v) { this.versao = v; }
    public Instant getCriadoEm() { return criadoEm; }

    public Instant fim() { return quando.plus(Duration.ofMinutes(minutos)); }

    public void marca(Instant quando) {
        this.quando = quando;
        this.avisoDia = !Instant.now().isBefore(horaDoAvisoDia());
    }

    public Instant horaDoAvisoDia() {
        Instant umDia = quando.minus(Duration.ofHours(24));
        Instant vespera = quando.atZone(FUSO).toLocalDate().minusDays(1).atTime(HORA_DA_VESPERA).atZone(FUSO).toInstant();
        return umDia.isBefore(vespera) ? umDia : vespera;
    }
}
