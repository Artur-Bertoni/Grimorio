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

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean apoiador = false;

    @Column(name = "mostra_apoio", nullable = false, columnDefinition = "boolean not null default true")
    private boolean mostraApoio = true;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean bloqueada = false;

    @Column(name = "bloqueada_ate")
    private Instant bloqueadaAte;

    @Column(name = "bloqueio_motivo", length = 300)
    private String bloqueioMotivo;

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

    @Column(length = 64)
    private String foto;

    @Column(length = 1000)
    private String bio;

    @Column(length = 1000)
    private String sistemas;

    @Column(name = "perfil_todas", nullable = false, columnDefinition = "boolean not null default false")
    private boolean perfilTodas = false;

    @Column(name = "email_confirmado", nullable = false, columnDefinition = "boolean not null default false")
    private boolean emailConfirmado = false;

    @Column(length = 20)
    private String telefone;

    @Column(name = "discord_id", length = 32)
    private String discordId;

    @Column(name = "discord_nome", length = 64)
    private String discordNome;

    @Column(name = "google_id", length = 64)
    private String googleId;

    @Column(name = "google_nome", length = 100)
    private String googleNome;

    @Column(name = "google_email", length = 254)
    private String googleEmail;

    @Column(name = "mostra_whatsapp", nullable = false, columnDefinition = "boolean not null default true")
    private boolean mostraWhatsapp = true;

    @Column(name = "mostra_discord", nullable = false, columnDefinition = "boolean not null default true")
    private boolean mostraDiscord = true;

    @Column(name = "mostra_google", nullable = false, columnDefinition = "boolean not null default false")
    private boolean mostraGoogle = false;

    @Column(name = "perfil_tema", length = 40)
    private String perfilTema;

    @Column(name = "notificacoes_fora", nullable = false, length = 400, columnDefinition = "varchar(400) not null default ''")
    private String notificacoesFora = "";

    @Column(length = 5)
    private String idioma;

    @Column(length = 60)
    private String fuso;

    @Column(name = "festa_avisada", length = 24)
    private String festaAvisada;

    @Column(name = "sem_senha", nullable = false, columnDefinition = "boolean not null default false")
    private boolean semSenha = false;

    @Column(name = "email_token_hash", length = 64)
    private String emailTokenHash;

    @Column(name = "email_token_ate")
    private Instant emailTokenAte;

    public String getTelefone() { return telefone; }
    public void setTelefone(String v) { this.telefone = v; }
    public String getDiscordId() { return discordId; }
    public void setDiscordId(String v) { this.discordId = v; }
    public String getDiscordNome() { return discordNome; }
    public void setDiscordNome(String v) { this.discordNome = v; }
    public String getGoogleId() { return googleId; }
    public void setGoogleId(String v) { this.googleId = v; }
    public String getGoogleNome() { return googleNome; }
    public void setGoogleNome(String v) { this.googleNome = v; }
    public String getGoogleEmail() { return googleEmail; }
    public void setGoogleEmail(String v) { this.googleEmail = v; }
    public boolean isMostraWhatsapp() { return mostraWhatsapp; }
    public void setMostraWhatsapp(boolean v) { this.mostraWhatsapp = v; }
    public boolean isMostraDiscord() { return mostraDiscord; }
    public void setMostraDiscord(boolean v) { this.mostraDiscord = v; }
    public String getNotificacoesFora() { return notificacoesFora == null ? "" : notificacoesFora; }
    public void setNotificacoesFora(String v) { this.notificacoesFora = v == null ? "" : v; }
    public boolean querNotificacao(String chave) {
        return !java.util.Arrays.asList(getNotificacoesFora().split(",")).contains(chave);
    }
    public String getIdioma() { return idioma; }
    public void setIdioma(String idioma) { this.idioma = idioma; }
    public String getFuso() { return fuso; }
    public void setFuso(String fuso) { this.fuso = fuso; }
    public String getFestaAvisada() { return festaAvisada; }
    public boolean isMostraGoogle() { return mostraGoogle; }
    public void setMostraGoogle(boolean v) { this.mostraGoogle = v; }
    public String getPerfilTema() { return perfilTema; }
    public void setPerfilTema(String v) { this.perfilTema = v; }
    public boolean isSemSenha() { return semSenha; }
    public void setSemSenha(boolean v) { this.semSenha = v; }
    public String getFoto() { return foto; }
    public void setFoto(String foto) { this.foto = foto; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getSistemas() { return sistemas; }
    public void setSistemas(String sistemas) { this.sistemas = sistemas; }
    public boolean isPerfilTodas() { return perfilTodas; }
    public void setPerfilTodas(boolean v) { this.perfilTodas = v; }
    public boolean isEmailConfirmado() { return emailConfirmado; }
    public void setEmailConfirmado(boolean v) { this.emailConfirmado = v; }
    public String getEmailTokenHash() { return emailTokenHash; }
    public void setEmailTokenHash(String v) { this.emailTokenHash = v; }
    public Instant getEmailTokenAte() { return emailTokenAte; }
    public void setEmailTokenAte(Instant v) { this.emailTokenAte = v; }
    public String nomeVisivel() { return nome == null || nome.isBlank() ? login : nome; }
    public java.util.List<String> listaDeSistemas() {
        return sistemas == null || sistemas.isBlank() ? java.util.List.of() : java.util.List.of(sistemas.split("\n"));
    }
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
    public boolean isApoiador() { return apoiador; }
    public void setApoiador(boolean v) { this.apoiador = v; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
    public boolean isMostraApoio() { return mostraApoio; }
    public void setMostraApoio(boolean v) { this.mostraApoio = v; }
    public Instant getBloqueadaAte() { return bloqueadaAte; }
    public String getBloqueioMotivo() { return bloqueioMotivo; }
    public boolean estaBloqueada() {
        return bloqueada && (bloqueadaAte == null || bloqueadaAte.isAfter(Instant.now()));
    }
    public void bloqueia(Instant ate, String motivo) {
        this.bloqueada = true;
        this.bloqueadaAte = ate;
        this.bloqueioMotivo = motivo;
    }
    public void desbloqueia() {
        this.bloqueada = false;
        this.bloqueadaAte = null;
        this.bloqueioMotivo = null;
    }
    public java.util.List<String> selos() {
        java.util.List<String> l = new java.util.ArrayList<>(2);
        if (admin) l.add("admin");
        if (apoiador && mostraApoio) l.add("apoio");
        return l;
    }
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
