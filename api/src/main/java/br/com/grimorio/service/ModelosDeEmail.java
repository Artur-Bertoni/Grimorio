package br.com.grimorio.service;

import br.com.grimorio.config.AppProps;
import br.com.grimorio.service.social.EntradaExterna;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class ModelosDeEmail {

    public record Carta(String assunto, String texto, String html) { }

    private static final Pattern NOME = Pattern.compile("(?:[a-z]{2}/)?[a-z][a-z-]{0,40}");
    private static final Pattern SECAO = Pattern.compile("\\{\\{#([a-z]+)}}(.*?)\\{\\{/\\1}}", Pattern.DOTALL);
    private static final Pattern MARCA = Pattern.compile("\\{\\{\\{([a-z]+)}}}|\\{\\{([a-z]+)}}");
    private static final Pattern TITULO = Pattern.compile("<title>(.*?)</title>\\s*", Pattern.DOTALL);
    private static final Pattern LINK = Pattern.compile("<a href=\"([^\"]*)\"[^>]*>([^<]*)</a>");
    private static final Pattern QUEBRA = Pattern.compile("<br\\s*/?>|</(?:p|h1|tr|li|blockquote)>");
    private static final Pattern ETIQUETA = Pattern.compile("<[^>]{1,2000}>");
    private static final Pattern ESPACOS = Pattern.compile("[ \\t]{2,}");
    private static final Pattern LINHAS = Pattern.compile("\\n{3,}");

    private final Map<String, String> lidos = new ConcurrentHashMap<>();
    private final AppProps props;

    public ModelosDeEmail(AppProps props) {
        this.props = props;
    }

    public Carta monta(Idioma idioma, String modelo, Map<String, String> dados) {
        String bruto = le(idioma.sigla() + "/" + modelo);
        Matcher t = TITULO.matcher(bruto);
        String tituloCru = t.find() ? t.group(1).strip() : "Grimório";
        String corpo = t.replaceFirst("");
        String assunto = preenche(tituloCru, dados, false).replaceAll("[\\r\\n]+", " ").strip();
        String conteudo = preenche(corpo, dados, true);

        String site = site(dados.get("site"));
        Map<String, String> base = new HashMap<>();
        base.put("titulo", assunto);
        base.put("previa", assunto);
        base.put("lang", idioma.tag());
        base.put("lema", idioma.diz("Grimório, o painel da sua mesa de RPG."));
        base.put("site", site.isEmpty() ? "" : site + idioma.caminho("/"));
        base.put("dominio", dominio(site));
        base.put("logo", site.isEmpty() ? "" : site + "/images/icon-192.png");
        base.put("conteudo", conteudo);
        String html = preenche(le("base"), base, true);
        String texto = texto(conteudo) + "\n\n-- \nGrimório" + (site.isEmpty() ? "" : "\n" + site) + "\n";
        return new Carta("[Grimório] " + assunto, texto, html);
    }

    private String site(String doPedido) {
        String b = props.urlPublicaResolvida();
        if (b == null || b.isBlank()) b = doPedido == null ? "" : doPedido;
        return b.isBlank() ? "" : EntradaExterna.semBarraNoFim(b.strip());
    }

    private static String dominio(String site) {
        if (site.isEmpty()) return "";
        try {
            String h = URI.create(site).getHost();
            return h == null ? site : h;
        } catch (IllegalArgumentException _) {
            return site;
        }
    }

    private String le(String modelo) {
        if (!NOME.matcher(modelo).matches()) throw new IllegalArgumentException("modelo de e-mail desconhecido");
        return lidos.computeIfAbsent(modelo, m -> {
            try (InputStream in = new ClassPathResource("emails/" + m + ".html").getInputStream()) {
                return new String(in.readAllBytes(), StandardCharsets.UTF_8);
            } catch (IOException e) {
                throw new UncheckedIOException("modelo de e-mail " + m + " não encontrado", e);
            }
        });
    }

    static String preenche(String modelo, Map<String, String> dados, boolean html) {
        Matcher s = SECAO.matcher(modelo);
        StringBuilder semSecoes = new StringBuilder();
        while (s.find()) {
            String v = dados.get(s.group(1));
            s.appendReplacement(semSecoes, Matcher.quoteReplacement(v == null || v.isBlank() ? "" : s.group(2)));
        }
        s.appendTail(semSecoes);

        Matcher m = MARCA.matcher(semSecoes);
        StringBuilder out = new StringBuilder();
        while (m.find()) {
            boolean cru = m.group(1) != null;
            String v = dados.getOrDefault(m.group(cru ? 1 : 2), "");
            if (v == null) v = "";
            if (html && !cru) v = escapa(v);
            m.appendReplacement(out, Matcher.quoteReplacement(v));
        }
        m.appendTail(out);
        return out.toString();
    }

    static String escapa(String s) {
        StringBuilder b = new StringBuilder(s.length() + 16);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '\r') continue;
            switch (c) {
                case '&' -> b.append("&amp;");
                case '<' -> b.append("&lt;");
                case '>' -> b.append("&gt;");
                case '"' -> b.append("&quot;");
                case '\'' -> b.append("&#39;");
                case '\n' -> b.append("<br>");
                default -> b.append(c);
            }
        }
        return b.toString();
    }

    static String texto(String html) {
        Matcher l = LINK.matcher(html);
        StringBuilder semLinks = new StringBuilder();
        while (l.find()) {
            String href = desescapa(l.group(1));
            String rot = desescapa(l.group(2)).strip();
            l.appendReplacement(semLinks, Matcher.quoteReplacement(rot.equals(href) || rot.isEmpty() ? href : rot + ": " + href));
        }
        l.appendTail(semLinks);
        String t = QUEBRA.matcher(semLinks).replaceAll("\n");
        t = ETIQUETA.matcher(t).replaceAll("");
        t = desescapa(t);
        StringBuilder linhas = new StringBuilder();
        for (String linha : t.split("\n", -1)) linhas.append(ESPACOS.matcher(linha.strip()).replaceAll(" ")).append('\n');
        return LINHAS.matcher(linhas).replaceAll("\n\n").strip();
    }

    private static String desescapa(String s) {
        return s.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&#39;", "'").replace("&amp;", "&");
    }
}
