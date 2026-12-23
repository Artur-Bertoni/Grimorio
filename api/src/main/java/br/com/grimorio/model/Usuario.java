package br.com.grimorio.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "usuario")
public class Usuario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String login;

    @Column(nullable = false, length = 80)
    private String nome;

    @Column(name = "senha_hash", nullable = false, length = 100)
    private String senhaHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Papel papel = Papel.JOGADOR;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean admin = false;

    @Column(nullable = false, columnDefinition = "boolean not null default true")
    private boolean ativo = true;

    @Column(name = "criado_em", nullable = false)
    private Instant criadoEm = Instant.now();

    @Column(length = 200)
    private String email;

    @Column(name = "reset_hash", length = 64)
    private String resetHash;

    @Column(name = "reset_ate")
    private Instant resetAte;

    @Column(length = 1000)
    private String tours;

    @Column(name = "termos_aceitos_em")
    private Instant termosAceitosEm;

    @Column(name = "totp_segredo", length = 200)
    private String totpSegredo;

    @Column(name = "totp_passo")
    private Long totpPasso;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getLogin() { return login; }
    public void setLogin(String login) { this.login = login; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getSenhaHash() { return senhaHash; }
    public void setSenhaHash(String senhaHash) { this.senhaHash = senhaHash; }
    public Papel getPapel() { return papel; }
    public void setPapel(Papel papel) { this.papel = papel; }
    public boolean isAdmin() { return admin; }
    public void setAdmin(boolean admin) { this.admin = admin; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
    public Instant getCriadoEm() { return criadoEm; }
    public void setCriadoEm(Instant criadoEm) { this.criadoEm = criadoEm; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getTotpSegredo() { return totpSegredo; }
    public void setTotpSegredo(String totpSegredo) { this.totpSegredo = totpSegredo; }
    public Long getTotpPasso() { return totpPasso; }
    public void setTotpPasso(Long totpPasso) { this.totpPasso = totpPasso; }
    public boolean temDuasEtapas() { return totpSegredo != null && !totpSegredo.isBlank(); }
    public String getResetHash() { return resetHash; }
    public void setResetHash(String resetHash) { this.resetHash = resetHash; }
    public Instant getTermosAceitosEm() { return termosAceitosEm; }
    public void setTermosAceitosEm(Instant termosAceitosEm) { this.termosAceitosEm = termosAceitosEm; }
    public Instant getResetAte() { return resetAte; }
    public void setResetAte(Instant resetAte) { this.resetAte = resetAte; }
    public String getTours() { return tours; }
    public void setTours(String tours) { this.tours = tours; }
}
