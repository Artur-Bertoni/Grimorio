package br.com.grimorio.service;

import java.time.Instant;
import java.text.Collator;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.nio.charset.StandardCharsets;
import br.com.grimorio.model.Usuario;
import br.com.grimorio.repo.MembroRepo;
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

    public UsuarioService(UsuarioRepo repo, PasswordEncoder enc, MembroRepo membros) {
        this.repo = repo;
        this.enc = enc;
        this.membros = membros;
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
                .build();
    }

    @Transactional(readOnly = true)
    public Usuario porLogin(String login) {
        return repo.findByLoginIgnoreCase(login)
                .orElseThrow(() -> new IllegalStateException("usuário não encontrado: " + login));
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
        repo.save(u);
    }

    private static final java.util.regex.Pattern EMAIL = java.util.regex.Pattern.compile("[^@\\s]{1,100}@[^@\\s]{1,90}\\.[^@\\s]{1,10}");
    private static final java.time.Duration VALIDADE_RESET = java.time.Duration.ofHours(1);
    private final java.security.SecureRandom sorte = new java.security.SecureRandom();

    @Transactional
    public void definirEmail(Long id, String email) {
        Usuario u = buscar(id);
        String e = email == null ? "" : email.trim();
        if (e.isEmpty()) { u.setEmail(null); repo.save(u); return; }
        if (e.length() > 200 || !EMAIL.matcher(e).matches()) throw new IllegalArgumentException("esse e-mail parece errado");
        repo.findByEmailIgnoreCase(e).filter(o -> !o.getId().equals(id)).ifPresent(o -> {
            throw new IllegalArgumentException("esse e-mail já está em outra conta"); });
        u.setEmail(e);
        repo.save(u);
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
        if (tour == null || !tour.matches("guia-(?:inicio|m|j)-[a-z]{1,12}|passos-\\d{1,12}|aviso-apoio|novidades-\\d{3,4}-[a-z0-9-]{1,40}")) return;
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
        repo.delete(u);
    }
}
