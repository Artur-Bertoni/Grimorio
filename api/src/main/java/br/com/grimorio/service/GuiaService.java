package br.com.grimorio.service;

import br.com.grimorio.model.Guia;
import br.com.grimorio.repo.GuiaRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class GuiaService {
    private static final int LIMITE = 200 * 1024;
    private static final Pattern SLUG = Pattern.compile("[a-z0-9]+(?:-[a-z0-9]+)*");
    private static final Pattern DATA = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");
    private static final String SEPARADOR = "---";
    private static final String TITULO = "titulo";
    private static final String DESCRICAO = "descricao";
    private static final String PUBLICADO = "publicado";
    private static final String ATUALIZADO = "atualizado";
    private static final String RASCUNHO = "rascunho";

    private final GuiaRepo repo;

    public GuiaService(GuiaRepo repo) {
        this.repo = repo;
    }

    public static String slugDoArquivo(String nome) {
        String n = nome == null ? "" : nome.replace('\\', '/');
        n = n.substring(n.lastIndexOf('/') + 1).toLowerCase(Locale.ROOT);
        if (n.endsWith(".markdown")) n = n.substring(0, n.length() - 9);
        else if (n.endsWith(".md")) n = n.substring(0, n.length() - 3);
        else throw new IllegalArgumentException("o guia precisa ser um arquivo .md");
        if (n.length() > 80 || !SLUG.matcher(n).matches())
            throw new IllegalArgumentException("o nome do arquivo vira o endereço: use só letras minúsculas sem acento, números e hífen");
        return n;
    }

    @Transactional
    public Map<String, Object> salvar(String nomeArquivo, byte[] bytes) {
        String slug = slugDoArquivo(nomeArquivo);
        if (bytes.length > LIMITE) throw new IllegalArgumentException("o guia passa de 200 KB");
        String texto = new String(bytes, StandardCharsets.UTF_8);
        if (texto.startsWith("﻿")) texto = texto.substring(1);
        texto = texto.replace("\r\n", "\n").replace('\r', '\n');
        Map<String, String> meta = cabecalho(texto);
        String titulo = obrigatorio(meta, TITULO, 200);
        String descricao = obrigatorio(meta, DESCRICAO, 400);
        String atualizado = data(meta, ATUALIZADO, true);
        data(meta, PUBLICADO, false);
        Guia g = repo.findById(slug).orElseGet(Guia::new);
        g.setSlug(slug);
        g.setTitulo(titulo);
        g.setDescricao(descricao);
        g.setAtualizado(atualizado);
        g.setRascunho("true".equalsIgnoreCase(meta.getOrDefault(RASCUNHO, "")));
        g.setConteudo(texto);
        g.setEnviadoEm(Instant.now());
        return resumo(repo.save(g));
    }

    private static Map<String, String> cabecalho(String texto) {
        if (!texto.startsWith(SEPARADOR + "\n"))
            throw new IllegalArgumentException("o guia precisa começar pelo cabeçalho entre linhas ---");
        int fim = texto.indexOf("\n" + SEPARADOR + "\n", SEPARADOR.length());
        if (fim < 0 && texto.endsWith("\n" + SEPARADOR)) fim = texto.length() - SEPARADOR.length() - 1;
        if (fim < 0) throw new IllegalArgumentException("o cabeçalho do guia não fecha com uma linha ---");
        Map<String, String> meta = new HashMap<>();
        for (String linha : texto.substring(SEPARADOR.length() + 1, fim).split("\n")) {
            int p = linha.indexOf(':');
            if (p <= 0) continue;
            String v = linha.substring(p + 1).trim();
            if (v.length() >= 2 && (v.startsWith("\"") && v.endsWith("\"") || v.startsWith("'") && v.endsWith("'")))
                v = v.substring(1, v.length() - 1);
            meta.put(linha.substring(0, p).trim().toLowerCase(Locale.ROOT), v);
        }
        return meta;
    }

    private static String obrigatorio(Map<String, String> meta, String chave, int max) {
        String v = meta.getOrDefault(chave, "").trim();
        if (v.isEmpty()) throw new IllegalArgumentException("falta \"" + chave + "\" no cabeçalho do guia");
        if (v.length() > max) throw new IllegalArgumentException("\"" + chave + "\" passa de " + max + " caracteres");
        return v;
    }

    private static String data(Map<String, String> meta, String chave, boolean obrig) {
        String v = meta.getOrDefault(chave, "").trim();
        if (v.isEmpty()) {
            if (obrig) throw new IllegalArgumentException("falta \"" + chave + "\" no cabeçalho do guia");
            return v;
        }
        try {
            if (!DATA.matcher(v).matches()) throw new DateTimeParseException(v, v, 0);
            LocalDate.parse(v);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("\"" + chave + "\" precisa ser uma data no formato AAAA-MM-DD");
        }
        return v;
    }

    private static Map<String, Object> resumo(Guia g) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("slug", g.getSlug());
        r.put(TITULO, g.getTitulo());
        r.put(DESCRICAO, g.getDescricao());
        r.put(ATUALIZADO, g.getAtualizado());
        r.put(RASCUNHO, g.isRascunho());
        r.put("tamanho", g.getConteudo().getBytes(StandardCharsets.UTF_8).length);
        r.put("enviadoEm", g.getEnviadoEm().toString());
        return r;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listar() {
        List<Map<String, Object>> l = new ArrayList<>();
        for (Guia g : repo.findAllByOrderBySlugAsc()) l.add(resumo(g));
        return l;
    }

    @Transactional(readOnly = true)
    public Optional<String> original(String slug) {
        return repo.findById(slug).map(Guia::getConteudo);
    }

    @Transactional
    public void remover(String slug) {
        if (!repo.existsById(slug)) throw new IllegalArgumentException("guia não encontrado");
        repo.deleteById(slug);
    }

    @Transactional(readOnly = true)
    public String listaParaPagina(boolean comRascunhos) {
        StringBuilder sb = new StringBuilder();
        for (Guia g : repo.findAllByOrderBySlugAsc()) {
            if (g.isRascunho() && !comRascunhos) continue;
            sb.append(g.getSlug()).append('\t').append(g.getAtualizado()).append('\t').append(g.isRascunho() ? "1" : "0")
              .append('\t').append(campo(g.getTitulo())).append('\t').append(campo(g.getDescricao())).append('\n');
        }
        return protegeModelo(sb.toString());
    }

    @Transactional(readOnly = true)
    public Optional<String> textoParaPagina(String slug, boolean comRascunhos) {
        return repo.findById(slug).filter(g -> comRascunhos || !g.isRascunho()).map(g -> protegeModelo(g.getConteudo()));
    }

    private static String campo(String s) {
        return s.replace('\t', ' ').replace('\n', ' ');
    }

    private static String protegeModelo(String s) {
        return s.replace("{{", "{{\"{{\"}}");
    }
}
