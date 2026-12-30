import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/* ---------- O QUE GERA ---------- */

const AQUI = dirname(fileURLToPath(import.meta.url));
const SITE = join(AQUI, '../../web/site');
const LOCAIS = join(AQUI, 'site-locales');
const IDIOMAS = { en: { tag: 'en-US', og: 'en_US', data: '01/02/2006' }, es: { tag: 'es-419', og: 'es_LA', data: '02/01/2006' } };
const TIPOS_DE_NOTA = {
  en: { adicionado: 'added', alterado: 'changed', removido: 'removed' },
  es: { adicionado: 'agregado', alterado: 'cambiado', removido: 'eliminado' },
};
const confere = process.argv.includes('--confere');
const lista = process.argv.includes('--lista');

const FONTE = 'pt';
const lerTexto = (arq) => readFileSync(arq, 'utf8').replaceAll('\r\n', '\n');
const paginas = readdirSync(join(SITE, 'pages', FONTE)).filter((f) => f.endsWith('.html'));
const pedacos = readdirSync(join(SITE, 'components', FONTE)).filter((f) => f.endsWith('.html'));

/* ---------- ACHAR OS TEXTOS ---------- */

const CONTROLE = /\{\{-?\s*(?:if|else|end|range|with|include|define|block|template|\$\w+\s*:?=)(?:[^}]|\}(?!\}))*\}\}/; // NOSONAR
const SOLTO = 'a|b|strong|em|i|br|code|time';
const PARTES = new RegExp(
  [
    String.raw`<!--[\s\S]*?-->`,
    String.raw`<style[\s\S]*?</style>`,
    '<script[^>]*src=[^>]*></script>',
    String.raw`<script[^>]*ld\+json[^>]*>[\s\S]*?</script>`,
    String.raw`<svg[\s\S]*?</svg>`,
    '<!doctype[^>]*>',
    CONTROLE.source,
    String.raw`\{\{(?:[^}]|\}(?!\}))*\}\}`,
    String.raw`</?[a-zA-Z](?:"(?:\{\{(?:[^}]|\}(?!\}))*\}\}|[^"])*"|\{\{(?:[^}]|\}(?!\}))*\}\}|[^>"])*>`,
  ].join('|'),
  'gi',
);
const TEM_LETRA = /\p{L}{2,}/u;
const CODIGO = /^[0-9a-f]{8}-[0-9a-f-]{27}$/;
const semMarcas = (s) => s.replaceAll(/\{\{(?:[^}]|\}(?!\}))*\}\}/g, ' ').replaceAll(/<[^>]*>/g, ' '); // NOSONAR

function tradutor(dicionario, idioma, faltam) {
  const usados = new Set();
  const troca = (cru) => {
    const meio = cru.trim();
    const chave = meio.replaceAll(/\s+/g, ' ');
    if (!TEM_LETRA.test(semMarcas(chave)) || CODIGO.test(chave)) return cru;
    usados.add(chave);
    const v = dicionario[chave];
    if (!v) {
      faltam.add(chave);
      return cru;
    }
    const ini = cru.indexOf(meio);
    return cru.slice(0, ini) + v + cru.slice(ini + meio.length);
  };
  return { troca, usados };
}

function pedacosDeTopo(s) {
  const re = new RegExp(String.raw`<(${SOLTO})\b[^>]*>[\s\S]*?</\1>`, 'gi');
  const fora = s.replaceAll(re, '');
  if (TEM_LETRA.test(semMarcas(fora))) return null;
  return re;
}

function desemparelhado(s) {
  let abertas = 0;
  for (const m of s.matchAll(/<(\/?)([a-z]+)[^>]*>/gi)) { // NOSONAR
    if (m[2] === 'br') continue;
    abertas += m[1] ? -1 : 1;
    if (abertas < 0) return true;
  }
  return abertas !== 0;
}

