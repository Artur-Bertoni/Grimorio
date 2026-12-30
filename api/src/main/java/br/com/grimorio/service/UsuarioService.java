package br.com.grimorio.service;

import java.time.Instant;
import java.text.Collator;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.nio.charset.StandardCharsets;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.AmizadeRepo;
import br.com.grimorio.repo.BloqueioRepo;
import br.com.grimorio.repo.MembroRepo;
import br.com.grimorio.repo.MensagemChatRepo;
import br.com.grimorio.repo.PedidoEntradaRepo;
import br.com.grimorio.repo.PushInscricaoRepo;
import br.com.grimorio.repo.UsuarioRepo;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioService implements UserDetailsService {
    public static final int SENHA_MIN = 8;
    private static final int SENHA_MAX_BYTES = 72;
    private static final String NOVIDADES = "novidades-";

    private final UsuarioRepo repo;
    private final PasswordEncoder enc;
    private final MembroRepo membros;
    private final Social social;

    public record Social(PedidoEntradaRepo pedidos, AmizadeRepo amizades, BloqueioRepo bloqueios,
                         MensagemChatRepo mensagens, PushInscricaoRepo push) { }

    public UsuarioService(UsuarioRepo repo, PasswordEncoder enc, MembroRepo membros, PedidoEntradaRepo pedidos,
                          AmizadeRepo amizades, BloqueioRepo bloqueios, MensagemChatRepo mensagens, PushInscricaoRepo push) {
        this.repo = repo;
        this.enc = enc;
        this.membros = membros;
        this.social = new Social(pedidos, amizades, bloqueios, mensagens, push);
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String login) throws UsernameNotFoundException {
        Usuario u = repo.findByLoginIgnoreCase(login)
                .orElseThrow(() -> new UsernameNotFoundException("usuário não encontrado"));
        List<String> papeis = u.isAdmin() ? List.of("USUARIO", "ADMIN") : List.of("USUARIO");
        return User.withUsername(u.getLogin())
                .password(u.getSenhaHash())
                .roles(papeis.toArray(new String[0]))
                .disabled(!u.isAtivo())
                .accountLocked(u.estaBloqueada())
                .build();
    }

    @Transactional(readOnly = true)
    public Usuario porLogin(String login) {
        return repo.findByLoginIgnoreCase(login)
                .orElseThrow(() -> new IllegalStateException("usuário não encontrado: " + login));
    }

    @Transactional(readOnly = true)
    public Usuario achaPorLogin(String login) {
        String l = login == null ? "" : login.strip().replaceFirst("^@", "");
        return repo.findByLoginIgnoreCase(l).orElseThrow(() -> new IllegalArgumentException("não achei a conta " + (l.isEmpty() ? "sem login" : l)));
    }

    @Transactional(readOnly = true)
    public Usuario porId(Long id) {
        return buscar(id);
    }

    private Usuario buscar(Long id) {
        return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("usuário não encontrado"));
    }

    @Transactional(readOnly = true)
    public List<Usuario> todos() {
        Collator pt = Collator.getInstance(Locale.of("pt", "BR"));
        List<Usuario> l = new ArrayList<>(repo.findAllByOrderByPapelAscNomeAsc());
        l.sort(Comparator.comparing(Usuario::getPapel)
                .thenComparing(u -> u.getNome() == null || u.getNome().isBlank() ? u.getLogin() : u.getNome(), pt));
        return l;
    }

    @Transactional(readOnly = true)
    public long quantos() {
        return repo.count();
    }

    @Transactional
    public Usuario criar(String login, String nome, String senha, boolean admin) {
        return nova(login, nome, senha, admin, null);
    }

    @Transactional
    public Usuario criar(String login, String nome, String senha, boolean admin, Instant termosAceitosEm) {
        return nova(login, nome, senha, admin, termosAceitosEm);
    }

    private Usuario nova(String login, String nome, String senha, boolean admin, Instant termosAceitosEm) {
        String l = login == null ? "" : login.trim().toLowerCase();
        if (!l.matches("[a-z0-9._-]{3,40}"))
            throw new IllegalArgumentException("o login precisa ter de 3 a 40 caracteres, só com letras, números, ponto, hífen ou sublinhado");
        validaSenha(senha, l);
        if (repo.existsByLoginIgnoreCase(l))
            throw new IllegalArgumentException("esse login já existe");
        Usuario u = new Usuario();
        u.setLogin(l);
        u.setNome(nome == null || nome.isBlank() ? l : nome.trim());
        u.setSenhaHash(enc.encode(senha));
        u.setAdmin(admin);
        u.setTermosAceitosEm(termosAceitosEm);
        return repo.save(u);
    }

    @Transactional
    public void aceitaTermos(Long id) {
        Usuario u = buscar(id);
        u.setTermosAceitosEm(Instant.now());
        repo.save(u);
    }

    @Transactional
    public Usuario trocarLogin(Long id, String novo) {
        Usuario u = buscar(id);
        String l = novo == null ? "" : novo.trim().toLowerCase();
        if (!l.matches("[a-z0-9._-]{3,40}"))
            throw new IllegalArgumentException("o login precisa ter de 3 a 40 caracteres, só com letras, números, ponto, hífen ou sublinhado");
        if (l.equals(u.getLogin())) return u;
        if (!l.equalsIgnoreCase(u.getLogin()) && repo.existsByLoginIgnoreCase(l))
            throw new IllegalArgumentException("esse login já existe");
        if (!u.isSemSenha() && enc.matches(l, u.getSenhaHash()))
            throw new IllegalArgumentException("o login não pode ser igual à senha");
        u.setLogin(l);
        return repo.save(u);
    }

    public static void validaSenha(String senha, String login) {
        String s = senha == null ? "" : senha;
        if (s.codePointCount(0, s.length()) < SENHA_MIN)
            throw new IllegalArgumentException("a senha precisa de " + SENHA_MIN + " caracteres ou mais");
        if (s.getBytes(StandardCharsets.UTF_8).length > SENHA_MAX_BYTES)
            throw new IllegalArgumentException("a senha é longa demais; use até " + SENHA_MAX_BYTES + " caracteres");
        if (s.isBlank())
            throw new IllegalArgumentException("a senha não pode ser só espaços");
        if (login != null && s.strip().equalsIgnoreCase(login.strip()))
            throw new IllegalArgumentException("a senha não pode ser igual ao login");
        if (SenhasComuns.contem(s.strip()))
            throw new IllegalArgumentException("essa senha é muito comum e fácil de adivinhar; escolha outra");
    }

    public boolean conferirSenha(Long id, String senha) {
        if (senha == null || senha.isEmpty()) return false;
        return enc.matches(senha, buscar(id).getSenhaHash());
    }

    @Transactional
    public void trocarSenha(Long id, String senha) {
        Usuario u = buscar(id);
        validaSenha(senha, u.getLogin());
        u.setSenhaHash(enc.encode(senha));
        u.setSemSenha(false);
        repo.save(u);
    }

    private static final java.util.regex.Pattern EMAIL = java.util.regex.Pattern.compile("[^@\\s]{1,100}@[^@\\s]{1,90}\\.[^@\\s]{1,10}");
    private static final java.time.Duration VALIDADE_RESET = java.time.Duration.ofHours(1);
    private final java.security.SecureRandom sorte = new java.security.SecureRandom();

    @Transactional
    public void definirEmail(Long id, String email) {
        Usuario u = buscar(id);
        String e = email == null ? "" : email.trim();
        if (e.isEmpty()) { u.setEmail(null); u.setEmailConfirmado(false); u.setEmailTokenHash(null); repo.save(u); return; }
        if (e.length() > 200 || !EMAIL.matcher(e).matches()) throw new IllegalArgumentException("esse e-mail parece errado");
        repo.findByEmailIgnoreCase(e).filter(o -> !o.getId().equals(id)).ifPresent(o -> {
            throw new IllegalArgumentException("esse e-mail já está em outra conta"); });
        if (!e.equalsIgnoreCase(u.getEmail() == null ? "" : u.getEmail())) {
            u.setEmailConfirmado(false);
            u.setEmailTokenHash(null);
            u.setEmailTokenAte(null);
        }
        u.setEmail(e);
        repo.save(u);
    }

    private static final java.time.Duration VALIDADE_CONFIRMACAO = java.time.Duration.ofDays(2);

    @Transactional
    public java.util.Optional<String> tokenDeConfirmacao(Long id) {
        Usuario u = buscar(id);
        if (u.getEmail() == null || u.getEmail().isBlank() || u.isEmailConfirmado()) return java.util.Optional.empty();
        byte[] b = new byte[32];
        sorte.nextBytes(b);
        String token = java.util.HexFormat.of().formatHex(b);
        u.setEmailTokenHash(sha256(token));
        u.setEmailTokenAte(java.time.Instant.now().plus(VALIDADE_CONFIRMACAO));
        repo.save(u);
        return java.util.Optional.of(token);
    }

    @Transactional
    public Usuario confirmarEmail(String token) {
        String t = token == null ? "" : token.trim();
        Usuario u = t.isEmpty() ? null : repo.findByEmailTokenHash(sha256(t)).orElse(null);
        if (u == null || u.getEmailTokenAte() == null || u.getEmailTokenAte().isBefore(java.time.Instant.now()))
            throw new IllegalArgumentException("este link de confirmação venceu ou já foi usado; peça outro em Configurações › Conta");
        u.setEmailConfirmado(true);
        u.setEmailTokenHash(null);
        u.setEmailTokenAte(null);
        return repo.save(u);
    }

    public static boolean emailValido(Usuario u, boolean envioConfigurado) {
        return u.getEmail() != null && !u.getEmail().isBlank() && (u.isEmailConfirmado() || !envioConfigurado);
    }

    public static final int BIO_MAX = 600;
    public static final int SISTEMAS_MAX = 12;
    public static final int SISTEMA_MAX = 40;

    private static String sistemasValidos(java.util.List<String> sistemas) {
        java.util.LinkedHashMap<String, String> unicos = new java.util.LinkedHashMap<>();
        for (String x : sistemas) {
            String t = x == null ? "" : x.replaceAll("\\s+", " ").strip();
            if (!t.isEmpty()) unicos.putIfAbsent(t.toLowerCase(java.util.Locale.ROOT), CorteDeTexto.corta(t, SISTEMA_MAX));
        }
        if (unicos.size() > SISTEMAS_MAX) throw new IllegalArgumentException("escolha até " + SISTEMAS_MAX + " sistemas");
        return unicos.isEmpty() ? null : String.join("\n", unicos.values());
    }

    @Transactional
    public void definirPerfil(Long id, String bio, java.util.List<String> sistemas, Boolean perfilTodas) {
        Usuario u = buscar(id);
        if (bio != null) {
            String b = bio.strip();
            if (b.codePointCount(0, b.length()) > BIO_MAX) throw new IllegalArgumentException("a apresentação passa de " + BIO_MAX + " caracteres");
            u.setBio(b.isEmpty() ? null : b);
        }
        if (sistemas != null) u.setSistemas(sistemasValidos(sistemas));
        if (perfilTodas != null) u.setPerfilTodas(perfilTodas);
        repo.save(u);
    }

    /* ---------- CONTATO E CONTAS DE FORA ---------- */

    public static final String DISCORD = "discord";
    public static final String GOOGLE = "google";

    private static final java.util.regex.Pattern TELEFONE = java.util.regex.Pattern.compile("\\+?\\d{8,15}");

    public static String telefoneValido(String telefone) {
        String t = telefone == null ? "" : telefone.replaceAll("[\\s().-]", "");
        if (t.isEmpty()) return null;
        if (!TELEFONE.matcher(t).matches())
            throw new IllegalArgumentException("o telefone precisa do DDD e só de números, como +55 11 91234-5678");
        if (!t.startsWith("+")) t = "+55" + t;
        if (t.length() > 16) throw new IllegalArgumentException("o telefone tem números demais");
        return t;
    }

    public static final List<String> NOTIFICACOES = List.of(
            "push.pedido", "email.pedido", "push.decidido", "email.decidido", "push.sessao", "email.sessao", "push.amizade", "push.mensagem", "push.grupo", "push.festa", "email.festa");

    public static Map<String, Boolean> notificacoes(Usuario u) {
        Map<String, Boolean> m = new java.util.LinkedHashMap<>();
        for (String k : NOTIFICACOES) m.put(k, u.querNotificacao(k));
        return m;
    }

    @Transactional
    public void definirFuso(Long id, String fuso) {
        if (fuso.length() > 60 || !java.time.ZoneId.getAvailableZoneIds().contains(fuso)) return;
        Usuario u = buscar(id);
        u.setFuso(fuso);
        repo.save(u);
    }

    @Transactional
    public void definirIdioma(Long id, String idioma) {
        if (!Idioma.existe(idioma)) throw new IllegalArgumentException("idioma desconhecido");
        Usuario u = buscar(id);
        u.setIdioma(idioma);
        repo.save(u);
    }

    @Transactional
    public void definirNotificacoes(Long id, Map<String, Boolean> escolhas) {
        Usuario u = buscar(id);
        Map<String, Boolean> m = notificacoes(u);
        for (Map.Entry<String, Boolean> e : escolhas.entrySet()) {
            if (!NOTIFICACOES.contains(e.getKey())) throw new IllegalArgumentException("notificação desconhecida");
            if (e.getValue() != null) m.put(e.getKey(), e.getValue());
        }
        u.setNotificacoesFora(String.join(",", m.entrySet().stream().filter(e -> !e.getValue()).map(Map.Entry::getKey).toList()));
        repo.save(u);
    }

    @Transactional
    public void definirExibicao(Long id, Boolean whatsapp, Boolean discord, Boolean google, String tema) {
        Usuario u = buscar(id);
        if (whatsapp != null) u.setMostraWhatsapp(whatsapp);
        if (discord != null) u.setMostraDiscord(discord);
        if (google != null) u.setMostraGoogle(google);
        if (tema != null) {
            String t = tema.strip();
            if (!t.isEmpty() && !TEMA.matcher(t).matches()) throw new IllegalArgumentException("tema desconhecido");
            u.setPerfilTema(t.isEmpty() ? null : t);
        }
        repo.save(u);
    }

    private static final java.util.regex.Pattern TEMA = java.util.regex.Pattern.compile("[a-z][a-z0-9-]{0,39}");

    @Transactional
    public void definirTelefone(Long id, String telefone) {
        Usuario u = buscar(id);
        u.setTelefone(telefoneValido(telefone));
        repo.save(u);
    }

    public static class JaLigada extends IllegalArgumentException {
        public JaLigada() { super("essa conta de fora já está ligada a outra conta do Grimório"); }
    }

    private java.util.Optional<Usuario> achaPorFora(String provedor, String externo) {
        return switch (provedor) {
            case DISCORD -> repo.findByDiscordId(externo);
            case GOOGLE -> repo.findByGoogleId(externo);
            default -> throw new IllegalArgumentException("entrada desconhecida");
        };
    }

    private static void poeFora(Usuario u, String provedor, String externo, String nome, String email) {
        if (DISCORD.equals(provedor)) {
            u.setDiscordId(externo);
            u.setDiscordNome(externo == null ? null : CorteDeTexto.corta(nome, 64));
        } else if (GOOGLE.equals(provedor)) {
            u.setGoogleId(externo);
            u.setGoogleNome(externo == null ? null : CorteDeTexto.corta(nome, 100));
            boolean valido = externo != null && email != null && email.length() <= 200 && EMAIL.matcher(email).matches();
            u.setGoogleEmail(valido ? email : null);
            if (externo == null) u.setMostraGoogle(false);
        } else {
            throw new IllegalArgumentException("entrada desconhecida");
        }
    }

    private void aproveitaEmail(Usuario u, String email) {
        if (email == null || email.isBlank() || email.length() > 200 || !EMAIL.matcher(email).matches()) return;
        if (repo.findByEmailIgnoreCase(email).filter(o -> !o.getId().equals(u.getId())).isPresent()) return;
        String atual = u.getEmail() == null ? "" : u.getEmail();
        if (atual.isBlank()) u.setEmail(email);
        else if (!atual.equalsIgnoreCase(email)) return;
        u.setEmailConfirmado(true);
        u.setEmailTokenHash(null);
        u.setEmailTokenAte(null);
    }

    @Transactional
    public void ligarFora(String provedor, Long id, String externo, String nome, String email) {
        Usuario u = buscar(id);
        achaPorFora(provedor, externo).filter(o -> !o.getId().equals(id)).ifPresent(o -> { throw new JaLigada(); });
        poeFora(u, provedor, externo, nome, email);
        aproveitaEmail(u, email);
        repo.save(u);
    }

    @Transactional
    public void atualizarFora(String provedor, Long id, String nome, String email) {
        Usuario u = buscar(id);
        String externo = DISCORD.equals(provedor) ? u.getDiscordId() : u.getGoogleId();
        if (externo == null) return;
        poeFora(u, provedor, externo, nome, email);
        repo.save(u);
    }

    @Transactional
    public void desligarFora(String provedor, Long id) {
        Usuario u = buscar(id);
        if (u.isSemSenha()) throw new IllegalArgumentException("crie uma senha antes, para não perder o acesso à conta");
        poeFora(u, provedor, null, null, null);
        repo.save(u);
    }

    @Transactional
    public Usuario criarPorFora(String provedor, String login, String externo, String nome, String email, boolean admin,
                                boolean usaONome) {
        if (achaPorFora(provedor, externo).isPresent()) throw new JaLigada();
        byte[] b = new byte[24];
        sorte.nextBytes(b);
        Usuario u = nova(login, usaONome ? nome : null, java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(b), admin, Instant.now());
        poeFora(u, provedor, externo, nome, email);
        u.setSemSenha(true);
        u = repo.save(u);
        aproveitaEmail(u, email);
        return repo.save(u);
    }

    @Transactional(readOnly = true)
    public java.util.Optional<Usuario> porFora(String provedor, String externo) {
        return achaPorFora(provedor, externo);
    }

    @Transactional(readOnly = true)
    public boolean emailEmUso(String email) {
        return email != null && !email.isBlank() && repo.findByEmailIgnoreCase(email.trim()).isPresent();
    }

    @Transactional(readOnly = true)
    public boolean existeLogin(String login) {
        return repo.existsByLoginIgnoreCase(login);
    }

    @Transactional
    public String trocarFoto(Long id, String hash) {
        Usuario u = buscar(id);
        String antes = u.getFoto();
        u.setFoto(hash);
        repo.save(u);
        return antes;
    }

    @Transactional(readOnly = true)
    public boolean fotoEmUso(String hash) {
        return hash != null && repo.existsByFoto(hash);
    }

    @Transactional
    public java.util.Optional<java.util.Map.Entry<Usuario, String>> pedirRedefinicao(String loginOuEmail) {
        String k = loginOuEmail == null ? "" : loginOuEmail.trim();
        if (k.isEmpty()) return java.util.Optional.empty();
        java.util.Optional<Usuario> achou = k.contains("@") ? repo.findByEmailIgnoreCase(k) : repo.findByLoginIgnoreCase(k);
        return achou.filter(u -> u.isAtivo() && u.getEmail() != null && !u.getEmail().isBlank()).map(u -> {
            byte[] b = new byte[32];
            sorte.nextBytes(b);
            String token = java.util.HexFormat.of().formatHex(b);
            u.setResetHash(sha256(token));
            u.setResetAte(java.time.Instant.now().plus(VALIDADE_RESET));
            repo.save(u);
            return java.util.Map.entry(u, token);
        });
    }

    @Transactional
    public Usuario redefinir(String token, String senha) {
        String t = token == null ? "" : token.trim();
        Usuario u = t.isEmpty() ? null : repo.findByResetHash(sha256(t)).orElse(null);
        if (u == null || u.getResetAte() == null || u.getResetAte().isBefore(java.time.Instant.now()))
            throw new IllegalArgumentException("este link de redefinição venceu ou já foi usado; peça outro");
        validaSenha(senha, u.getLogin());
        u.setSenhaHash(enc.encode(senha));
        u.setResetHash(null);
        u.setResetAte(null);
        return repo.save(u);
    }

    private static String sha256(String s) {
        try {
            return java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256")
                    .digest(s.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }

    @Transactional
    public void marcarTour(Long id, String tour) {
        if (tour == null || !tour.matches("guia-(?:inicio|m|j)-[a-z]{1,12}|passos-\\d{1,12}|aviso-apoio|aviso-instalar|novidades-\\d{3,4}-[a-z0-9-]{1,40}")) return;
        Usuario u = buscar(id);
        java.util.Set<String> vistos = new java.util.TreeSet<>(toursVistos(u));
        if (tour.startsWith(NOVIDADES)) vistos.removeIf(v -> v.startsWith(NOVIDADES) && !v.equals(tour));
        String junto = String.join(",", vistos);
        if (vistos.add(tour) && junto.length() + tour.length() < 990) { u.setTours(String.join(",", vistos)); repo.save(u); }
    }

    public static java.util.List<String> toursVistos(Usuario u) {
        String t = u.getTours();
        return t == null || t.isBlank() ? java.util.List.of() : java.util.List.of(t.split(","));
    }

    @Transactional
    public void renomear(Long id, String nome) {
        Usuario u = buscar(id);
        if (nome != null && !nome.isBlank()) u.setNome(nome.trim());
        repo.save(u);
    }

    @Transactional
    public void ativo(Long id, boolean ativo) {
        Usuario u = buscar(id);
        if (u.isAdmin() && !ativo) throw new IllegalArgumentException("não dá para desativar um administrador");
        u.setAtivo(ativo);
        repo.save(u);
    }

    @Transactional
    public Usuario apoiador(Long id, boolean apoiador) {
        Usuario u = buscar(id);
        u.setApoiador(apoiador);
        return repo.save(u);
    }

    @Transactional
    public Usuario bloquear(Long id, Instant ate, String motivo) {
        Usuario u = buscar(id);
        if (u.isAdmin()) throw new IllegalArgumentException("tire a administração antes de bloquear");
        String m = motivo == null ? "" : motivo.replaceAll("\\s+", " ").strip();
        if (m.length() < 5) throw new IllegalArgumentException("escreva o motivo: a pessoa vai vê-lo ao entrar");
        if (ate != null && !ate.isAfter(Instant.now())) throw new IllegalArgumentException("o fim do bloqueio precisa ser no futuro");
        u.bloqueia(ate, CorteDeTexto.corta(m, 300));
        return repo.save(u);
    }

    @Transactional
    public void desbloquear(Long id) {
        Usuario u = buscar(id);
        u.desbloqueia();
        repo.save(u);
    }

    @Transactional
    public void mostraApoio(Long id, boolean v) {
        Usuario u = buscar(id);
        u.setMostraApoio(v);
        repo.save(u);
    }

    @Transactional
    public void admin(Long id, boolean admin) {
        Usuario u = buscar(id);
        if (!admin && repo.countByAdminTrue() <= 1 && u.isAdmin())
            throw new IllegalArgumentException("o sistema precisa de ao menos um administrador");
        u.setAdmin(admin);
        repo.save(u);
    }

    @Transactional
    public void remover(Long id) {
        Usuario u = buscar(id);
        if (u.isAdmin()) throw new IllegalArgumentException("tire o administrador antes de remover");
        membros.deleteByUsuarioId(id);
        social.pedidos().deleteByUsuarioId(id);
        social.amizades().apagaDe(id);
        social.bloqueios().apagaDe(id);
        social.mensagens().apagaDe(id);
        social.push().deleteByUsuarioId(id);
        repo.delete(u);
    }
}