function traduzTexto(s, troca) {
  if (!TEM_LETRA.test(semMarcas(s))) return s.replaceAll(/<[a-z](?:"[^"]*"|[^>"])*>/gi, (tag) => traduzEtiqueta(tag, troca));
  if (desemparelhado(s))
    return s.split(/(<[^<>]*>)/).map((x) => (x.startsWith('<') ? traduzEtiqueta(x, troca) : troca(x))).join('');
  const re = pedacosDeTopo(s);
  if (!re) return troca(s);
  return s.replaceAll(re, (m) => {
    const abre = /^<[^>]*>/.exec(m)[0];
    const fecha = /<\/[^>]*>$/.exec(m)[0];
    return traduzEtiqueta(abre, troca) + traduzTexto(m.slice(abre.length, m.length - fecha.length), troca) + fecha;
  });
}

function emPedacos(s, troca) {
  const cortes = new RegExp(CONTROLE.source, 'g');
  let out = '';
  let p = 0;
  for (const m of s.matchAll(cortes)) {
    out += troca(s.slice(p, m.index)) + m[0];
    p = m.index + m[0].length;
  }
  return out + troca(s.slice(p));
}

const META = /^<meta[^>]*(?:name="description"|property="og:(?:title|description|image:alt)")/;

function traduzEtiqueta(tag, troca) {
  let t = tag.replaceAll(/( (?:aria-label|title|alt|placeholder)=")([^"]*)(")/g, (_, a, v, z) => a + emPedacos(v, troca) + z);
  if (META.test(t))
    t = t.replace(/( content=")((?:\{\{(?:[^}]|\}(?!\}))*\}\}|[^"])*)(")/, (_, a, v, z) => a + emPedacos(v, troca) + z); // NOSONAR
  return t;
}

function traduzJsonLd(bloco, troca) {
  const fixos = /^(?:https?:|WebSite|WebApplication|GameApplication|Offer|Article|Organization|ImageObject|BreadcrumbList|ListItem|BRL|Grim)/;
  return bloco.replaceAll(/("(?:name|alternateName|description|operatingSystem)":\s*)"([^"{}]+)"/g, (m, k, v) => (fixos.test(v) ? m : k + JSON.stringify(troca(v))))
    .replaceAll(/("featureList":\s*\[)([^\]]+)(\])/g, (_, a, v, z) => a + v.replaceAll(/"([^"]+)"/g, (__, x) => JSON.stringify(troca(x))) + z);
}

function traduzPagina(html, troca) {
  let out = '';
  let texto = '';
  let p = 0;
  const solta = () => {
    out += traduzTexto(texto, troca);
    texto = '';
  };
  const inline = new RegExp(String.raw`^</?(?:${SOLTO})\b`, 'i');
  const controle = new RegExp('^' + CONTROLE.source + '$');
  for (const m of html.matchAll(PARTES)) {
    texto += html.slice(p, m.index);
    p = m.index + m[0].length;
    const parte = m[0];
    if (inline.test(parte) || (parte.startsWith('{{') && !controle.test(parte))) {
      texto += parte;
      continue;
    }
    solta();
    if (/^<script[^>]*ld\+json/.test(parte)) out += traduzJsonLd(parte, troca);
    else if (/^<(?:svg|style|script|!)/i.test(parte)) out += parte;
    else if (parte.startsWith('<')) out += traduzEtiqueta(parte, troca);
    else out += parte;
  }
  texto += html.slice(p);
  solta();
  return out;
}

/* ---------- ENDERECOS E FORMATOS ---------- */

function localiza(html, idioma, arquivo) {
  const { tag, og, data } = IDIOMAS[idioma];
  let s = html
    .replaceAll('lang="pt-BR"', `lang="${tag}"`)
    .replaceAll('content="pt_BR"', `content="${og}"`)
    .replaceAll('"inLanguage":"pt-BR"', `"inLanguage":"${tag}"`)
    .replaceAll('date "02/01/2006"', `date "${data}"`)
    .replaceAll('src="/images/flags/pt.svg"', `src="/images/flags/${idioma}.svg"`)
    .replaceAll('/pt/', `/${idioma}/`);
  const tipos = (e) => Object.entries(TIPOS_DE_NOTA[idioma]).reduce((x, [pt, v]) => 'replace ">' + pt + '<" ">' + v + '<" (' + x + ')', e);
  if (arquivo === 'news.html')
    s = s.replace(/\{\{(regexReplaceAll `<\(li\)>[\s\S]*?)\}\}(?=\s*<\/div>)/, (_, e) => '{{' + tipos(e) + '}}');
  if (arquivo === 'campaign.html') s = s.replace(`{{$url := print $base "/${idioma}/campanha/" $id}}`, '{{$url := print $base "/pt/campanha/" $id}}');
  s = s.replace('<script src="/js/site-theme.js"></script>', `<script src="/js/site-theme.js"></script>\n<script src="/js/site-textos-${idioma}.js"></script>`);
  if (arquivo === 'login.html') s = s.replace('</head>', `<script src="/app/textos-${idioma}.js" defer></script>\n</head>`);
  return s;
}

/* ---------- TEXTOS DOS SCRIPTS ---------- */

const T = /\bT\(\s*"((?:[^"\\]|\\.)*)"/g;
const DESPERTA = /\bDESPERTA=\{([\s\S]*?)\}/;

function textosDosScripts() {
  const out = new Set();
  for (const f of readdirSync(join(SITE, 'js')).filter((x) => /^site-(?!textos-)[\w-]+\.js$/.test(x))) {
    const s = lerTexto(join(SITE, 'js', f));
    for (const m of s.matchAll(T)) out.add(JSON.parse('"' + m[1] + '"'));
    const d = DESPERTA.exec(s);
    if (d) for (const m of d[1].matchAll(/"([^"]+)"/g)) out.add(m[1]);
  }
  return [...out];
}

/* ---------- RODAR ---------- */

let falhou = false;
let gravados = 0;

function grava(arq, texto) {
  const antes = existsSync(arq) ? lerTexto(arq) : null;
  if (antes === texto) return;
  gravados++;
  if (confere) {
    falhou = true;
    console.error('desatualizado: ' + arq.slice(SITE.length + 1).replaceAll('\\', '/'));
    return;
  }
  mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(arq, texto);
}

const scripts = textosDosScripts();
for (const idioma of Object.keys(IDIOMAS)) {
  const arqDic = join(LOCAIS, idioma + '.json');
  const dic = existsSync(arqDic) ? JSON.parse(readFileSync(arqDic, 'utf8')) : {};
  const faltam = new Set();
  const { troca, usados } = tradutor(dic, idioma, faltam);
  for (const [pasta, arquivos] of [['pages', paginas], ['components', pedacos]])
    for (const f of arquivos) grava(join(SITE, pasta, idioma, f), localiza(traduzPagina(lerTexto(join(SITE, pasta, FONTE, f)), troca), idioma, f));
  for (const k of scripts) {
    usados.add(k);
    if (!dic[k]) faltam.add(k);
  }
  const doScript = Object.fromEntries(scripts.filter((k) => dic[k]).map((k) => [k, dic[k]]));
  grava(join(SITE, 'js', `site-textos-${idioma}.js`), `"use strict";\n(globalThis.SITE_TEXTOS??={}).${idioma}=${JSON.stringify(doScript, null, 1)};\n`);
  const depois = Object.fromEntries([...usados].sort((a, b) => a.localeCompare(b, 'pt')).map((k) => [k, dic[k] ?? '']));
  const texto = JSON.stringify(depois, null, 2) + '\n';
  if (!existsSync(arqDic) || lerTexto(arqDic) !== texto) {
    if (confere) falhou = true;
    else writeFileSync(arqDic, texto);
  }
  for (const pasta of ['guides', 'updates'])
    for (const f of readdirSync(join(SITE, 'texts', FONTE, pasta)))
      if (!existsSync(join(SITE, 'texts', idioma, pasta, f))) faltam.add(`texts/${idioma}/${pasta}/${f}`);
  for (const f of ['privacy.md', 'terms.md']) if (!existsSync(join(SITE, 'texts', idioma, f))) faltam.add(`texts/${idioma}/${f}`);
  if (lista) for (const k of faltam) console.log(JSON.stringify(k));
  if (faltam.size) falhou = true;
  console.log(`${idioma}: ${usados.size} textos, ${faltam.size} por traduzir`);
}
console.log(gravados + ' arquivos ' + (confere ? 'desatualizados' : 'gravados'));
if (confere && falhou) {
  console.error('Rode "node scripts/tools/site-i18n.mjs" e traduza o que falta (--lista mostra).');
  process.exit(1);
}
