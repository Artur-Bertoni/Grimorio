import { createHmac, randomUUID } from "node:crypto";
import { createServer as servidorTcp } from "node:net";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const B = process.env.BASE || "http://127.0.0.1:8123";
let falhas = 0, total = 0;

function ok(cond, msg, extra) {
  total++;
  if (cond) console.log("  ok  " + msg);
  else { falhas++; console.log("  FALHOU  " + msg + (extra !== undefined ? " -> " + JSON.stringify(extra).slice(0, 300) : "")); }
}

class Pessoa {
  constructor(nome) { this.nome = nome; this.cookies = {}; }
  guarda(res) {
    for (const c of res.headers.getSetCookie()) {
      const [par] = c.split(";"); const i = par.indexOf("=");
      const k = par.slice(0, i), v = par.slice(i + 1);
      if (/max-age=0/i.test(c) || v === "") delete this.cookies[k]; else this.cookies[k] = v;
    }
  }
  async req(metodo, caminho, corpo, opc = {}) {
    const h = { Cookie: Object.entries(this.cookies).map(([k, v]) => k + "=" + v).join("; ") };
    if (this.cookies["XSRF-TOKEN"] && !opc.semCsrf) h["X-XSRF-TOKEN"] = decodeURIComponent(this.cookies["XSRF-TOKEN"]);
    if (opc.cab) Object.assign(h, opc.cab);
    let body;
    if (opc.form) { body = opc.form; }
    else if (opc.urlenc) { body = new URLSearchParams(corpo).toString(); h["Content-Type"] = "application/x-www-form-urlencoded"; }
    else if (corpo !== undefined) { body = JSON.stringify(corpo); h["Content-Type"] = "application/json"; }
    const res = await fetch(B + caminho, { method: metodo, headers: h, body, redirect: "manual" });
    this.guarda(res);
    const tipo = res.headers.get("content-type") || "";
    const bruto = Buffer.from(await res.arrayBuffer());
    let dados = null;
    if (/json/.test(tipo)) { try { dados = JSON.parse(bruto.toString("utf8")); } catch { dados = null; } }
    return { s: res.status, d: dados, bruto, tipo, h: res.headers };
  }
  get(c, o) { return this.req("GET", c, undefined, o); }
  post(c, b, o) { return this.req("POST", c, b, o); }
  put(c, b, o) { return this.req("PUT", c, b, o); }
  del(c, o) { return this.req("DELETE", c, undefined, o); }
  async ping() { await this.get("/api/ping"); }
  async entrar(login, senha) {
    await this.ping();
    return this.req("POST", "/api/login", { login, senha }, { urlenc: true });
  }
}

function pdfMinimo(texto) {
  const objs = [];
  const fluxo = `BT /F1 14 Tf 20 100 Td (${texto}) Tj ET`;
  objs.push("<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${fluxo.length} >>\nstream\n${fluxo}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  let s = "%PDF-1.4\n"; const pos = [];
  objs.forEach((o, i) => { pos.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = s.length;
  s += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + pos.map(p => String(p).padStart(10, "0") + " 00000 n \n").join("");
  s += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(s, "latin1");
}
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==", "base64");
const { deflateSync } = await import("node:zlib");
const CRC_T = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) { c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; }
  return c >>> 0;
});
function crc32(b) {
  let c = 0xffffffff;
  for (const x of b) { c = CRC_T[(c ^ x) & 255] ^ (c >>> 8); }
  return (c ^ 0xffffffff) >>> 0;
}
function pngGrande(w, h) {
  const bloco = (tipo, dados) => { const t = Buffer.from(tipo); const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc32(Buffer.concat([t, dados]))); return Buffer.concat([len, t, dados, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const linhas = [];
  for (let y = 0; y < h; y++) {
    const l = Buffer.alloc(1 + w * 3);
    for (let x = 0; x < w; x++) { l[1 + x * 3] = x % 256; l[2 + x * 3] = (y * 6) % 256; l[3 + x * 3] = 120; }
    linhas.push(l);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco("IHDR", ihdr), bloco("IDAT", deflateSync(Buffer.concat(linhas))), bloco("IEND", Buffer.alloc(0))]);
}

function entradasZip(buf) {
  const nomes = [];
  for (let i = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])), p = buf.readUInt32LE(i + 16); buf.readUInt32LE(p) === 0x02014b50;) {
    const n = buf.readUInt16LE(p + 28), x = buf.readUInt16LE(p + 30), c = buf.readUInt16LE(p + 32);
    nomes.push(buf.toString("utf8", p + 46, p + 46 + n));
    p += 46 + n + x + c;
  }
  return nomes;
}

async function textoCampanhaJson(buf) {
  const zlib = await import("node:zlib");
  for (let i = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])), p = buf.readUInt32LE(i + 16); buf.readUInt32LE(p) === 0x02014b50;) {
    const n = buf.readUInt16LE(p + 28), x = buf.readUInt16LE(p + 30), c = buf.readUInt16LE(p + 32);
    if (buf.toString("utf8", p + 46, p + 46 + n) === "campanha.json") {
      const met = buf.readUInt16LE(p + 10), tam = buf.readUInt32LE(p + 20), loc = buf.readUInt32LE(p + 42);
      const ini = loc + 30 + buf.readUInt16LE(loc + 26) + buf.readUInt16LE(loc + 28);
      const dados = buf.subarray(ini, ini + tam);
      return (met === 0 ? dados : zlib.inflateRawSync(dados)).toString("utf8");
    }
    p += 46 + n + x + c;
  }
  return "";
}

async function achaNoApp(pessoa, entrada, padrao) {
  const vistos = new Set(), fila = [entrada];
  while (fila.length) {
    const url = fila.shift();
    if (!url || vistos.has(url)) continue;
    vistos.add(url);
    const texto = (await pessoa.get(url)).bruto.toString();
    const achou = padrao.exec(texto);
    if (achou) return achou[0];
    for (const m of texto.matchAll(/["'`](?:\.\/|\/app\/assets\/)([\w.-]+\.js)["'`]/g)) fila.push("/app/assets/" + m[1]);
  }
  return null;
}

function zipSimples(entradas) {
  const locais = [], centrais = [];
  let pos = 0;
  for (const [nome, dados] of entradas) {
    const n = Buffer.from(nome, "utf8"), crc = crc32(dados);
    const loc = Buffer.alloc(30);
    loc.writeUInt32LE(0x04034b50, 0); loc.writeUInt16LE(20, 4); loc.writeUInt16LE(0x800, 6);
    loc.writeUInt32LE(crc, 14); loc.writeUInt32LE(dados.length, 18); loc.writeUInt32LE(dados.length, 22); loc.writeUInt16LE(n.length, 26);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x800, 8);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(dados.length, 20); cen.writeUInt32LE(dados.length, 24); cen.writeUInt16LE(n.length, 28);
    cen.writeUInt32LE(pos, 42);
    locais.push(loc, n, dados); centrais.push(cen, n);
    pos += 30 + n.length + dados.length;
  }
  const central = Buffer.concat(centrais), fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0); fim.writeUInt16LE(entradas.length, 8); fim.writeUInt16LE(entradas.length, 10);
  fim.writeUInt32LE(central.length, 12); fim.writeUInt32LE(pos, 16);
  return Buffer.concat([...locais, central, fim]);
}

function forma(campo, buf, nome, tipo, extras = {}) {
  const f = new FormData();
  for (const [k, v] of Object.entries(extras)) f.append(k, v);
  f.append(campo, new Blob([buf], { type: tipo }), nome);
  return f;
}

const SENHA = "Segredo#123";
const mestre = new Pessoa("mestre"), jogador = new Pessoa("jogador"), anonimo = new Pessoa("anonimo");

console.log("\n=== publico e CSRF ===");
{
  let r = await anonimo.get("/");
  ok(r.s === 302 && r.h.get("location") === "/pt/" && /cookie/i.test(r.h.get("vary") || "") && /accept-language/i.test(r.h.get("vary") || ""),
     "/ sem login leva a pagina inicial no idioma do aparelho, e varia pelo cookie e pelo idioma", [r.h.get("location"), r.h.get("vary")]);
  {
    const vai = async (c, idioma) => {
      const x = await fetch(B + c, { headers: { Accept: "text/html", ...(idioma ? { "Accept-Language": idioma } : {}) }, redirect: "manual" });
      return [x.status, x.headers.get("location")].join(" ");
    };
    const DO_APARELHO = [["/", "en-US,en;q=0.9", "/en/"], ["/", "es-MX", "/es/"], ["/", "fr-FR,fr;q=0.9,es;q=0.8", "/es/"], ["/", "fr", "/pt/"],
                         ["/login?x=1", "en-GB", "/en/login?x=1"], ["/?convite=abc", "es", "/es/login?convite=abc"]];
    const la = await Promise.all(DO_APARELHO.map(([c, i]) => vai(c, i)));
    ok(la.every((x, i) => x === "302 " + DO_APARELHO[i][2]), "/ e /login seguem o idioma do aparelho", la);
    const ANTIGOS = [["/inicio", "/pt/"], ["/sobre?a=1", "/pt/sobre?a=1"], ["/novidades", "/pt/novidades"], ["/privacidade", "/pt/privacidade"], ["/termos", "/pt/termos"],
                     ["/guias", "/pt/guias/"], ["/guias/", "/pt/guias/"], ["/guias/como-preparar-uma-sessao-de-rpg", "/pt/guias/como-preparar-uma-sessao-de-rpg"],
                     ["/campanha/12", "/pt/campanha/12"], ["/cafe", "/pt/cafe"], ["/pt", "/pt/"], ["/en", "/en/"], ["/pt/guias", "/pt/guias/"], ["/es/inicio", "/es/"]];
    const velhos = await Promise.all(ANTIGOS.map(([c]) => vai(c, "en")));
    ok(velhos.every((x, i) => x === "301 " + ANTIGOS[i][1]), "os enderecos antigos levam aos de /pt/, com a busca junto", velhos);
    const corpos = await Promise.all([["/nada", "es", "es"], ["/pt/nada", "en", "pt"], ["/en/nada", "es", "en"], ["/es/cafe", "en", "es"]].map(async ([c, i, quer]) =>
      new RegExp('<html lang="' + quer).test(await (await fetch(B + c, { headers: { Accept: "text/html", "Accept-Language": i } })).text())));
    ok(corpos.every(Boolean), "as paginas de erro saem no idioma do endereco ou do aparelho", corpos);
  }
  r = await anonimo.get("/pt/");
  ok(r.s === 200 && /<h1>/.test(r.bruto.toString()) && !/noindex/.test(r.bruto.toString()) && !/id="view"/.test(r.bruto.toString()),
     "/pt/ mostra a pagina inicial publica, indexavel", r.s);
  ok(/rel="canonical" href="https?:\/\/[^"/]+\/pt\/"/.test(r.bruto.toString()), "a pagina inicial leva canonical absoluto",
     (r.bruto.toString().match(/rel="canonical" href="[^"]*"/) || [])[0]);
  ok(/cookie/i.test(r.h.get("vary") || ""), "a pagina inicial varia pelo cookie", r.h.get("vary"));
  ok(["pt", "en", "es"].every((i) => new RegExp('hreflang="' + i + '" href="https?://[^"/]+/' + i + '/"').test(r.bruto.toString())), "cada idioma tem o proprio endereco no hreflang");
  r = await anonimo.get("/?convite=abc");
  ok(r.s === 302 && (r.h.get("location") || "").endsWith("/pt/login?convite=abc"), "link de convite sem login vai ao login com o token", r.h.get("location"));
  r = await anonimo.get("/robots.txt");
  ok(r.s === 200 && /Sitemap: https?:\/\/[^\s/]+\/sitemap\.xml/.test(r.bruto.toString()) && !/^Disallow: \/$/m.test(r.bruto.toString()),
     "robots.txt libera a pagina inicial e aponta o sitemap", r.bruto.toString());
  r = await anonimo.get("/sitemap.xml");
  ok(r.s === 200 && /<loc>https?:\/\/[^</]+\/pt\/<\/loc>/.test(r.bruto.toString()), "sitemap.xml com enderecos absolutos", r.bruto.toString().slice(0, 200));
  ok(/<loc>https?:\/\/[^</]+\/pt\/novidades<\/loc>/.test(r.bruto.toString()), "o sitemap lista as novidades");
  r = await anonimo.get("/pt/novidades");
  {
    const html = r.bruto.toString();
    const abertos = [...html.matchAll(/<details class="novidade" name="novidades"(?: data-topicos="[^"]*")?( open)?>/g)].map((m) => !!m[1]);
    const topicos = [...html.matchAll(/<span class="nvtopicos">(.*?)<\/span><time/g)].map((m) => (m[1].match(/class="nvtopico"/g) || []).length);
    const datas = [...html.matchAll(/<time datetime="(\d{4})-(\d\d)-(\d\d)">(\d\d)\/(\d\d)\/(\d{4})<\/time>/g)];
    ok(r.s === 200 && abertos.length >= 2 && abertos[0] && abertos.filter(Boolean).length === 1, "/novidades lista as atualizacoes, so a mais recente aberta", abertos);
    ok(topicos.length === abertos.length && topicos.every((n) => n === 3), "cada atualizacao traz tres topicos", topicos);
    ok(datas.length === abertos.length && datas.every((d) => d[1] === d[6] && d[2] === d[5] && d[3] === d[4]), "cada atualizacao mostra a data", datas.map((d) => d[0]));
    ok(datas.map((d) => d[1] + d[2] + d[3]).every((v, i, l) => !i || l[i - 1] >= v), "da mais recente para a mais antiga", datas.map((d) => d[1] + d[2] + d[3]));
    ok(/<li>/.test(html) && !/\{\{/.test(html), "o Markdown vira HTML e nada do modelo sobra");
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    ok(ids.length === new Set(ids).size, "nenhum id se repete na pagina", ids);
  }
  r = await anonimo.get("/pt/guias/");
  ok(r.s === 200 && /<h1>/.test(r.bruto.toString()), "/guias/ abre", r.s);
  const proibidos = [["/pt/guias/nao-existe", "guia inexistente"], ["/pages/pt/guide.html", "o modelo pedido direto"],
                     ["/components/pt/site-header.html", "pedaco de pagina"], ["/components/site-idiomas.html", "pedaco comum"], ["/texts/pt/updates/001-17122026.md", "arquivo de novidade"], ["/texts/pt/privacy.md", "texto da privacidade"],
                     ["/texts/pt/guides/como-organizar-npcs-da-campanha.md", "arquivo de guia"]];
  r = await anonimo.get("/apoie");
  ok(r.s === 301 && r.h.get("location") === "/pt/sobre#apoie", "/apoie (o link da campanha do Apoia.se) leva a parte do apoio em /sobre", r.h.get("location"));
  r = await anonimo.get("/login;GRIMORIO=ABC123");
  ok(r.s === 301 && r.h.get("location") === "/login", "link antigo com a sessao no endereco perde o ;GRIMORIO e abre o login", r.h.get("location"));
  {
    const html = await fetch(B + "/api/ping", { headers: { Accept: "text/html" }, redirect: "manual" });
    const loc = html.headers.get("location") || "";
    ok(!loc.includes(";GRIMORIO=") && html.status !== 302 && html.status !== 303, "a api nunca manda ao login com a sessao colada no endereco", html.status + " " + loc);
    ok(html.status === 406 && /json/.test(html.headers.get("content-type") || "") && (await html.json()).erro,
       "pedido de navegador numa rota da api recebe o erro em JSON (o /error da api nao procura pagina)", html.status);
  }
  r = await anonimo.get("/pt/sobre");
  {
    const { crc16 } = await import("../tools/pix.mjs");
    const pix = (r.bruto.toString().match(/id="pixCodigo">([^<]+)</) || [])[1] || "";
    ok(r.s === 200 && /^000201.*6304[0-9A-F]{4}$/.test(pix) && crc16(pix.slice(0, -4)) === pix.slice(-4),
       "/sobre mostra o Pix copia e cola com o CRC certo", pix.slice(-12));
    const temNomes = /^- \S/m.test(readFileSync(new URL("../../web/site/texts/supporters.md", import.meta.url), "utf8"));
    ok(/id="apoiadores"/.test(r.bruto.toString()) === temNomes && !/\{\{/.test(r.bruto.toString()), "/sobre so traz a parte dos apoiadores quando a lista do repositorio tem nomes", temNomes);
  }
  const respostas = await Promise.all(proibidos.map(([c]) => anonimo.get(c)));
  proibidos.forEach(([c, por], i) => ok(respostas[i].s === 404, `${por} da 404`, `${c} -> ${respostas[i].s}`));
  r = await anonimo.get("/login.html?convite=abc");
  ok(r.s >= 300 && r.s < 400 && (r.h.get("location") || "").startsWith("/pt/login?") && /convite=abc/.test(r.h.get("location") || ""),
     "/login.html redireciona para /login preservando ?convite=", r.h.get("location"));
  r = await anonimo.get("/pages/login.html?redefinir=x");
  ok(r.s >= 300 && r.s < 400 && r.h.get("location") === "/pt/login?redefinir=x", "o endereco antigo do login leva a /login", r.h.get("location"));
  r = await anonimo.get("/pt/login");
  ok(r.s === 200, "login.html e publico");
  ok(/og:image" content="https?:\/\/[^"/]+\/images\/preview\.png"/.test(r.bruto.toString()),
     "a previa do convite leva endereco absoluto (URL_PUBLICA no servico web)", (r.bruto.toString().match(/og:image" content="[^"]*"/) || [])[0]);
  r = await anonimo.get("/favicon.ico");
  ok(r.s === 200 && /icon/.test(r.h.get("content-type") || ""), "/favicon.ico continua no endereco de sempre", r.s + " " + r.h.get("content-type"));
  r = await anonimo.get("/icons/192.png");
  ok(r.s === 301 && r.h.get("location") === "/images/icon-192.png", "icone no endereco antigo leva ao novo", r.h.get("location"));
  r = await anonimo.get("/icons/preview.png");
  ok(r.s === 301 && r.h.get("location") === "/images/preview.png", "previa no endereco antigo leva a nova", r.h.get("location"));
  ok(/script-src 'self'/.test(r.h.get("content-security-policy") || ""), "pagina publica sai com a CSP", r.h.get("content-security-policy"));
  {
    const csp = (await anonimo.get("/pt/sobre")).h.get("content-security-policy") || "";
    ok(["default-src 'self'", "connect-src 'self'", "worker-src 'self'", "media-src 'self'", "font-src 'self'"].every(d => csp.includes(d)) && !/unsafe-eval/.test(csp),
       "S-16: a CSP prende conexao, worker, audio, fonte e o resto ao proprio site", csp);
  }
  r = await anonimo.get("/saude");
  ok(r.s === 200, "healthcheck do web responde sem depender de login", r.s);
  r = await anonimo.get("/api/sessao");
  ok(r.s === 401 || r.s === 403 || (r.s >= 300 && r.s < 400), "API sem login nao responde 200", r.s);
  r = await anonimo.post("/api/registrar", { login: "x", senha: "y", aceite: true }, { semCsrf: true });
  ok(r.s === 403 && r.d?.codigo === "csrf", "POST sem token CSRF -> 403 codigo csrf", r.d);
}

console.log("\n=== cadastro e login ===");
{
  await mestre.ping();
  ok(!!mestre.cookies["XSRF-TOKEN"], "/api/ping entrega o cookie XSRF-TOKEN");
  let r = await mestre.post("/api/registrar", { login: "mestre", nome: "Mestre", senha: SENHA });
  ok(r.s === 400 && r.d?.codigo === "aceite", "cadastro sem aceitar os termos e recusado", r.d);
  r = await mestre.post("/api/registrar", { login: "mestre", nome: "Mestre", senha: "abc", aceite: true });
  ok(r.s === 400 && /8 caracteres/.test(JSON.stringify(r.d)), "senha curta e recusada", r.d);
  r = await mestre.post("/api/registrar", { login: "mestre", nome: "Mestre", senha: "iloveyou1", aceite: true });
  ok(r.s === 400 && /comum/.test(JSON.stringify(r.d)), "S-18: senha da lista de senhas comuns e recusada", r.d);
  r = await mestre.post("/api/registrar", { login: "mestre.12", nome: "Mestre", senha: "Mestre.12", aceite: true });
  ok(r.s === 400 && /login/.test(JSON.stringify(r.d)), "S-18: senha igual ao login e recusada", r.d);
  r = await mestre.post("/api/registrar", { login: "mestre", nome: "Mestre", senha: SENHA, aceite: true });
  ok(r.s === 200 && r.d?.admin === true, "primeira conta vira administradora", r.d);
  r = await mestre.post("/api/registrar", { login: "mestre", nome: "Outro", senha: SENHA, aceite: true });
  ok(r.s >= 400, "login repetido e recusado", r.s);
  r = await mestre.entrar("mestre", "senha-errada1!");
  ok(r.s === 401, "senha errada -> 401", r.s);
  r = await mestre.entrar("mestre", SENHA);
  ok(r.s === 200 && r.d?.ok === true, "login certo -> 200", r.d);
  r = await mestre.get("/api/sessao");
  ok(r.s === 200 && r.d?.admin === true, "sessao mostra admin", r.d);
  r = await mestre.get("/");
  const casca = r.bruto.toString();
  ok(r.s === 200 && /<!doctype html>/i.test(casca) && /utf-8/i.test(r.tipo), "logado, / abre o app com doctype e utf-8", r.tipo);
  ok(/<script type="module" blocking="render"/.test(casca), "o script do app segura o primeiro quadro, para o topo chegar junto");
  const jsApp = (casca.match(/src="(\/app\/assets\/[^"]+\.js)"/) || [])[1];
  const cssApp = (casca.match(/href="(\/app\/assets\/[^"]+\.css)"/) || [])[1];
  r = await mestre.get(jsApp);
  ok(r.s === 200 && /javascript/.test(r.tipo) && /utf-8/i.test(r.tipo), "js do app sai com charset utf-8", jsApp + " " + r.tipo);
  ok(/immutable/.test(r.h.get("cache-control") || ""), "arquivo do build (hash no nome) fica guardado de vez", r.h.get("cache-control"));
  ok(!/sourceMappingURL/.test(r.bruto.toString()), "o js do app nao aponta mapa de codigo");
  r = await mestre.get(cssApp);
  ok(r.s === 200 && /utf-8/i.test(r.tipo), "css do app sai com charset utf-8", cssApp + " " + r.tipo);
  const worker = await achaNoApp(mestre, jsApp, /\/app\/assets\/pdf\.worker[\w.-]*\.mjs/);
  r = await mestre.get(worker || "/app/assets/sem-worker.mjs");
  ok(r.s === 200 && /javascript/.test(r.tipo) && /utf-8/i.test(r.tipo), "worker do pdf.js (.mjs) sai com tipo de JavaScript", worker + " " + r.tipo);
  r = await mestre.get("/js/site-theme.js");
  ok(r.s === 200 && /utf-8/i.test(r.tipo) && /no-cache/.test(r.h.get("cache-control") || ""),
     "script das paginas publicas sai com utf-8 e pergunta se mudou", r.tipo + " " + r.h.get("cache-control"));
  r = await mestre.get("/css/site.css");
  ok(r.s === 200 && /utf-8/i.test(r.tipo), "css das paginas publicas sai com charset utf-8", r.tipo);
  r = await anonimo.get("/manifest.webmanifest");
  {
    const m = JSON.parse(r.bruto.toString() || "{}");
    const mask = (m.icons || []).filter((i) => i.purpose === "maskable");
    ok(r.s === 200 && /manifest\+json/.test(r.tipo) && m.display === "standalone" && mask.length >= 1, "o manifesto permite instalar, com icone maskable", r.tipo);
    const icones = await Promise.all((m.icons || []).map((i) => anonimo.get(i.src)));
    ok(icones.length > 0 && icones.every((x) => x.s === 200 && /image\//.test(x.tipo)), "todos os icones do manifesto existem", icones.map((x) => x.s));
  }
  r = await anonimo.get("/api/publico/qr-do-site");
  ok(r.s === 200 && /image\/svg\+xml/.test(r.tipo) && /<svg/.test(r.bruto.toString()) && /sandbox/.test(r.h.get("content-security-policy") || ""),
     "o codigo QR do site sai como imagem, com a CSP em sandbox", r.tipo);
  r = await anonimo.get("/pt/sobre");
  ok(/id="instalar"/.test(r.bruto.toString()) && /rel="manifest"/.test(r.bruto.toString()), "/sobre ensina a instalar e cita o manifesto", r.s);
  r = await mestre.get("/sw.js");
  ok(r.s === 200 && /javascript/.test(r.tipo) && /no-cache/.test(r.h.get("cache-control") || ""),
     "o service worker sai da raiz e pergunta se mudou", r.tipo + " " + r.h.get("cache-control"));
  r = await mestre.get("/js/core.js");
  ok(r.s === 404, "o app antigo nao e mais servido", r.s);
}

let cid;
console.log("\n=== campanha, convite, guia e mesa ===");
{
  let r = await mestre.post("/api/campanhas", { nome: "Teste de API", sistema: "generico" });
  ok(r.s === 200 && r.d?.id, "cria campanha", r.d);
  cid = r.d.id;
  r = await mestre.get(`/api/campanhas/${cid}/link`);
  const tokenConvite = r.d?.token;
  ok(r.s === 200 && tokenConvite, "a campanha tem um link de convite", r.d);

  await jogador.ping();
  r = await jogador.post("/api/registrar", { login: "jogador", nome: "Jogador", senha: SENHA, convite: tokenConvite, aceite: true });
  ok(r.s === 200 && r.d?.campanha === undefined, "cadastro com o link nao entra direto na campanha", r.d);
  r = await jogador.entrar("jogador", SENHA);
  ok(r.s === 200, "jogador faz login");
  r = await mestre.post(`/api/campanhas/${cid}/convidar`, { login: "jogador" });
  ok(r.s === 200 && r.d?.mensagem?.convite?.id === cid, "mestre convida pelo login, e o convite vai na conversa", r.d);
  r = await jogador.post(`/api/descobrir/${cid}/entrar`, {});
  ok(r.s === 200 && r.d?.id === cid, "quem foi convidado entra pelo convite", r.d);
  r = await jogador.get("/api/sessao");
  ok(r.d?.admin === false, "jogador nao e admin", r.d);

  const guia = JSON.stringify({ versao: 3, campanha: { titulo: "Teste", secoes: [] }, elenco: { personagens: [], npcs: [], locais: [], pistas: [] }, sessoes: [] });
  r = await mestre.get(`/api/c/${cid}/guia`);
  ok(r.s === 200 && typeof r.d?.versao === "number", "mestre le o guia", r.d);
  const v0 = r.d.versao;
  r = await mestre.put(`/api/c/${cid}/guia`, { json: guia, versao: v0 });
  ok(r.s === 200, "mestre grava o guia", r.d);
  r = await mestre.put(`/api/c/${cid}/guia`, { json: guia, versao: v0 });
  ok(r.s === 409, "gravar com versao velha -> 409", r.s);
  r = await mestre.get(`/api/c/${cid}/guia`);
  ok(JSON.parse(r.d.json).versao === 3, "guia volta como foi gravado (unicode ok)");

  const mesa = JSON.stringify({ resumos: [], nomeIa: "Escriba", tema: "sangue" });
  r = await mestre.get(`/api/c/${cid}/mesa`);
  const mv = r.d?.versao;
  r = await mestre.put(`/api/c/${cid}/mesa`, { json: mesa, versao: mv });
  ok(r.s === 200, "mestre grava a mesa", r.d);
  r = await jogador.get(`/api/c/${cid}/mesa`);
  ok(r.s === 200 && /Escriba/.test(r.d?.json || ""), "jogador le a mesa", r.d);
  r = await jogador.put(`/api/c/${cid}/mesa`, { json: mesa, versao: 99 });
  ok(r.s === 403, "jogador nao grava a mesa", r.s);
}

console.log("\n=== separacao mestre/jogador ===");
{
  let r = await jogador.get(`/api/c/${cid}/guia`);
  ok(r.s === 403 && r.d?.codigo === "proibido", "jogador nao le o guia (403 com codigo)", r.d);
  r = await jogador.put(`/api/c/${cid}/guia`, { json: "{}", versao: 1 });
  ok(r.s === 403, "jogador nao grava o guia", r.s);
  r = await jogador.get("/api/admin/usuarios");
  ok(r.s === 403 && r.d?.codigo === "proibido", "jogador nao entra em /api/admin", r.d);
  r = await mestre.get("/api/admin/usuarios");
  ok(r.s === 200 && Array.isArray(r.d) && r.d.length >= 2, "admin lista usuarios", r.d);
  r = await mestre.get("/api/admin/sistema");
  ok(r.s === 200 && !!r.d?.armazenamento, "admin ve armazenamento", Object.keys(r.d || {}));
  r = await jogador.get(`/api/c/9999/mesa`);
  ok(r.s === 403 || r.s === 404, "campanha alheia nao abre", r.s);
}

console.log("\n=== rolagens ===");
{
  let r = await mestre.post(`/api/c/${cid}/rolagens`, { formula: "2d6+3", publica: true, rotulo: "ataque" });
  ok(r.s === 200 && r.d.valor >= 5 && r.d.valor <= 15, "2d6+3 entre 5 e 15", r.d);
  r = await mestre.post(`/api/c/${cid}/rolagens`, { formula: "2d20kh1", publica: true });
  ok(r.s === 200 && r.d.valor >= 1 && r.d.valor <= 20, "2d20kh1 valido", r.d);
  r = await mestre.post(`/api/c/${cid}/rolagens`, { formula: "4d6dl1", publica: true });
  ok(r.s === 200 && r.d.valor >= 3 && r.d.valor <= 18, "4d6dl1 valido", r.d);
  r = await mestre.post(`/api/c/${cid}/rolagens`, { lados: 20, publica: false, rotulo: "segredo" });
  ok(r.s === 200 && r.d.publica === false, "rolagem fechada do mestre", r.d);
  const idFechada = r.d.id;
  r = await mestre.post(`/api/c/${cid}/rolagens`, { formula: "lixo" });
  ok(r.s >= 400, "formula invalida e recusada", r.s);
  for (const [f, formula, molde, lados] of [["2D6 + 3", "2d6+3", "[N, N] + N", 6], ["d20-1", "1d20-1", "[N] - N", 20], ["-2+d4", "-2+1d4", "-N + [N]", 4],
    ["1d6+1d8", "1d6+1d8", "[N] + [N]", 0], ["4d6kl1", "4d6kl1", /^\[(\(N\), ){0,3}N(, \(N\))*\]$/, 6], ["+d6", "1d6", "[N]", 6]]) {
    r = await mestre.post(`/api/c/${cid}/rolagens`, { formula: f, publica: true }); // NOSONAR
    const forma = String(r.d?.detalhe || "").replace(/\d+/g, "N");
    ok(r.s === 200 && r.d.formula === formula && (molde instanceof RegExp ? molde.test(forma) : forma === molde) && r.d.lados === lados, "a rolagem " + f + " vira " + formula, r.d);
  }
  r = await mestre.post(`/api/c/${cid}/rolagens`, { formula: "4d6kh3", publica: true });
  ok(r.s === 200 && (r.d.detalhe.match(/\(/g) || []).length === 1, "4d6kh3 descarta um dado e mostra entre parenteses", r.d);
  for (const [f, erro] of [["3d6dl3", "não dá para manter ou descartar 3 de 3"], ["4d6kh5", "não dá para manter ou descartar 5 de 4"], ["51d6", "de 1 a 50 dados por parte"],
    ["1d1", "dado de 2 a 1000 lados"], ["d20 5", "falta + ou - entre as partes"], ["5", "a rolagem precisa de pelo menos um dado, como d20"],
    ["1d4+1d4+1d4+1d4+1d4+1d4+1d4+1d4+1d4", "partes demais numa rolagem só"], ["50d20+50d20+d4", "dados demais numa rolagem só"],
    ["2d6+", "não entendi a rolagem perto de \"+\""], ["a".repeat(61), "rolagem comprida demais"]]) {
    r = await mestre.post(`/api/c/${cid}/rolagens`, { formula: f }); // NOSONAR
    ok(r.s === 400 && r.d?.erro === erro, "a rolagem " + f.slice(0, 20) + " e recusada com a frase certa", r.d);
  }
  r = await jogador.get(`/api/c/${cid}/rolagens`);
  ok(r.s === 200 && Array.isArray(r.d) && !r.d.some(x => x.id === idFechada), "jogador nao recebe rolagem fechada do mestre", r.d);
  ok(r.d.some(x => x.formula === "2d6+3"), "jogador recebe a rolagem publica");
  r = await mestre.post(`/api/c/${cid}/rolagens/pedido`, { formula: "1d20", rotulo: "Percepcao" });
  ok(r.s === 200 && r.d.pedido === true, "mestre pede um teste", r.d);
  const pedido = r.d.id;
  r = await jogador.post(`/api/c/${cid}/rolagens`, { formula: "1d20", rotulo: "Percepcao", pedidoId: pedido });
  ok(r.s === 200, "jogador responde ao pedido", r.d);
}

console.log("\n=== momentos ===");
{
  let r = await mestre.post(`/api/c/${cid}/momentos`, { tipo: "combate", texto: "Emboscada" });
  ok(r.s === 200 && r.d?.ok === true, "mestre dispara um momento", r.d);
  r = await mestre.post(`/api/c/${cid}/momentos`, { tipo: "lixo" });
  ok(r.s === 400, "momento desconhecido e recusado", r.s);
  r = await mestre.post(`/api/c/${cid}/momentos`, { tipo: "mensagem", texto: "oi", para: 999999 });
  ok(r.s === 400, "mensagem para quem nao esta na campanha e recusada", r.s);
  r = await jogador.post(`/api/c/${cid}/momentos`, { tipo: "combate" });
  ok(r.s === 403, "jogador nao dispara momento", r.s);
}

console.log("\n=== fichas ===");
{
  let r = await jogador.post(`/api/c/${cid}/fichas`, { nome: "Heroi", json: JSON.stringify({ campos: { forca: 3 } }) });
  ok(r.s === 200 && r.d?.id, "jogador cria ficha", r.d);
  const fid = r.d.id;
  r = await mestre.get(`/api/c/${cid}/fichas`);
  ok(r.d?.some(f => f.id === fid), "mestre ve a ficha do jogador");
  r = await mestre.post(`/api/c/${cid}/fichas`, { nome: "Do Mestre", json: "{}" });
  const fm = r.d.id;
  r = await jogador.get(`/api/c/${cid}/fichas`);
  ok(r.d?.length === 1 && r.d[0].id === fid, "jogador so ve a propria ficha", r.d);
  r = await jogador.put(`/api/c/${cid}/fichas/${fm}`, { nome: "Roubada", json: "{}" });
  ok(r.s === 404, "ficha alheia responde 404, nao 403", r.s);
  r = await jogador.put(`/api/c/${cid}/fichas/${fid}`, { nome: "Heroi 2", json: "{}" });
  ok(r.s === 200, "jogador edita a propria ficha");
}

console.log("\n=== mapa (tabletop) ===");
{
  let r = await mestre.post(`/api/c/${cid}/midia/img`, null, { form: forma("arquivo", pngGrande(5000, 40), "mapa.png", "image/png", { nome: "mapa-grande" }) });
  ok(r.s === 200 && r.d?.arquivo, "mestre envia a imagem do mapa", r.d);
  const img = r.d.arquivo, imgId = r.d.id;
  r = await mestre.post(`/api/c/${cid}/mapas`, { nome: "Masmorra", imagem: img });
  ok(r.s === 200 && r.d.largura === 5000 && r.d.altura === 40 && r.d.ativo === false, "cria o mapa com o tamanho lido da imagem, desligado", r.d);
  const mid = r.d.id;
  r = await mestre.get(`/midia/c${cid}/${img}?mapa=1`);
  ok(r.s === 200 && /jpeg/.test(r.tipo) && r.bruto.length > 0, "a versao de mapa (ate 4096px) e gerada", r.tipo);
  r = await jogador.post(`/api/c/${cid}/mapas`, { nome: "Do jogador" });
  ok(r.s === 403, "jogador nao cria mapa", r.s);
  r = await jogador.get(`/api/c/${cid}/mapas`);
  ok(r.s === 200 && Array.isArray(r.d) && r.d.length === 0, "mapa desligado nao aparece na lista do jogador", r.d);
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}`);
  ok(r.s === 404, "mapa desligado responde 404 ao jogador", r.s);

  const eu = (await jogador.get("/api/sessao")).d;
  r = await jogador.post(`/api/c/${cid}/fichas`, { nome: "Batedora", json: "{}" });
  const fichaJ = r.d.id;
  r = await mestre.post(`/api/c/${cid}/mapas/${mid}/elementos`, { dados: { nome: "Batedora", fichaId: fichaJ, x: 35, y: 35 } });
  ok(r.s === 200 && r.d.dono === eu.id && r.d.dados.vinculo === true, "token de ficha fica com o dono da ficha e nasce vinculado", r.d);
  const tJog = r.d.id;
  r = await mestre.post(`/api/c/${cid}/mapas/${mid}/elementos`, { visivel: false, dados: { nome: "Emboscada", npcId: "n1", x: 105, y: 35 } });
  const tOculto = r.d.id;
  r = await mestre.post(`/api/c/${cid}/mapas/${mid}/elementos`, { dados: { nome: "Guarda", x: 175, y: 35 } });
  const tGuarda = r.d.id;
  r = await mestre.post(`/api/c/${cid}/mapas/${mid}/elementos`, { dados: { nome: "Fora", img: "https://exemplo.com/x.png" } });
  ok(r.s === 400, "imagem de fora da campanha e recusada", r.s);
  r = await mestre.post(`/api/c/${cid}/mapas/${mid}/elementos`, { dados: { nome: "Outra", fichaId: 999999 } });
  ok(r.s === 400, "ficha de outra campanha nao vira token", r.s);
  r = await jogador.post(`/api/c/${cid}/mapas/${mid}/elementos`, { dados: { nome: "Meu" } });
  ok(r.s === 403, "jogador nao cria token", r.s);

  const sse = await fetch(B + `/api/c/${cid}/mapas/eventos`, { headers: { Cookie: Object.entries(jogador.cookies).map(([k, v]) => k + "=" + v).join("; "), Accept: "text/event-stream" } });
  ok(sse.status === 200 && /text\/event-stream/.test(sse.headers.get("content-type") || ""), "jogador abre o fluxo SSE do mapa", sse.status);
  const leitor = sse.body.getReader(), dec = new TextDecoder();
  let recebido = "", lendo = null;
  const espera = async (re, ms = 4000) => {
    const fim = Date.now() + ms;
    while (!re.test(recebido) && Date.now() < fim) {
      lendo ??= leitor.read();
      const t = new Promise(res => setTimeout(() => res({ timeout: true }), Math.max(1, fim - Date.now())));
      const p = await Promise.race([lendo, t]);
      if (p.timeout) break;
      lendo = null;
      if (p.done) break;
      recebido += dec.decode(p.value);
    }
    return re.test(recebido);
  };
  ok(await espera(/"tipo":"ola"/), "o primeiro evento e o ola", recebido);

  r = await mestre.post(`/api/c/${cid}/mapas/${mid}/ativo`, { ativo: true });
  ok(r.s === 200 && r.d.ativo === mid, "mestre mostra o mapa aos jogadores", r.d);
  ok(await espera(new RegExp(`"tipo":"ativo","ativo":${mid}`)), "o jogador fica sabendo pelo SSE", recebido.slice(-200));
  r = await jogador.get(`/api/c/${cid}/mapas`);
  ok(r.d?.length === 1 && r.d[0].id === mid && !("cenaId" in r.d[0]), "o jogador ve o mapa ativo, sem o vinculo com a cena", r.d);
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}`);
  const ids = (r.d?.elementos || []).map(e => e.id);
  ok(r.s === 200 && ids.includes(tJog) && ids.includes(tGuarda) && !ids.includes(tOculto), "token oculto nao sai para o jogador", ids);
  const meu = r.d.elementos.find(e => e.id === tJog);
  ok(meu.meu === true && meu.podeMover === true && typeof meu.dados.fichaId === "number" && !("vinculo" in meu.dados) && !("ordem" in meu),
    "o jogador ve o proprio token com o id da ficha, sem o resto do vinculo", meu);
  const alheio = r.d.elementos.find(e => e.id === tGuarda);
  ok(!("fichaId" in (alheio?.dados || {})), "token que nao e dele nao diz de que ficha e", alheio?.dados);
  ok(r.d.elementos.find(e => e.id === tGuarda).podeMover === false, "e o do mestre vem marcado como fixo para ele");
  const seq = r.d.seq;
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}?desde=${seq}`);
  ok(r.s === 200 && r.d.igual === true && !r.d.elementos, "polling com o seq atual devolve so o seq", r.d);
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}`);
  ok(!("imagem" in r.d.mapa) && r.d.vista?.modo === "nenhum" && r.d.vista.tiles?.cols === 8 && r.d.vista.tiles.lins === 1 && r.d.vista.tiles.v.every(v => v.endsWith("f")) && !r.d.vista.png,
    "o jogador recebe a vista (sem nevoa: todos os pedacos inteiros) e nao o caminho da imagem", { mapa: r.d.mapa, vista: r.d.vista });
  const v0 = r.d.vista.tiles.v[0];
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}/tile/0/0?v=${encodeURIComponent(v0)}`);
  ok(r.s === 200 && /jpeg/.test(r.tipo) && r.bruto.length > 0 && /max-age/.test(r.h.get("cache-control") || ""), "o jogador baixa um pedaco da imagem, e o navegador pode guarda-lo", { s: r.s, t: r.tipo, c: r.h.get("cache-control") });
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}/tile/0/0?v=velha`);
  ok(r.s === 200 && /no-store/.test(r.h.get("cache-control") || ""), "com a versao velha o pedaco vem, mas sem guardar", r.h.get("cache-control"));
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}/tile/9/0`);
  ok(r.s === 404, "pedaco fora da imagem responde 404", r.s);
  for (const q of ["", "?mini=1", "?mapa=1"]) {
    r = await jogador.get(`/midia/c${cid}/${img}${q}`); // NOSONAR
    ok(r.s === 403, "a imagem do mapa nao sai pela midia para o jogador" + (q ? " (" + q + ")" : ""), r.s);
  }
  r = await jogador.get(`/midia/c${cid}/img/.mini/${img.slice(4)}.jpg`);
  ok(r.s === 403, "nem pelo caminho da miniatura", r.s);
  r = await mestre.get(`/midia/c${cid}/${img}?mapa=1`);
  ok(r.s === 200, "o mestre continua baixando a imagem do mapa", r.s);
  r = await jogador.get(`/api/c/${cid}/midia`);
  ok(r.s === 200 && !r.d.imagens.some(i => i.arquivo === img), "e a imagem do mapa nao aparece no catalogo do jogador", r.d.imagens);
  r = await mestre.get(`/api/c/${cid}/midia`);
  ok(r.d.imagens.some(i => i.arquivo === img), "no do mestre, aparece", r.d.imagens.length);

  recebido = "";
  r = await mestre.put(`/api/c/${cid}/mapas/${mid}/elementos/${tOculto}`, { dados: { x: 245 } });
  ok(r.s === 200 && r.d.dados.x === 245, "mestre move o token oculto");
  ok(!(await espera(new RegExp(`${tOculto}`), 1200)), "e o jogador nao recebe nada sobre ele, nem o id", recebido);
  r = await jogador.put(`/api/c/${cid}/mapas/${mid}/elementos/${tJog}`, { dados: { x: 105, y: 35, nome: "Trocado", tam: 4 }, visivel: false, dono: 0 });
  ok(r.s === 200 && r.d.dados.x === 105 && r.d.dados.nome === "Batedora" && r.d.dados.tam === 1 && r.d.visivel === true && r.d.dono === eu.id,
    "jogador move o proprio token e so a posicao muda", r.d);
  ok(await espera(new RegExp(`"tipo":"elemento".*"id":${tJog}`)), "o movimento sai pelo SSE", recebido.slice(-300));
  recebido = "";
  r = await mestre.put(`/api/c/${cid}/mapas/${mid}/elementos/${tGuarda}`, { dados: { x: 300, y: 300 }, trajeto: [[300, 40], [320, 40]] });
  ok(r.s === 200 && await espera(/"via":\[\[300(\.0)?,40(\.0)?\],\[320(\.0)?,40(\.0)?\]/), "o evento do movimento leva o caminho desenhado (via)", recebido.slice(-120));
  r = await mestre.put(`/api/c/${cid}/mapas/${mid}/elementos/${tGuarda}`, { dados: { x: 301, y: 300 } });
  ok(r.s === 200, "mestre ainda move o token sem caminho");
  r = await jogador.put(`/api/c/${cid}/mapas/${mid}/elementos/${tGuarda}`, { dados: { x: 0 } });
  ok(r.s === 403 && r.d?.codigo === "proibido", "jogador nao move o token dos outros", r.d);
  r = await jogador.put(`/api/c/${cid}/mapas/${mid}/elementos/${tOculto}`, { dados: { x: 0 } });
  ok(r.s === 404, "token oculto responde 404 ao jogador", r.s);
  await mestre.put(`/api/c/${cid}/mapas/${mid}/elementos/${tGuarda}`, { dados: { livre: true } });
  r = await jogador.put(`/api/c/${cid}/mapas/${mid}/elementos/${tGuarda}`, { dados: { x: 245 } });
  ok(r.s === 200 && r.d.dados.x === 245, "token liberado pelo mestre o jogador move", r.d);
  recebido = "";
  await mestre.put(`/api/c/${cid}/mapas/${mid}/elementos/${tGuarda}`, { visivel: false });
  ok(await espera(new RegExp(`"tipo":"some".*"id":${tGuarda}`)), "token que o mestre esconde some da tela do jogador", recebido.slice(-200));
  r = await jogador.put(`/api/c/${cid}/mapas/${mid}`, { nome: "Hackeado" });
  ok(r.s === 403, "jogador nao edita o mapa", r.s);
  r = await jogador.del(`/api/c/${cid}/mapas/${mid}/elementos/${tJog}`);
  ok(r.s === 403, "jogador nao remove token", r.s);
  r = await mestre.put(`/api/c/${cid}/mapas/${mid}`, { grid: { tipo: "hex", tam: 5, opac: 7, lixo: 1 }, regras: { quem: "todos" } });
  ok(r.s === 200 && r.d.grid.tipo === "hex" && r.d.grid.tam === 8 && r.d.grid.opac === 1 && !("lixo" in r.d.grid) && r.d.regras.quem === "todos",
    "grade e regras passam pela faixa do servidor", r.d);
  r = await jogador.put(`/api/c/${cid}/mapas/${mid}/elementos/${tJog}`, { dados: { x: 99999 } });
  ok(r.s === 200 && r.d.dados.x === 10000, "posicao fica presa perto do mapa", r.d?.dados);
  await leitor.cancel();

  const outro = new Pessoa("outro");
  await outro.post("/api/registrar", { login: "outro", nome: "Outro", senha: SENHA, aceite: true });
  r = await outro.get(`/api/c/${cid}/mapas/eventos`);
  ok(r.s === 403 || r.s === 401, "quem nao e da campanha nao abre o SSE", r.s);
  r = await outro.get(`/api/c/${cid}/mapas/${mid}/tile/0/0`);
  ok(r.s === 403 || r.s === 401, "nem baixa um pedaco do mapa", r.s);
  await mestre.post(`/api/c/${cid}/mapas/${mid}/ativo`, { ativo: false });
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}`);
  ok(r.s === 404, "mapa desligado de novo some para o jogador", r.s);
  r = await jogador.get(`/api/c/${cid}/mapas/${mid}/tile/0/0`);
  ok(r.s === 404, "e os pedacos dele tambem", r.s);
  r = await jogador.get(`/midia/c${cid}/${img}`);
  ok(r.s === 403, "a imagem de mapa desligado tambem nao sai pela midia", r.s);
  r = await mestre.del(`/api/c/${cid}/mapas/${mid}`);
  ok(r.s === 204, "mestre apaga o mapa", r.s);
  r = await mestre.get(`/api/c/${cid}/mapas`);
  ok(r.d?.length === 0, "e ele sai da lista", r.d);
  r = await mestre.del(`/api/c/${cid}/midia/${imgId}`);
  ok(r.s === 204 || r.s === 200, "a imagem do mapa sai da biblioteca (as contagens adiante nao a esperam)", r.s);
}

console.log("\n=== mapa: molde (os elementos nascem com o mapa) ===");
{
  const els = [
    { tipo: "PAREDE", dados: { kind: "parede", pts: [[0, 0], [700, 0]] } },
    { tipo: "PAREDE", dados: { kind: "porta", pts: [[700, 0], [770, 0]] } },
    { tipo: "DESENHO", visivel: false, dados: { forma: "marca", pts: [[105, 105]], cor: "sangue", rotulo: "Armadilha" } },
    { tipo: "TOKEN", visivel: false, camada: "npcs", dados: { nome: "Goblin 1", x: 175, y: 175, tam: 1 } },
    { tipo: "TOKEN", camada: "personagens", dados: { nome: "Personagem 1", x: 35, y: 35, tam: 1 } }
  ];
  let r = await mestre.post(`/api/c/${cid}/mapas`, { nome: "Cripta", largura: 2100, altura: 1400, regras: { fog: "visao" }, elementos: els });
  ok(r.s === 200 && r.d.regras?.fog === "visao", "cria o mapa do molde com a nevoa pela visao", r.d);
  const mm = r.d.id;
  r = await mestre.get(`/api/c/${cid}/mapas/${mm}`);
  const es = r.d?.elementos || [];
  ok(es.length === 5 && es.filter(e => e.tipo === "PAREDE").length === 2 && es.some(e => e.tipo === "PAREDE" && e.dados.kind === "porta" && e.dados.aberta === false),
    "paredes e porta do molde nascem com o mapa", es);
  ok(es.some(e => e.tipo === "TOKEN" && e.dados.nome === "Goblin 1" && e.visivel === false && e.camada === "npcs") && es.some(e => e.tipo === "DESENHO" && e.visivel === false),
    "NPC e marcacao do molde nascem escondidos", es);
  r = await mestre.post(`/api/c/${cid}/mapas`, { nome: "Torto", elementos: [{ tipo: "PAREDE", dados: { kind: "parede", pts: [[0, 0], [70, 0]] } }, { tipo: "DESENHO", dados: { forma: "nada" } }] });
  ok(r.s === 400, "elemento torto no molde recusa o pedido", r.s);
  r = await mestre.get(`/api/c/${cid}/mapas`);
  ok(r.d?.length === 1 && !r.d.some(m => m.nome === "Torto"), "e nao sobra mapa pela metade", r.d);
  r = await jogador.post(`/api/c/${cid}/mapas`, { nome: "Do jogador", elementos: els });
  ok(r.s === 403, "jogador nao cria mapa com molde", r.s);
  r = await mestre.del(`/api/c/${cid}/mapas/${mm}`);
  ok(r.s === 204 || r.s === 200, "apaga o mapa do molde", r.s);
}

console.log("\n=== mapa: movimento (deslocamento, desfazer, historico) ===");
{
  const M = `/api/c/${cid}/mapas`;
  let r = await mestre.post(M, { nome: "Campo" });
  const mid = r.d.id;
  ok(r.d.regras.limite === "aviso" && r.d.grid.diagonal === "121" && r.d.grid.escala === 1.5, "mapa novo: diagonal 1-2-1, 1,5 por casa e limite so avisa", r.d);
  await mestre.post(`${M}/${mid}/ativo`, { ativo: true });
  const eu = (await jogador.get("/api/sessao")).d;
  r = await mestre.post(`${M}/${mid}/elementos`, { dono: eu.id, dados: { nome: "Corredora", x: 35, y: 35, desl: 6 } });
  const t = r.d.id;
  ok(r.d.dados.desl === 6 && !("usado" in r.d.dados), "token nasce com deslocamento por turno, sem nada gasto", r.d.dados);
  r = await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Guarda", x: 700, y: 700, desl: 9 } });
  const tG = r.d.id;
  r = await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Sentinela", x: 770, y: 700, desl: -5 } });
  ok(r.d.dados.desl === 0, "deslocamento negativo vira zero", r.d.dados);
  r = await jogador.get(`${M}/${mid}`);
  const vistos = Object.fromEntries(r.d.elementos.map(e => [e.id, e.dados]));
  ok(vistos[t].desl === 6 && !("desl" in vistos[tG]), "o jogador ve o deslocamento do proprio token, e nao o dos outros", vistos);
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { desl: 999, usado: -50 } });
  ok(r.s === 200 && r.d.dados.desl === 6 && !r.d.dados.usado, "o jogador nao muda o proprio deslocamento nem o gasto", r.d?.dados);

  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 245, y: 245 } });
  ok(r.s === 200 && r.d.dados.usado === 6 && !r.d.passou, "3 casas em diagonal custam 4 (1-2-1): 6 m, o limite exato", r.d?.dados);
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 315, y: 245 } });
  ok(r.s === 200 && r.d.passou === true && r.d.dados.usado === 7.5, "no modo aviso passar do limite move e diz que passou", r.d);
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "bloqueio" } });
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 385, y: 245 } });
  ok(r.s === 409 && r.d?.codigo === "limite-de-movimento" && /custa 1,5/.test(r.d.erro), "no modo bloqueio o servidor recusa e diz o custo", r.d);
  r = await jogador.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === t).dados.x === 315, "e o token fica onde estava");
  r = await mestre.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 35, y: 35 } });
  ok(r.s === 200 && r.d.dados.usado === 7.5, "o mestre move sem ser barrado e sem gastar nem devolver deslocamento", r.d?.dados);

  r = await jogador.post(`${M}/turno`, {});
  ok(r.s === 403, "jogador nao muda o turno do mapa", r.s);
  r = await mestre.post(`${M}/turno`, {});
  ok(r.s === 200 && r.d.zerados === 1, "novo turno zera o gasto de quem gastou", r.d);
  r = await jogador.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === t).dados.usado === 0, "e o jogador ve o gasto zerado");

  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 105, y: 35 } });
  ok(r.d.dados.usado === 1.5, "uma casa custa 1,5 m", r.d?.dados);
  r = await jogador.post(`${M}/${mid}/desfazer`, {});
  ok(r.s === 200 && r.d.el.dados.x === 35 && r.d.el.dados.usado === 0, "o jogador desfaz o proprio movimento e o deslocamento volta", r.d);
  r = await jogador.post(`${M}/${mid}/desfazer`, {});
  ok(r.s === 409, "os movimentos antigos ja nao se aplicam (o token foi movido depois): nada a desfazer", r);
  r = await jogador.get(`${M}/${mid}/historico`);
  ok(r.s === 200 && r.d.length >= 3 && r.d.every(l => l.meu === true) && r.d.some(l => l.casas === 4) && r.d.some(l => l.desfeito),
    "o historico do jogador e so o dele, com as casas andadas e o que foi desfeito", r.d);
  r = await mestre.get(`${M}/${mid}/historico`);
  ok(r.s === 200 && r.d.some(l => l.meu === false) && r.d.some(l => l.operacao === "turno") && r.d.some(l => l.operacao === "criar") && r.d.every(l => l.quem),
    "o historico do mestre tem tudo, de todos", r.d.map(l => l.operacao));
  const seqMestre = r.d.find(l => l.meu === true).seq;
  r = await jogador.post(`${M}/${mid}/desfazer`, { seq: seqMestre });
  ok(r.s === 404, "ninguem desfaz a acao de outra pessoa", r.s);

  r = await mestre.del(`${M}/${mid}/elementos/${tG}`);
  ok(r.s === 200 && r.d.seq > 0, "remover devolve o seq da operacao", r.d);
  r = await mestre.post(`${M}/${mid}/desfazer`, { seq: r.d.seq });
  const novo = r.d?.el;
  ok(r.s === 200 && novo && novo.id !== tG && novo.dados.nome === "Guarda" && novo.dados.desl === 9, "desfazer a remocao recria o token com outro id", r.d);
  r = await mestre.get(`${M}/${mid}/historico`);
  ok(r.d.some(l => l.elemento === novo.id && l.operacao === "criar") && !r.d.some(l => l.elemento === tG), "o historico passa a apontar para o token recriado", r.d.map(l => l.elemento));
  r = await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Engano" } });
  const tE = r.d.id;
  r = await mestre.post(`${M}/${mid}/desfazer`, {});
  ok(r.s === 200 && r.d.el === null && r.d.id === tE, "desfazer a criacao tira o token", r.d);
  r = await mestre.get(`${M}/${mid}`);
  ok(!r.d.elementos.some(e => e.id === tE), "e ele nao esta mais no mapa");

  await mestre.put(`${M}/${mid}`, { grid: { tipo: "hex", tam: 70, escala: 1, unidade: "m" }, regras: { quem: "dono", limite: "bloqueio" } });
  await mestre.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 35, y: 40.4, desl: 2 } });
  await mestre.post(`${M}/turno`, {});
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 35, y: 161.7 } });
  ok(r.s === 200 && r.d.dados.usado === 2, "no hexagono, duas linhas abaixo custam 2 passos", r.d?.dados);
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 105, y: 161.7 } });
  ok(r.s === 409, "e mais um passo passa do limite de 2", r.s);
  await mestre.put(`${M}/${mid}`, { grid: { tipo: "quadrado", tam: 70, escala: 1, unidade: "m", diagonal: "eu" } });
  await mestre.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 35, y: 35, desl: 10 } });
  await mestre.post(`${M}/turno`, {});
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 245, y: 315 } });
  ok(r.s === 200 && r.d.dados.usado === 5, "euclidiana: 3 por 4 casas valem 5", r.d?.dados);
  r = await mestre.get(`${M}/${mid}/historico?limite=3`);
  ok(r.d.length === 3, "o historico respeita o limite pedido", r.d.length);

  await mestre.put(`${M}/${mid}`, { grid: { tipo: "quadrado", tam: 70, escala: 1, unidade: "m", diagonal: "1" }, regras: { quem: "dono", limite: "aviso" } });
  await mestre.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 35, y: 35, desl: 10 } });
  await mestre.post(`${M}/turno`, {});
  const idGuarda = String((await mestre.get(`${M}/${mid}`)).d.elementos.find(e => e.dados.nome === "Guarda").id), idCorr = String(t);
  const ordem = (rodada, vez) => ({ ativo: true, rodada, vez: vez === "Guarda" ? idGuarda : idCorr, ids: [idCorr, idGuarda], ini: { rodada, vez: vez === "Guarda" ? 0 : 1, lista: [{ nome: "Guarda", v: 15 }, { nome: "Corredora", v: 10 }] } });
  r = await jogador.put(`${M}/turno`, ordem(1, "Guarda"));
  ok(r.s === 403, "jogador nao informa a iniciativa", r.s);
  r = await mestre.put(`${M}/turno`, ordem(1, "Guarda"));
  ok(r.s === 200 && r.d.novo === true && r.d.rodada === 1, "a iniciativa que comeca e um turno novo", r.d);
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 105, y: 35 } });
  ok(r.s === 403 && /vez de Corredora/.test(r.d?.erro), "na vez de outro, o jogador nao move o proprio token e a tela diz de quem e a vez", r.d);
  r = await jogador.get(`${M}/${mid}`);
  const porNome = Object.fromEntries(r.d.elementos.map(e => [e.dados.nome, e]));
  ok(porNome.Corredora.esperaVez === true && porNome.Corredora.podeMover === false && porNome.Guarda.daVez === true, "o estado marca quem espera e de quem e a vez", { c: porNome.Corredora, g: porNome.Guarda?.daVez });
  r = await mestre.post(`${M}/${mid}/elementos`, { dono: eu.id, dados: { nome: "Estranho", x: 35, y: 105 } });
  const tEst = r.d.id;
  r = await jogador.put(`${M}/${mid}/elementos/${tEst}`, { dados: { x: 105, y: 105 } });
  ok(r.s === 200, "token sem vinculo com o elenco continua livre, tenha o nome que tiver", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 35, y: 35 } });
  ok(r.s === 200, "o mestre move qualquer um fora da vez");
  r = await mestre.put(`${M}/turno`, ordem(1, "Corredora"));
  ok(r.d.novo === false, "so passar a vez nao e turno novo", r.d);
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 105, y: 35 } });
  ok(r.s === 200 && r.d.dados.usado === 1, "na vez dele o jogador move e gasta", r.d);
  r = await jogador.post(`${M}/${mid}/desfazer`, {});
  ok(r.s === 200 && r.d.el.dados.x === 35, "e desfaz na propria vez", r.d);
  await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 105, y: 35 } });
  r = await mestre.put(`${M}/turno`, ordem(2, "Guarda"));
  ok(r.d.novo === true && r.d.rodada === 2, "a ordem que da a volta e um turno novo", r.d);
  r = await jogador.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === t).dados.usado === 0 && r.d.elementos.find(e => e.id === t).esperaVez === true, "o turno novo zera o gasto, mas libera so quem tem a vez");
  r = await mestre.get(`${M}/${mid}/historico?limite=5`);
  ok(r.d.some(l => l.operacao === "turno"), "o turno novo entra no historico");
  await mestre.put(`${M}/turno`, { ativo: false, ini: null });
  r = await jogador.put(`${M}/${mid}/elementos/${t}`, { dados: { x: 175, y: 35 } });
  ok(r.s === 200, "sem iniciativa em andamento o jogador volta a mover quando quiser", r.s);

  await mestre.post(`${M}/${mid}/ativo`, { ativo: false });
  r = await jogador.get(`${M}/${mid}/historico`);
  ok(r.s === 404, "historico de mapa desligado responde 404 ao jogador", r.s);
  r = await jogador.post(`${M}/${mid}/desfazer`, {});
  ok(r.s === 404, "e o desfazer tambem", r.s);
  r = await mestre.del(`${M}/${mid}`);
  ok(r.s === 204, "apagar o mapa leva o historico junto", r.s);
}

console.log("\n=== mapa: historico podado (os 500 mais novos) ===");
{
  const M = `/api/c/${cid}/mapas`;
  let r = await mestre.post(M, { nome: "Longo" });
  const mid = r.d.id;
  await mestre.post(`${M}/${mid}/ativo`, { ativo: true });
  const eu = (await jogador.get("/api/sessao")).d;
  const tJ = (await mestre.post(`${M}/${mid}/elementos`, { dono: eu.id, dados: { nome: "Antiga", x: 35, y: 35 } })).d.id;
  const tM = (await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Andarilho", x: 35, y: 105 } })).d.id;
  await jogador.put(`${M}/${mid}/elementos/${tJ}`, { dados: { x: 105, y: 35 } });
  r = await jogador.get(`${M}/${mid}/historico`);
  ok(r.d.length === 1, "o jogador ve o proprio movimento no historico", r.d.length);
  const move = (i) => mestre.put(`${M}/${mid}/elementos/${tM}`, { dados: { x: 35 + 70 * (i % 10), y: 105 } });
  for (let i = 1; i <= 560; i++) await move(i); // NOSONAR
  r = await jogador.get(`${M}/${mid}/historico`);
  ok(r.s === 200 && r.d.length === 0, "P-01: depois de 500 registros o historico do mapa perde os mais antigos", r.d?.length);
  r = await mestre.get(`${M}/${mid}/historico?limite=200`);
  ok(r.d.length === 200 && r.d.every(l => l.elemento === tM), "e continua com os mais novos", r.d.length);
  await mestre.post(`${M}/${mid}/ativo`, { ativo: false });
  await mestre.del(`${M}/${mid}`);
}

console.log("\n=== mapa: organizacao (camadas, desenho, grupo, trava, vida e marcas) ===");
{
  const M = `/api/c/${cid}/mapas`;
  let r = await mestre.post(M, { nome: "Organizado" });
  const mid = r.d.id;
  await mestre.post(`${M}/${mid}/ativo`, { ativo: true });
  const eu = (await jogador.get("/api/sessao")).d;
  r = await mestre.post(`${M}/${mid}/elementos`, { dono: eu.id, dados: { nome: "Heroina", x: 35, y: 35, vidaMax: 20, vida: 12, vidaPublica: false, marcas: [{ t: "Envenenado", c: "sangue" }, { t: "x", c: "invalida" }] } });
  const tH = r.d.id;
  ok(r.d.camada === "personagens" && r.d.dados.vidaMax === 20 && r.d.dados.vida === 12 && r.d.dados.marcas.length === 2 && r.d.dados.marcas[1].c === "aviso", "token nasce na camada Personagens, com vida e marcas (cor invalida cai para a padrao)", r.d);
  r = await mestre.post(`${M}/${mid}/elementos`, { visivel: false, camada: "npcs", dados: { nome: "Chefe", npcId: "n1", x: 105, y: 35, vidaMax: 50, vida: 50 } });
  const tC = r.d.id;
  ok(r.d.camada === "npcs", "token de NPC vai para a camada NPCs", r.d);
  r = await mestre.post(`${M}/${mid}/elementos`, { camada: "inventada", dados: { nome: "Aleatorio" } });
  ok(r.s === 200 && r.d.camada === "personagens", "camada desconhecida cai para a padrao", r.d);

  const des = (forma, pts, extra) => ({ tipo: "DESENHO", dados: { forma, pts, cor: "sangue", esp: 4, ...extra } });
  r = await jogador.post(`${M}/${mid}/elementos`, des("linha", [[0, 0], [70, 70]]));
  ok(r.s === 403, "jogador nao desenha", r.s);
  r = await mestre.post(`${M}/${mid}/elementos`, des("estrela", [[0, 0], [70, 70]]));
  ok(r.s === 400, "forma desconhecida e recusada", r.s);
  r = await mestre.post(`${M}/${mid}/elementos`, des("poligono", [[0, 0], [70, 70]]));
  ok(r.s === 400, "poligono com menos de tres pontos e recusado", r.s);
  r = await mestre.post(`${M}/${mid}/elementos`, des("linha", [[0, 0], ["a", 70]]));
  ok(r.s === 400, "ponto invalido e recusado", r.s);
  r = await mestre.post(`${M}/${mid}/elementos`, des("linha", [[0, 0], [70.04, 70.06]], { cor: "rosa-choque", rotulo: "Muro" }));
  ok(r.s === 200 && r.d.tipo === "DESENHO" && r.d.camada === "decoracao" && r.d.dados.cor === "ouro" && r.d.dados.pts[1][0] === 70 && r.d.dados.rotulo === "Muro", "desenho: camada Decoracao, cor fora da paleta cai para ouro, pontos arredondados", r.d);
  const dL = r.d.id;
  r = await mestre.post(`${M}/${mid}/elementos`, { ...des("circulo", [[400, 400], [470, 400]]), visivel: false });
  const dOculto = r.d.id;
  r = await mestre.post(`${M}/${mid}/elementos`, des("retangulo", [[700, 700], [840, 770]], { preench: 0.5 }));
  const dR = r.d.id;
  r = await jogador.get(`${M}/${mid}`);
  const ids = r.d.elementos.map(e => e.id);
  ok(ids.includes(dL) && ids.includes(dR) && !ids.includes(dOculto) && !ids.includes(tC), "o jogador ve o desenho visivel e nunca o oculto nem o NPC escondido", ids);
  const meuT = r.d.elementos.find(e => e.id === tH), dJ = r.d.elementos.find(e => e.id === dL);
  ok(meuT.dados.vidaMax === 20 && meuT.dados.vida === 12 && meuT.dados.marcas.length === 2, "o dono do token ve a vida e as marcas", meuT.dados);
  ok(dJ.podeMover === false && !("bloqueado" in dJ), "desenho nunca e movivel para o jogador e o bloqueio nao sai", dJ);
  r = await jogador.put(`${M}/${mid}/elementos/${dL}`, { dados: { pts: [[1, 1], [2, 2]] } });
  ok(r.s === 403, "jogador nao mexe no desenho", r.s);

  r = await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Guarda", x: 175, y: 35, vidaMax: 10, vida: 10, marcas: [{ t: "Atordoado", c: "aviso" }] } });
  const tG = r.d.id;
  r = await jogador.get(`${M}/${mid}`);
  let g = r.d.elementos.find(e => e.id === tG).dados;
  ok(!("vida" in g) && !("vidaMax" in g) && g.marcas?.[0]?.t === "Atordoado", "vida de token alheio nao sai para o jogador, as marcas saem", g);
  await mestre.put(`${M}/${mid}/elementos/${tG}`, { dados: { vidaPublica: true } });
  r = await jogador.get(`${M}/${mid}`);
  g = r.d.elementos.find(e => e.id === tG).dados;
  ok(g.vida === 10 && g.vidaMax === 10 && !("vidaPublica" in g), "com a vida publica o jogador a ve", g);
  await mestre.put(`${M}/${mid}/elementos/${tG}`, { dados: { vidaMax: 0 } });
  r = await mestre.get(`${M}/${mid}`);
  ok(!("vidaMax" in r.d.elementos.find(e => e.id === tG).dados) && !("vida" in r.d.elementos.find(e => e.id === tG).dados), "vida maxima 0 tira a barra", r.d);

  const pos = async id => (await mestre.get(`${M}/${mid}`)).d.elementos.find(e => e.id === id);
  r = await mestre.put(`${M}/${mid}/elementos`, { itens: [{ id: tG, dados: { x: 245, y: 105 } }, { id: dL, dados: { pts: [[70, 70], [140, 140]] } }, { id: dR, camada: "objetos" }] });
  ok(r.s === 200 && r.d.itens.length === 3 && r.d.seq > 0, "mover e organizar em grupo numa chamada", r.d);
  ok((await pos(tG)).dados.x === 245 && (await pos(dL)).dados.pts[0][0] === 70 && (await pos(dR)).camada === "objetos", "o grupo moveu o token, o desenho e trocou a camada");
  const hist = (await mestre.get(`${M}/${mid}/historico?limite=10`)).d.filter(h => h.seq === r.d.seq);
  ok(hist.length === 3, "as tres linhas do grupo levam o mesmo seq no historico", hist.length);
  r = await mestre.post(`${M}/${mid}/desfazer`, {});
  ok(r.s === 200 && Array.isArray(r.d.outros) && r.d.outros.length === 2, "um desfazer devolve o grupo inteiro", r.d);
  ok((await pos(tG)).dados.x === 175 && (await pos(dL)).dados.pts[0][0] === 0 && (await pos(dR)).camada === "decoracao", "o grupo voltou ao que era");
  r = await jogador.put(`${M}/${mid}/elementos`, { itens: [{ id: tH, dados: { x: 1, y: 1 } }] });
  ok(r.s === 403, "jogador nao usa a operacao em grupo", r.s);
  r = await mestre.put(`${M}/${mid}/elementos`, { itens: [] });
  ok(r.s === 400, "grupo vazio e recusado", r.s);
  r = await mestre.put(`${M}/${mid}/elementos`, { itens: [{ id: tG, dados: { x: 999, y: 999 } }, { id: 999999, dados: { x: 1, y: 1 } }] });
  ok(r.s === 404 && (await pos(tG)).dados.x === 175, "um item que nao existe derruba o grupo todo e nada muda", r.s);

  r = await mestre.put(`${M}/${mid}/elementos`, { itens: [{ id: dL, remover: true }, { id: dR, remover: true }] });
  ok(r.s === 200 && r.d.itens.every(i => i.removido), "remover em grupo", r.d);
  r = await mestre.post(`${M}/${mid}/desfazer`, { seq: r.d.seq });
  ok(r.s === 200 && r.d.outros?.length === 1, "desfazer a remocao em grupo recria todos", r.d);
  r = await mestre.get(`${M}/${mid}`);
  ok(r.d.elementos.filter(e => e.tipo === "DESENHO").length === 3 && r.d.elementos.filter(e => e.tipo === "DESENHO").every(e => e.dados.pts?.length >= 2), "o que foi recriado e desenho, com os pontos de antes", r.d.elementos.map(e => e.tipo));

  const dL2 = r.d.elementos.find(e => e.tipo === "DESENHO" && e.dados.forma === "linha").id;
  r = await mestre.put(`${M}/${mid}/elementos/${dL2}`, { bloqueado: true });
  ok(r.s === 200 && r.d.bloqueado === true && r.d.trancado === true && r.d.podeMover === false, "o mestre tranca um elemento", r.d);
  r = await mestre.put(`${M}/${mid}/elementos/${dL2}`, { dados: { pts: [[5, 5], [9, 9]] } });
  ok(r.s === 409, "trancado, nem o mestre mexe", r.s);
  r = await mestre.del(`${M}/${mid}/elementos/${dL2}`);
  ok(r.s === 409, "trancado, nem o mestre remove", r.s);
  r = await mestre.put(`${M}/${mid}/elementos`, { itens: [{ id: tG, dados: { x: 300, y: 300 } }, { id: dL2, dados: { pts: [[5, 5], [9, 9]] } }] });
  ok(r.s === 409 && (await pos(tG)).dados.x === 175, "grupo com um item trancado nao muda nada", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${dL2}`, { bloqueado: false });
  ok(r.s === 200 && r.d.bloqueado === false, "destrancar e o unico pedido que passa", r.d);
  r = await mestre.put(`${M}/${mid}`, { regras: { trancadas: ["decoracao", "inventada", "decoracao"] } });
  ok(r.s === 200 && JSON.stringify(r.d.regras.trancadas) === '["decoracao"]' && r.d.regras.quem === "dono", "camada trancada fica no mapa, sem repetir nem aceitar nome inventado", r.d.regras);
  r = await mestre.put(`${M}/${mid}/elementos/${dL2}`, { dados: { pts: [[5, 5], [9, 9]] } });
  ok(r.s === 409, "elemento de camada trancada nao se mexe", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${dL2}`, { bloqueado: false, camada: "objetos" });
  ok(r.s === 409, "a camada trancada nao se destranca pelo elemento", r.s);
  r = await mestre.put(`${M}/${mid}`, { grid: { tipo: "quadrado", tam: 70 }, regras: { quem: "todos", limite: "aviso" } });
  ok(JSON.stringify(r.d.regras.trancadas) === '["decoracao"]' && r.d.regras.quem === "todos", "editar so quem move nao destranca as camadas", r.d.regras);
  r = await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", trancadas: [] } });
  r = await mestre.put(`${M}/${mid}/elementos/${dL2}`, { dados: { pts: [[5, 5], [9, 9]] }, camada: "objetos" });
  ok(r.s === 200 && r.d.camada === "objetos" && r.d.dados.pts[0][0] === 5, "destrancada a camada, o elemento volta a mexer e trocar de camada", r.d);
  r = await mestre.put(`${M}/${mid}`, { regras: { trancaTudo: true } });
  ok(r.s === 200 && r.d.regras.trancaTudo === true, "trancar tudo fica gravado no mapa", r.d.regras);
  r = await mestre.put(`${M}/${mid}/elementos/${dL2}`, { dados: { pts: [[6, 6], [9, 9]] } });
  ok(r.s === 409, "com tudo trancado, o desenho nao se mexe", r.s);
  r = await mestre.del(`${M}/${mid}/elementos/${dL2}`);
  ok(r.s === 409, "nem se remove", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${tG}`, { visivel: (await pos(tG)).visivel });
  ok(r.s === 200, "e o token de personagem continua livre", r.s);
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "PAREDE", dados: { kind: "porta", pts: [[1, 1], [1, 9]] } });
  const portaPresa = r.d.id;
  r = await mestre.put(`${M}/${mid}/elementos/${portaPresa}`, { dados: { aberta: true } });
  ok(r.s === 200 && r.d.dados.aberta === true, "a porta trancada junto ainda abre", r.d);
  r = await mestre.put(`${M}/${mid}/elementos/${portaPresa}`, { dados: { aberta: false, pts: [[2, 2], [2, 9]] } });
  ok(r.s === 409, "mas nao sai do lugar", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${portaPresa}`, { bloqueado: true });
  ok(r.s === 200 && r.d.bloqueado === true, "com tudo trancado, da para trancar a porta", r.d);
  r = await mestre.put(`${M}/${mid}/elementos/${portaPresa}`, { dados: { aberta: false } });
  ok(r.s === 409, "porta trancada nao abre nem fecha", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${portaPresa}`, { bloqueado: false, dados: { pts: [[2, 2], [2, 9]] } });
  ok(r.s === 409, "destrancar a porta nao fura o cadeado do mapa", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${portaPresa}`, { bloqueado: false });
  ok(r.s === 200, "e ela destranca", r.s);
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "FOG", dados: { forma: "retangulo", pts: [[1, 1], [9, 9]], revela: true } });
  const nevoaLivre = r.d.id;
  r = await mestre.put(`${M}/${mid}/elementos/${nevoaLivre}`, { dados: { pts: [[2, 2], [9, 9]] } });
  ok(r.s === 200, "a nevoa fica fora do cadeado", r.s);
  r = await mestre.del(`${M}/${mid}/elementos/${nevoaLivre}`);
  ok(r.s < 300, "e continua podendo sair", r.s);
  r = await mestre.put(`${M}/${mid}`, { regras: { quem: "dono" } });
  ok(r.d.regras.trancaTudo === true, "editar outra regra nao destranca tudo", r.d.regras);
  r = await mestre.put(`${M}/${mid}`, { regras: { trancaTudo: false } });
  r = await mestre.del(`${M}/${mid}/elementos/${portaPresa}`);
  ok(r.s < 300, "destrancado, a porta sai", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${tH}`, { bloqueado: true });
  r = await jogador.put(`${M}/${mid}/elementos/${tH}`, { dados: { x: 70, y: 70 } });
  ok(r.s === 403, "token trancado nao anda nem para o dono", r.s);
  r = await jogador.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === tH).podeMover === false, "e a tela do jogador ja chega dizendo que nao pode mover", r.d);
  r = await mestre.put(`${M}/${mid}/elementos/${tH}`, { bloqueado: false });

  r = await jogador.put(`${M}/${mid}/elementos/${tH}`, { dados: { vida: 5, marcas: [{ t: "Cansada", c: "aviso" }] } });
  ok(r.s === 200 && r.d.dados.vida === 5 && r.d.dados.marcas[0].t === "Cansada", "o dono muda a propria vida e as marcas", r.d);
  r = await jogador.put(`${M}/${mid}/elementos/${tH}`, { dados: { vida: 500 } });
  ok(r.s === 200 && r.d.dados.vida === 20, "a vida do jogador nunca passa do maximo", r.d);
  r = await jogador.put(`${M}/${mid}/elementos/${tH}`, { dados: { vidaMax: 999, nome: "Outra", vida: 4 } });
  ok(r.s === 200 && r.d.dados.vidaMax === 20 && r.d.dados.nome === "Heroina" && r.d.dados.vida === 4, "o jogador nao muda vida maxima nem o nome", r.d);
  r = await jogador.put(`${M}/${mid}/elementos/${tG}`, { dados: { vida: 1 } });
  ok(r.s === 403, "jogador nao mexe na vida de token que nao e dele", r.s);
  r = await jogador.post(`${M}/${mid}/ping`, { x: 100, y: 100 });
  ok(r.s === 204, "jogador aponta um ponto do mapa", r.s);
  r = await jogador.post(`${M}/${mid}/leva`, { x: 100, y: 100, z: 1 });
  ok(r.s === 403, "so o mestre leva a visao de todos", r.s);
  r = await mestre.post(`${M}/${mid}/leva`, { x: 100, y: 100, z: 1.5 });
  ok(r.s === 204, "o mestre leva a visao de todos ate um ponto", r.s);
  r = await mestre.put(`${M}/${mid}`, { regras: { clima: "neve" } });
  ok(r.s === 200 && r.d.regras.clima === "neve" && r.d.regras.quem === "dono", "o clima fica no mapa sem mexer no resto das regras", r.d.regras);
  r = await mestre.put(`${M}/${mid}`, { regras: { clima: "furacao" } });
  ok(r.s === 200 && r.d.regras.clima === "nenhum", "clima fora da lista vira nenhum", r.d.regras);
  const ordemDe = async id => (await mestre.get(`${M}/${mid}`)).d.elementos.findIndex(e => e.id === id);
  await mestre.put(`${M}/${mid}/elementos`, { itens: [{ id: tH, ordem: "frente" }] });
  const total = (await mestre.get(`${M}/${mid}`)).d.elementos.length;
  ok(await ordemDe(tH) === total - 1, "para a frente poe o elemento por ultimo na lista");
  await mestre.put(`${M}/${mid}/elementos`, { itens: [{ id: tH, ordem: "tras" }] });
  ok(await ordemDe(tH) === 0, "para tras poe o elemento por primeiro");
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso" }, grid: { tipo: "quadrado", tam: 70, escala: 1, unidade: "m", diagonal: "1" } });
  await mestre.put(`${M}/${mid}/elementos/${tH}`, { dados: { x: 35, y: 35, desl: 20 } });
  r = await jogador.put(`${M}/${mid}/elementos/${tH}`, { dados: { x: 245, y: 35 }, trajeto: [[35, 245], [245, 245]] });
  ok(r.s === 200 && r.d.dados.usado === 9, "o desvio custa: 3 casas para baixo, 3 de lado e 3 de volta", r.d?.dados);
  await mestre.post(`${M}/turno`, {});
  r = await jogador.put(`${M}/${mid}/elementos/${tH}`, { dados: { x: 35, y: 35 }, trajeto: [[175, 35]] });
  ok(r.s === 200 && r.d.dados.usado === 3, "um caminho que nao desvia custa a reta", r.d?.dados);
  const jsonFicha = (val, max) => JSON.stringify({ campos: [{ sec: "R", rot: "Vida", tipo: "barra", val, max }] });
  r = await jogador.post(`/api/c/${cid}/fichas`, { nome: "Vinculada", json: jsonFicha("8", "10") });
  const fV = r.d.id;
  r = await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Ligada", fichaId: fV, vinculo: true, vidaMax: 10, vida: 8, vidaCampo: "Vida", x: 35, y: 245 } });
  const tV = r.d.id;
  await jogador.put(`/api/c/${cid}/fichas/${fV}`, { nome: "Vinculada", json: jsonFicha("3", "12") });
  r = await mestre.get(`${M}/${mid}`);
  const lig = r.d.elementos.find(e => e.id === tV).dados;
  ok(lig.vida === 3 && lig.vidaMax === 12, "mudar a barra na ficha muda a vida do token vinculado", lig);
  await mestre.put(`${M}/${mid}/elementos/${tV}`, { dados: { vida: 7 } });
  const fl = (await mestre.get(`/api/c/${cid}/fichas`)).d.find(f => f.id === fV);
  ok(JSON.parse(fl.json).campos[0].val === "7", "mudar a vida do token muda a barra da ficha", fl);
  const jsonVisao = v => JSON.stringify({ campos: [{ sec: "R", rot: "Vida", tipo: "barra", val: "7", max: "12" }], ...(v === undefined ? {} : { visao: v }) });
  await jogador.put(`/api/c/${cid}/fichas/${fV}`, { nome: "Vinculada", json: jsonVisao(12) });
  r = await jogador.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === tV).dados.visaoFicha === 12, "o alcance escrito na ficha vai para o token ligado a ela (e o dono o recebe)", r.d.elementos.find(e => e.id === tV)?.dados);
  await jogador.put(`/api/c/${cid}/fichas/${fV}`, { nome: "Vinculada", json: jsonVisao("") });
  r = await mestre.get(`${M}/${mid}`);
  ok(!("visaoFicha" in r.d.elementos.find(e => e.id === tV).dados), "campo vazio na ficha tira o alcance do token", r.d.elementos.find(e => e.id === tV)?.dados);
  await jogador.put(`/api/c/${cid}/fichas/${fV}`, { nome: "Vinculada", json: jsonVisao(500) });
  r = await mestre.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === tV).dados.visaoFicha === 100, "o alcance da ficha tambem fica preso a 100 casas", r.d.elementos.find(e => e.id === tV)?.dados);
  await jogador.put(`${M}/${mid}/elementos/${tV}`, { dados: { visaoFicha: 1, visao: 1 } });
  r = await mestre.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === tV).dados.visaoFicha === 100 && !("visao" in r.d.elementos.find(e => e.id === tV).dados), "jogador nao escreve o alcance no token", r.d.elementos.find(e => e.id === tV)?.dados);
  await jogador.put(`/api/c/${cid}/fichas/${fV}`, { nome: "Vinculada", json: jsonFicha("7", "12") });
  await mestre.put(`${M}/${mid}/elementos/${tV}`, { dados: { vinculo: false } });
  await jogador.put(`/api/c/${cid}/fichas/${fV}`, { nome: "Vinculada", json: jsonFicha("1", "12") });
  ok((await mestre.get(`${M}/${mid}`)).d.elementos.find(e => e.id === tV).dados.vida === 7, "sem o vinculo, a ficha nao mexe mais no token");

  const F = `/api/c/${cid}/fichas`, jid = (await jogador.get("/api/sessao")).d.id;
  const jsonImg = token => JSON.stringify({ campos: [], img: "img/icone.png", ...(token ? { token } : {}) });
  r = await jogador.post(F, { nome: "Com token", json: jsonImg("img/token-a.png") });
  const fT = r.d.id;
  r = await jogador.post(`${F}/${fT}/tokens`, { mapa: mid });
  ok(r.s === 200 && r.d.dados.img === "img/token-a.png" && r.d.meu === true, "o dono poe a propria ficha no mapa ativo, com a imagem do token (nao o icone)", r.d);
  const tT = r.d.id;
  r = await jogador.post(`${F}/${fT}/tokens`, { mapa: mid });
  ok(r.s === 409, "o jogador poe uma peca so por ficha em cada mapa", r.s);
  await jogador.put(`${F}/${fT}`, { nome: "Com token", json: jsonImg("img/token-b.png") });
  r = await mestre.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === tT).dados.img === "img/token-b.png", "trocar a imagem do token na ficha troca a do token ligado", r.d.elementos.find(e => e.id === tT)?.dados);
  await jogador.put(`${F}/${fT}`, { nome: "Com token", json: JSON.stringify({ campos: [] }) });
  r = await mestre.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === tT).dados.img === "img/token-b.png", "ficha sem imagem nenhuma nao apaga a do token");
  await jogador.put(`${F}/${fT}`, { nome: "Com token", json: jsonImg("img/token-b.png") });
  r = await jogador.get(`${F}/${fT}/tokens`);
  ok(r.s === 200 && r.d.length === 1 && r.d[0].id === tT && r.d[0].podeSoltar === true, "a ficha lista o token ligado a ela", r.d);
  ok((await jogador.get(F)).d.find(f => f.id === fT).tokenImg === "img/token-b.png", "a lista de fichas leva a imagem do token ligado (tokenImg)");
  r = await mestre.post(F, { nome: "Do mestre 2", json: "{}" });
  const fM2 = r.d.id;
  ok((await jogador.get(`${F}/${fM2}/tokens`)).s === 404 && (await jogador.post(`${F}/${fM2}/tokens`, { mapa: mid })).s === 404,
    "tokens da ficha de outra pessoa nao existem para o jogador (404)");
  r = await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Do mestre", x: 70, y: 70 } });
  const tM = r.d.id;
  ok((await jogador.post(`${F}/${fT}/tokens`, { mapa: mid, elemento: tM })).s === 404, "o jogador nao liga a ficha a um token que nao controla");
  r = await mestre.post(`${F}/${fT}/tokens`, { mapa: mid, elemento: tM });
  ok(r.s === 200 && r.d.dados.fichaId === fT && r.d.dono === jid && r.d.dados.img === "img/token-b.png",
    "o mestre liga um token ja posto: ele passa a seguir a ficha e a ser do dono dela", r.d);
  r = await jogador.del(`${F}/${fT}/tokens/${tT}`);
  ok(r.s === 204, "o dono desliga o token da ficha", r.s);
  const solto = (await mestre.get(`${M}/${mid}`)).d.elementos.find(e => e.id === tT);
  ok(!!solto && !("fichaId" in solto.dados) && !("vinculo" in solto.dados), "desligado, o token fica no mapa sem o vinculo", solto?.dados);
  r = await jogador.post(`${F}/${fT}/imagem`, null, { form: forma("arquivo", PNG, "eu.png", "image/png") });
  ok(r.s === 200 && /^img\/ficha-\d+-\d+\.png$/.test(r.d.arquivo), "o jogador envia o icone pela ficha, com nome proprio", r.d);
  const enviada = ((await mestre.get(`/api/c/${cid}/midia`)).d.imagens || []).find(i => i.arquivo === r.d.arquivo);
  ok(!!enviada && (await mestre.del(`/api/c/${cid}/midia/${enviada.id}`)).s < 300, "o icone enviado pelo jogador aparece no catalogo do mestre");
  r = await jogador.post(`${F}/${fT}/imagem`, null, { form: forma("arquivo", Buffer.from("<svg/>"), "x.svg", "image/svg+xml") });
  ok(r.s === 400, "imagem SVG nao entra pela ficha", r.s);
  ok((await jogador.post(`${F}/${fM2}/imagem`, null, { form: forma("arquivo", PNG, "eu.png", "image/png") })).s === 404, "nem pela ficha de outra pessoa");

  const jsonVars = b => JSON.stringify({ campos: [], tokens: [{ id: "a", nome: "Desarmado", img: "img/va.png" }, { id: "b", nome: "Armado", img: b }] });
  await jogador.put(`${F}/${fT}`, { nome: "Com token", json: jsonVars("img/vb.png") });
  let tv = (await mestre.get(`${M}/${mid}`)).d.elementos.find(e => e.id === tM).dados;
  ok(tv.vars?.length === 2 && tv.variante === "a" && tv.img === "img/va.png", "as variacoes da ficha vao para o token ligado, na padrao", tv);
  r = await jogador.put(`${M}/${mid}/elementos/${tM}`, { dados: { variante: "b" } });
  ok(r.s === 200 && r.d.dados.img === "img/vb.png" && r.d.dados.variante === "b", "o dono troca a variacao no mapa e a imagem vem da ficha", r.d?.dados);
  r = await jogador.put(`${M}/${mid}/elementos/${tM}`, { dados: { variante: "inventada", img: "img/outra.png" } });
  ok(r.d?.dados?.img === "img/vb.png" && r.d.dados.variante === "b", "variacao que o token nao tem, e imagem mandada pelo navegador, nao entram", r.d?.dados);
  await jogador.put(`${F}/${fT}`, { nome: "Com token", json: jsonVars("img/vb2.png") });
  tv = (await mestre.get(`${M}/${mid}`)).d.elementos.find(e => e.id === tM).dados;
  ok(tv.variante === "b" && tv.img === "img/vb2.png", "trocar a imagem de uma variacao na ficha troca a do token que esta nela", tv);
  r = await mestre.put(`${M}/${mid}/elementos/${tM}`, { dados: { variante: "a" } });
  ok(r.d?.dados?.img === "img/va.png", "o mestre tambem troca a variacao", r.d?.dados);

  r = await mestre.put(`${F}/${fM2}/dono`, { usuario: jid });
  ok(r.s === 200 && r.d.jogador === true && r.d.donoId === jid, "o mestre vincula a jogadora a ficha (vira ficha de personagem)", r.d);
  ok((await jogador.get(F)).d.some(f => f.id === fM2), "a jogadora passa a ver a ficha que recebeu");
  ok((await jogador.put(`${F}/${fM2}/dono`, { usuario: 0 })).s === 403, "so o mestre troca o dono da ficha");
  r = await mestre.post(`${F}/${fM2}/tokens`, { mapa: mid });
  const tD = r.d.id;
  r = await mestre.put(`${F}/${fM2}/dono`, { usuario: 0 });
  ok(r.s === 200 && r.d.jogador === false && !(await jogador.get(F)).d.some(f => f.id === fM2), "sem ninguem, a ficha volta ao mestre (ficha de NPC)", r.d);
  ok((await mestre.get(`${M}/${mid}`)).d.elementos.find(e => e.id === tD).dono !== jid, "o token ligado volta junto com a ficha");
  ok((await mestre.put(`${F}/${fM2}/dono`, { usuario: 999999 })).s === 400, "nao entrega a ficha a quem nao esta na campanha");

  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "DESENHO", dados: { forma: "livre", pts: [[10, 10], [20, 14], [30, 30], [44, 41]] } });
  ok(r.s === 200 && r.d.dados.forma === "livre" && r.d.dados.pts.length === 4, "o desenho livre entra com todos os pontos", r.d);
  ok((await mestre.post(`${M}/${mid}/elementos`, { tipo: "DESENHO", dados: { forma: "livre", pts: [[10, 10]] } })).s === 400, "desenho livre precisa de dois pontos");

  await mestre.post(`${M}/${mid}/ativo`, { ativo: false });
  r = await mestre.del(`${M}/${mid}`);
  ok(r.s === 204, "apagar o mapa leva tudo junto", r.s);
}

console.log("\n=== mapa: paredes, rota, visao e nevoa ===");
{
  const M = `/api/c/${cid}/mapas`;
  let r = await mestre.post(M, { nome: "Paredes" });
  const mid = r.d.id;
  await mestre.post(`${M}/${mid}/ativo`, { ativo: true });
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso" }, grid: { tipo: "quadrado", tam: 70, escala: 1, unidade: "m", diagonal: "1" } });
  const eu = (await jogador.get("/api/sessao")).d;
  r = await mestre.post(`${M}/${mid}/elementos`, { dono: eu.id, dados: { nome: "Corredora", x: 105, y: 525, desl: 100 } });
  const tC = r.d.id;
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "PAREDE", visivel: false, dados: { kind: "lixo", pts: [[350, 210], [350, 840]] } });
  const wP = r.d.id;
  ok(r.s === 200 && r.d.tipo === "PAREDE" && r.d.camada === "cenario" && r.d.visivel === true && r.d.dados.kind === "parede" && r.d.dados.aberta === false, "parede nasce visivel (mesmo pedindo oculta), na camada Cenario, e tipo desconhecido cai para parede", r.d);
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "PAREDE", dados: { pts: [[0, 0]] } });
  ok(r.s === 400, "parede com um ponto so e recusada", r.s);
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "FOG", dados: { forma: "linha", pts: [[0, 0], [10, 10]] } });
  ok(r.s === 400, "area de nevoa so aceita retangulo, circulo ou poligono", r.s);
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "FOG", dados: { forma: "traco", pts: [[100, 100], [300, 120], [500, 100]], larg: 2, ponta: "triangulo", suave: false, revela: true } });
  ok(r.s === 200 && r.d.dados.forma === "traco" && r.d.dados.larg === 4 && r.d.dados.ponta === "redondo" && r.d.dados.suave === false && r.d.dados.pts.length === 3, "o pincel pinta um traco de nevoa: largura presa a 4 px no minimo, ponta desconhecida vira redonda", r.d?.dados);
  const fT = r.d.id;
  r = await mestre.put(`${M}/${mid}/elementos/${fT}`, { dados: { larg: 5000, ponta: "losango" } });
  ok(r.s === 200 && r.d.dados.larg === 1000 && r.d.dados.ponta === "losango" && r.d.dados.suave === false && r.d.dados.pts.length === 3, "mudar so a largura e a ponta do traco mantem o resto", r.d?.dados);
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "FOG", dados: { forma: "traco", pts: [[200, 200]], revela: false } });
  ok(r.s === 200 && r.d.dados.pts.length === 1 && r.d.dados.larg === 70 && r.d.dados.suave === true && r.d.dados.revela === false, "um clique do pincel e um traco de um ponto, com 70 px e borda macia de saida", r.d?.dados);
  await mestre.del(`${M}/${mid}/elementos/${r.d.id}`);
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "FOG", dados: { forma: "traco", pts: Array.from({ length: 130 }, (_, i) => [i * 5, 50]) } });
  ok(r.s === 200 && r.d.dados.pts.length === 100, "o traco guarda no maximo 100 pontos", r.d?.dados?.pts?.length);
  await mestre.del(`${M}/${mid}/elementos/${r.d.id}`);
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "FOG", dados: { forma: "retangulo", larg: 99, pts: [[0, 0], [700, 700]], revela: true } });
  ok(r.s === 200 && !("larg" in r.d.dados), "so o traco carrega largura, ponta e borda", r.d?.dados);
  const fA = r.d.id;
  await mestre.del(`${M}/${mid}/elementos/${fT}`);
  ok(r.s === 200 && r.d.tipo === "FOG" && r.d.dados.revela === true, "area de nevoa que revela", r.d);
  r = await jogador.post(`${M}/${mid}/elementos`, { tipo: "PAREDE", dados: { pts: [[0, 0], [10, 10]] } });
  ok(r.s === 403, "jogador nao cria parede", r.s);
  r = await jogador.put(`${M}/${mid}/elementos/${wP}`, { dados: { pts: [[0, 0], [10, 10]] } });
  ok(r.s === 403, "jogador nao mexe na parede", r.s);
  r = await jogador.del(`${M}/${mid}/elementos/${fA}`);
  ok(r.s === 403, "jogador nao remove area de nevoa", r.s);
  r = await jogador.get(`${M}/${mid}`);
  ok(!r.d.elementos.some(e => e.tipo === "PAREDE" || e.tipo === "FOG") && r.d.vista?.paredes === true, "parede e area de nevoa nunca saem para o jogador (a vista so diz que ha paredes)", r.d.elementos.map(e => e.tipo));
  r = await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "visao" } });
  ok(r.s === 200 && r.d.regras.fog === "visao", "o mapa guarda o modo da nevoa", r.d?.regras);
  r = await mestre.put(`${M}/${mid}`, { regras: { quem: "todos", limite: "aviso" } });
  ok(r.d.regras.fog === "visao" && r.d.regras.quem === "todos", "editar so as outras regras nao desliga a nevoa", r.d?.regras);
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "xyz" } });
  r = await mestre.get(`${M}/${mid}`);
  ok(r.d.mapa.regras.fog === "nenhum", "modo de nevoa desconhecido cai para nenhum", r.d.mapa.regras);
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "visao" } });
  r = await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { visao: 500 } });
  ok(r.d.dados.visao === 100, "alcance da visao fica preso a 100 casas", r.d?.dados);
  await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { visao: 8 } });
  r = await jogador.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === tC).dados.visao === 8, "o dono do token recebe o alcance da visao dele", r.d.elementos.find(e => e.id === tC).dados);
  r = await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { visao: null } });
  ok(r.s === 200 && !("visao" in r.d.dados), "alcance vazio tira o alcance do token: vale o da ficha ou o padrao do mapa", r.d?.dados);
  await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { visao: 8 } });
  r = await mestre.get(`${M}/${mid}`);
  ok(r.d.mapa.regras.fogMemoria === false && r.d.mapa.regras.fogVer === 0 && r.d.mapa.regras.visaoPadrao === 6, "o mapa nasce sem memoria do explorado, na versao 0 e com alcance padrao de 6 casas", r.d.mapa.regras);
  r = await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "visao", fogMemoria: true, fogVer: 2, visaoPadrao: 9 } });
  ok(r.d.regras.fogMemoria === true && r.d.regras.fogVer === 2 && r.d.regras.visaoPadrao === 9, "o mapa guarda a memoria, a versao dela e o alcance padrao", r.d?.regras);
  r = await mestre.put(`${M}/${mid}`, { regras: { quem: "todos", limite: "aviso" } });
  ok(r.d.regras.fogMemoria === true && r.d.regras.fogVer === 2 && r.d.regras.visaoPadrao === 9 && r.d.regras.fog === "visao", "editar so as outras regras nao apaga a memoria, a versao nem o alcance padrao", r.d?.regras);
  r = await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", visaoPadrao: 999 } });
  ok(r.d.regras.visaoPadrao === 100, "o alcance padrao fica preso a 100 casas", r.d?.regras);
  r = await jogador.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fogMemoria: false } });
  ok(r.s === 403, "jogador nao muda as regras da nevoa", r.s);
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "visao", fogMemoria: false, fogVer: 0, visaoPadrao: 6 } });
  await mestre.del(`${M}/${mid}/elementos/${fA}`);
  r = await mestre.post(`/api/c/${cid}/midia/img`, null, { form: forma("arquivo", pngGrande(2100, 1400), "masmorra.png", "image/png", { nome: "masmorra" }) });
  const imgP = r.d.arquivo, imgPId = r.d.id;
  r = await mestre.put(`${M}/${mid}`, { imagem: imgP });
  ok(r.s === 200 && r.d.largura === 2100 && r.d.altura === 1400, "o mapa ganha a imagem (do mesmo tamanho)", r.d);
  const tPerto = (await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Perto", x: 245, y: 525 } })).d.id;
  const tAtras = (await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Atras", x: 455, y: 525 } })).d.id;
  const tLonge = (await mestre.post(`${M}/${mid}/elementos`, { dados: { nome: "Longe", x: 105, y: 1300 } })).d.id;
  const dPerto = (await mestre.post(`${M}/${mid}/elementos`, { tipo: "DESENHO", dados: { forma: "circulo", pts: [[200, 500], [230, 500]] } })).d.id;
  const dLonge = (await mestre.post(`${M}/${mid}/elementos`, { tipo: "DESENHO", dados: { forma: "circulo", pts: [[1900, 200], [1950, 200]] } })).d.id;
  r = await jogador.get(`${M}/${mid}`);
  let idsJ = r.d.elementos.map(e => e.id);
  ok(idsJ.includes(tC) && idsJ.includes(tPerto) && !idsJ.includes(tAtras) && !idsJ.includes(tLonge), "o jogador recebe o proprio token e o que ele ve; atras da parede e longe demais, nao", idsJ);
  ok(idsJ.includes(dPerto) && !idsJ.includes(dLonge), "desenho so chega onde o jogador ve", idsJ);
  ok(r.d.vista.modo === "visao" && r.d.vista.png?.startsWith("data:image/png;base64,") && r.d.vista.cel === 5 && r.d.vista.cols === 420, "a vista traz a mascara da nevoa (casas de 5 px)", { ...r.d.vista, png: r.d.vista.png?.slice(0, 30) });
  const tl = r.d.vista.tiles;
  ok(tl?.cols === 5 && tl.lins === 3 && tl.v[0] && !tl.v[4] && !tl.v[14], "so os pedacos perto do que ele ve tem versao", tl?.v);
  r = await jogador.get(`${M}/${mid}/tile/4/0`);
  ok(r.s === 404, "o pedaco que a nevoa cobre inteiro nao sai para o jogador", r.s);
  r = await mestre.get(`${M}/${mid}/tile/4/0`);
  ok(r.s === 200 && /image\//.test(r.tipo), "o mestre recebe qualquer pedaco", r.s);
  r = await jogador.get(`${M}/${mid}/tile/0/1?v=${encodeURIComponent(tl.v[5])}`);
  const recortado = r.bruto.length;
  ok(r.s === 200 && /jpeg/.test(r.tipo), "o pedaco meio visto sai recortado", r.s);
  r = await mestre.get(`${M}/${mid}/tile/0/1`);
  ok(r.bruto.length > recortado, "e com menos imagem do que o do mestre (o coberto vem preto)", { jogador: recortado, mestre: r.bruto.length });
  for (const q of ["", "?mini=1"]) {
    r = await jogador.get(`/midia/c${cid}/${imgP}${q}`); // NOSONAR
    ok(r.s === 403, "a imagem inteira nao sai pela midia" + (q ? " (miniatura)" : ""), r.s);
  }
  r = await jogador.post(`${M}/${mid}/rota`, { id: tC, x: 595, y: 525 });
  ok(r.s === 200 && r.d.pts?.length >= 3, "o jogador pergunta a rota ate o outro lado da parede e ela a contorna", r.d);
  r = await jogador.post(`${M}/${mid}/rota`, { id: tC, x: 245, y: 700 });
  ok(r.s === 200 && r.d.livre === true, "sem parede no meio, a rota e livre", r.d);
  r = await jogador.post(`${M}/${mid}/rota`, { id: tPerto, x: 245, y: 700 });
  ok(r.s === 403, "rota so de token que ele pode mover", r.s);
  r = await jogador.post(`${M}/${mid}/rota`, { id: tAtras, x: 245, y: 700 });
  ok(r.s === 403, "nem de um que ele nao ve", r.s);
  const sse2 = await fetch(B + `${M}/eventos`, { headers: { Cookie: Object.entries(jogador.cookies).map(([k, v]) => k + "=" + v).join("; "), Accept: "text/event-stream" } });
  const leitor2 = sse2.body.getReader(), dec2 = new TextDecoder();
  let rec2 = "";
  const espera2 = async (re, ms = 2500) => {
    const fim = Date.now() + ms;
    while (!re.test(rec2) && Date.now() < fim) {
      const p = await Promise.race([leitor2.read(), new Promise(res => setTimeout(() => res({ timeout: true }), Math.max(1, fim - Date.now())))]);
      if (p.timeout || p.done) break;
      rec2 += dec2.decode(p.value);
    }
    return re.test(rec2);
  };
  await espera2(/"tipo":"ola"/);
  rec2 = "";
  await mestre.put(`${M}/${mid}/elementos/${tAtras}`, { dados: { x: 1800, y: 900 } });
  ok(await espera2(/"tipo":"vista"/) && !/Atras|"elemento"/.test(rec2), "o mestre move um token: o jogador recebe 'vista', sem o token", rec2);
  await leitor2.cancel();
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "visao", fogMemoria: true } });
  await jogador.get(`${M}/${mid}`);
  await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 1100, y: 300 } });
  r = await jogador.get(`${M}/${mid}`);
  idsJ = r.d.elementos.map(e => e.id);
  ok(r.d.vista.tiles.v[5] && !idsJ.includes(tPerto) && idsJ.includes(tC), "com a memoria, o lugar de antes continua com imagem, mas o token de la some", { v: r.d.vista.tiles.v, idsJ });
  r = await jogador.get(`${M}/${mid}/tile/0/1`);
  ok(r.s === 200, "e o pedaco lembrado ainda sai", r.s);
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "visao", fogMemoria: true, fogVer: 1 } });
  r = await jogador.get(`${M}/${mid}`);
  ok(!r.d.vista.tiles.v[5], "esquecer o explorado (versao nova) fecha o que nao se ve agora", r.d.vista.tiles.v);
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "visao", fogMemoria: false } });
  await mestre.put(`${M}/${mid}`, { regras: { quem: "dono", limite: "aviso", fog: "manual" } });
  r = await jogador.get(`${M}/${mid}`);
  ok(r.d.elementos.every(e => e.id === tC) && r.d.vista.tiles.v.every(v => !v), "nevoa manual sem area: o jogador nao ve nada alem do proprio token", { els: r.d.elementos.map(e => e.id), v: r.d.vista.tiles.v });
  await mestre.post(`${M}/${mid}/elementos`, { tipo: "FOG", dados: { forma: "retangulo", pts: [[0, 0], [700, 700]], revela: true } });
  r = await jogador.get(`${M}/${mid}`);
  idsJ = r.d.elementos.map(e => e.id);
  ok(idsJ.includes(tPerto) && r.d.vista.tiles.v[0] && !r.d.vista.tiles.v[4], "a area revelada abre a imagem e mostra quem esta nela", { idsJ, v: r.d.vista.tiles.v });
  for (const id of [tPerto, tAtras, tLonge, dPerto, dLonge]) await mestre.del(`${M}/${mid}/elementos/${id}`); // NOSONAR
  await mestre.put(`${M}/${mid}`, { imagem: "", largura: 2100, altura: 1400, regras: { quem: "dono", limite: "aviso", fog: "visao", fogMemoria: false, fogVer: 0 } });
  await mestre.del(`/api/c/${cid}/midia/${imgPId}`);
  await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 105, y: 525 } });
  r = await jogador.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 595, y: 525 } });
  const usado = r.d?.dados?.usado;
  ok(r.s === 200 && r.d.dados.x === 595 && usado > 7 && usado < 20, "a parede no meio: o movimento custa a rota que a contorna, nao a reta (7)", r.d?.dados);
  await mestre.post(`${M}/turno`, {});
  await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 105, y: 525 } });
  r = await jogador.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 595, y: 525 }, trajeto: [[350, 525]] });
  ok(r.s === 200 && r.d.dados.usado === usado, "um ponto de passagem em cima da parede nao deixa atravessa-la: paga a mesma rota", r.d?.dados);
  await mestre.post(`${M}/turno`, {});
  await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 105, y: 525 } });
  r = await jogador.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 595, y: 525 }, trajeto: [[350, 105], [595, 105]] });
  ok(r.s === 200 && r.d.dados.usado >= 7, "o trajeto que passa pelo lado de fora da parede vale", r.d?.dados);
  await mestre.post(`${M}/turno`, {});
  await mestre.post(`${M}/${mid}/elementos`, { tipo: "PAREDE", dados: { kind: "parede", pts: [[1400, 1000], [1700, 1000], [1700, 1300], [1400, 1300]] } });
  r = await mestre.post(`${M}/${mid}/elementos`, { tipo: "PAREDE", dados: { kind: "porta", aberta: false, pts: [[1400, 1300], [1400, 1000]] } });
  const wPorta = r.d.id;
  await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 1550, y: 1150 } });
  r = await jogador.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 1100, y: 1150 } });
  ok(r.s === 409 && r.d?.codigo === "parede", "sem rota (caixa fechada, porta fechada), o movimento e recusado com o codigo parede", r.d);
  ok((await mestre.get(`${M}/${mid}`)).d.elementos.find(e => e.id === tC).dados.x === 1550, "e o token continua onde estava");
  r = await mestre.put(`${M}/${mid}/elementos/${wPorta}`, { dados: { aberta: true } });
  ok(r.d.dados.aberta === true, "o mestre abre a porta", r.d?.dados);
  r = await jogador.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 1100, y: 1150 } });
  ok(r.s === 200, "porta aberta nao barra", r.s);
  await mestre.put(`${M}/${mid}/elementos/${wPorta}`, { dados: { kind: "janela" } });
  r = await mestre.get(`${M}/${mid}`);
  ok(r.d.elementos.find(e => e.id === wPorta).dados.aberta === false && r.d.elementos.find(e => e.id === wPorta).dados.kind === "janela", "janela nao tem 'aberta': so porta abre e fecha");
  await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 1550, y: 1150 } });
  r = await jogador.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 1100, y: 1150 } });
  ok(r.s === 409, "janela barra o movimento, mesmo sem limite de deslocamento no token", r.s);
  r = await mestre.put(`${M}/${mid}/elementos/${tC}`, { dados: { x: 1100, y: 1150 } });
  ok(r.s === 200, "o mestre nunca e barrado pelas paredes", r.s);
  await mestre.del(`${M}/${mid}/elementos/${wP}`);
  r = await mestre.post(`${M}/${mid}/desfazer`, {});
  ok(r.s === 200 && r.d.el?.tipo === "PAREDE" && r.d.el.dados.pts.length === 2, "desfazer a remocao recria a parede como parede", r.d);
  r = await mestre.get(`${M}/${mid}/historico?limite=200`);
  ok(r.d.some(h => h.tipo === "PAREDE" && h.operacao === "criar"), "o historico do mestre leva a criacao da parede", r.d.slice(0, 3));
  await mestre.post(`${M}/${mid}/ativo`, { ativo: false });
  r = await mestre.del(`${M}/${mid}`);
  ok(r.s === 204, "apagar o mapa leva paredes e nevoa junto", r.s);
}

console.log("\n=== notas e mural ===");
{
  let r = await jogador.get(`/api/c/${cid}/notas`);
  ok(r.s === 200, "le notas");
  const v = r.d?.versao ?? 0;
  r = await jogador.put(`/api/c/${cid}/notas`, { json: JSON.stringify({ t: "segredo do jogador" }), versao: v });
  ok(r.s === 200, "grava notas");
  r = await mestre.get(`/api/c/${cid}/notas`);
  ok(!/segredo do jogador/.test(JSON.stringify(r.d)), "notas sao privadas por pessoa", r.d);
  r = await mestre.post(`/api/c/${cid}/mural`, { texto: "Bem-vindos" });
  ok(r.s === 200, "mestre posta no mural", r.d);
  r = await jogador.get(`/api/c/${cid}/mural`);
  ok(r.s === 200 && /Bem-vindos/.test(JSON.stringify(r.d)), "jogador le o mural");
  const postMestre = r.d?.find((p) => p.texto === "Bem-vindos");
  ok(postMestre?.autor && typeof postMestre.em === "number" && postMestre.usuarioId, "o post do mural traz autor, data e quem postou", postMestre);
  r = await jogador.post(`/api/c/${cid}/mural`, { texto: "   " });
  ok(r.s === 400, "post vazio no mural e recusado", r.s);
  r = await jogador.post(`/api/c/${cid}/mural`, { texto: "A".repeat(1999) + "\u{1F409}" + "B".repeat(50) });
  const postLongo = r.d?.id;
  r = await jogador.get(`/api/c/${cid}/mural`);
  {
    const t = r.d?.find((p) => p.id === postLongo)?.texto || "";
    ok(t.length <= 2000 && !/[\uD800-\uDBFF]$/.test(t), "post longo e cortado sem partir um emoji", [t.length, t.slice(-2).codePointAt(0)?.toString(16)]);
  }
  r = await jogador.del(`/api/c/${cid}/mural/${postMestre?.id}`);
  ok(r.s === 403, "jogador nao apaga o post de outra pessoa", r.s);
  r = await jogador.del(`/api/c/${cid}/mural/${postLongo}`);
  ok(r.s === 204, "quem postou apaga o proprio post", r.s);
  r = await jogador.post(`/api/c/${cid}/mural`, { texto: "do jogador" });
  r = await mestre.del(`/api/c/${cid}/mural/${r.d?.id}`);
  ok(r.s === 204, "o mestre apaga o post de qualquer um", r.s);
  r = await mestre.del(`/api/c/${cid}/mural/999999`);
  ok(r.s === 404, "post que nao existe responde 404", r.s);
  r = await anonimo.get(`/api/c/${cid}/mural`);
  ok(r.s === 401, "anonimo nao le o mural", r.s);

  r = await jogador.get(`/api/c/${cid}/mesa/versao`);
  const vm = r.d?.versao;
  ok(r.s === 200 && Number.isInteger(vm), "jogador le so a versao da mesa", r.d);
  r = await mestre.get(`/api/c/${cid}/mesa`);
  await mestre.put(`/api/c/${cid}/mesa`, { json: r.d.json, versao: r.d.versao });
  r = await jogador.get(`/api/c/${cid}/mesa/versao`);
  ok(r.d?.versao === vm + 1, "a versao da mesa sobe quando o mestre grava", [vm, r.d?.versao]);

  const sse = async (p) => {
    const ac = new AbortController();
    const res = await fetch(B + `/api/c/${cid}/eventos`, { headers: { Cookie: Object.entries(p.cookies).map(([k, v]) => k + "=" + v).join("; ") }, signal: ac.signal, redirect: "manual" });
    const out = { s: res.status, tipo: res.headers.get("content-type") || "", cache: res.headers.get("cache-control") || "" };
    ac.abort();
    return out;
  };
  {
    const e = await sse(jogador);
    ok(e.s === 200 && /text\/event-stream/.test(e.tipo) && /no-store/.test(e.cache), "membro abre o aviso ao vivo da campanha", e);
    const a = await sse(anonimo);
    ok(a.s === 401, "anonimo nao abre o aviso ao vivo", a.s);
  }
}

console.log("\n=== midia, PDF e indice ===");
{
  let r = await mestre.req("POST", `/api/c/${cid}/midia/img`, undefined, { form: forma("arquivo", PNG, "ponto.png", "image/png", { nome: "ponto" }) });
  ok(r.s === 200 && r.d?.arquivo, "mestre sobe imagem", r.d);
  const img = r.d?.arquivo;
  r = await mestre.req("POST", `/api/c/${cid}/midia/img`, undefined, { form: forma("arquivo", PNG, "ponto2.png", "image/png", { nome: "ponto2" }) });
  ok(r.s === 200 && r.d?.reaproveitado === true, "mesmo conteudo e reaproveitado (hard link)", r.d);
  r = await jogador.req("POST", `/api/c/${cid}/midia/img`, undefined, { form: forma("arquivo", PNG, "x.png", "image/png") });
  ok(r.s === 403, "jogador nao sobe imagem", r.s);
  r = await jogador.get(`/midia/c${cid}/${img}`);
  ok(r.s === 200 && /image/.test(r.tipo), "jogador baixa imagem de membro", { s: r.s, t: r.tipo, img });
  r = await anonimo.get(`/midia/c${cid}/${img}`);
  ok(r.s !== 200, "anonimo nao baixa midia", r.s);

  const pdf = pdfMinimo("O dragao vermelho dorme na caverna");
  r = await mestre.req("POST", `/api/c/${cid}/midia/pdf`, undefined, { form: forma("arquivo", pdf, "livro.pdf", "application/pdf", { abrev: "LV", nome: "Livro", publico: "false" }) });
  ok(r.s === 200 && r.d?.paginas === 1, "mestre sobe PDF e o PDFBox conta 1 pagina", r.d);
  const pdfId = r.d?.id;
  r = await mestre.get(`/api/c/${cid}/indice`);
  ok(r.s === 200 && /dragao/i.test(r.bruto.toString()), "indice do mestre achou o texto do PDF", r.bruto.toString().slice(0, 200));
  r = await jogador.get(`/api/c/${cid}/indice`);
  ok(r.s === 200 && !/dragao/i.test(r.bruto.toString()), "indice do jogador nao traz o PDF privado");
  r = await jogador.get(`/midia/c${cid}/pdf/LV.pdf`);
  ok(r.s === 403 || r.s === 404, "jogador nao baixa PDF privado", r.s);
  r = await mestre.get(`/midia/c${cid}/pdf/LV.pdf`);
  ok(r.s === 200 && /pdf/.test(r.tipo), "mestre baixa o PDF", { s: r.s, t: r.tipo });
  r = await mestre.req("PUT", `/api/c/${cid}/midia/${pdfId}`, { publico: true });
  ok(r.s === 200, "mestre torna o PDF publico");
  r = await jogador.get(`/midia/c${cid}/pdf/LV.pdf`);
  ok(r.s === 200, "agora o jogador baixa o PDF");
  r = await jogador.get(`/api/c/${cid}/indice`);
  ok(/dragao/i.test(r.bruto.toString()), "e o indice do jogador passa a trazer o texto");
  r = await mestre.post(`/api/c/${cid}/midia/${pdfId}/reindexar`, {});
  ok(r.s === 200 && r.d?.paginas === 1, "reler o livro conta as paginas de novo", r.d);
  r = await jogador.post(`/api/c/${cid}/midia/${pdfId}/reindexar`, {});
  ok(r.s === 403, "jogador nao rele livro", r.s);
  await mestre.req("PUT", `/api/c/${cid}/midia/${pdfId}`, { nome: "  Livro das Feras  " });
  r = await mestre.get(`/api/c/${cid}/midia`);
  ok(r.d?.docs?.find((d) => d.id === pdfId)?.nome === "Livro das Feras", "renomear o livro tira os espacos", r.d?.docs);
  await mestre.req("PUT", `/api/c/${cid}/midia/${pdfId}`, { nome: "   " });
  r = await mestre.get(`/api/c/${cid}/midia`);
  ok(r.d?.docs?.find((d) => d.id === pdfId)?.nome === "Livro das Feras", "nome em branco nao apaga o nome do livro", r.d?.docs);
  await mestre.req("PUT", `/api/c/${cid}/midia/${pdfId}`, { nome: "Livro" });
  r = await mestre.req("PUT", `/api/c/${cid}/midia/999999`, { nome: "x" });
  ok(r.s === 400 || r.s === 404, "renomear midia que nao existe nao da 500", r.s);
  r = await mestre.post(`/api/c/${cid}/midia/999999/reindexar`, {});
  ok(r.s === 400 || r.s === 404, "reler livro que nao existe nao da 500", r.s);
  r = await mestre.get(`/api/c/${cid}/midia`);
  ok(r.s === 200 && r.d?.docs?.length === 1 && r.d?.imagens?.length === 2, "lista de midia (1 PDF, 2 imagens)", r.d);
  r = await mestre.post(`/api/c/${cid}/midia/reescanear`, {});
  ok(r.s === 200, "reescanear volume", r.d);
  if (process.env.MIDIA_LOCAL) {
    const nome = "legado-" + Date.now() + ".png";
    const conteudo = Buffer.concat([PNG, Buffer.from(randomUUID())]);
    const pasta = join(process.env.MIDIA_LOCAL, "c" + cid, "img");
    mkdirSync(pasta, { recursive: true });
    writeFileSync(join(pasta, nome), conteudo);
    r = await mestre.post(`/api/c/${cid}/midia/reescanear`, {});
    ok(r.s === 200 && r.d?.imagens >= 1, "P-02: procurar arquivos novos cataloga a imagem posta direto no volume", r.d);
    r = await mestre.post("/api/admin/armazenamento/liberar", {});
    ok(r.s === 200 && r.d?.liberado >= conteudo.length && !existsSync(join(pasta, nome)), "P-02: liberar o volume apaga o original que o cofre ja tem", r.d);
    r = await mestre.get(`/midia/c${cid}/img/${nome}`);
    ok(r.s === 200 && Buffer.compare(r.bruto, conteudo) === 0, "P-02: e a imagem continua saindo, agora do cofre", r.s);
  }
  r = await jogador.get(`/midia/c${cid}/audio/qualquer.mp3`);
  ok(r.s !== 200, "jogador nunca recebe audio", r.s);
}

console.log("\n=== pacote: exportar e importar ===");
{
  const pdf = pdfMinimo("O dragao vermelho dorme na caverna");
  const som = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(2048, 7)]);
  let r = await mestre.req("POST", `/api/c/${cid}/midia/audio`, undefined, { form: forma("arquivo", som, "chuva.mp3", "audio/mpeg", { categoria: "Clima", nome: "Chuva fina" }) });
  ok(r.s === 200, "mestre sobe uma faixa", r.d);
  const faixa = (await mestre.get(`/api/c/${cid}/midia`)).d?.faixas?.find(f => f.nome === "Chuva fina");
  const caminhoFaixa = `/midia/c${cid}/audio/clima/chuva-fina.mp3`;
  r = await jogador.get(caminhoFaixa);
  ok(r.s !== 200, "sem faixa tocando para a mesa, o jogador nao recebe o audio", r.s);
  r = await jogador.put(`/api/c/${cid}/trilha`, { id: faixa?.id, tocando: true, pos: 0, repete: true });
  ok(r.s === 403, "jogador nao escolhe a faixa da mesa", r.s);
  r = await mestre.put(`/api/c/${cid}/trilha`, { id: 99999999, tocando: true, pos: 0, repete: true });
  ok(r.s === 400, "faixa de fora da campanha e recusada", r.s);
  r = await mestre.put(`/api/c/${cid}/trilha`, { id: faixa?.id, tocando: true, pos: 3, repete: true });
  ok(r.s === 200, "mestre toca a faixa para a mesa", r.d);
  r = await jogador.get(`/api/c/${cid}/trilha`);
  ok(r.s === 200 && r.d?.nome === "Chuva fina" && r.d?.tocando === true && r.d?.pos >= 3 && r.d?.url === caminhoFaixa,
    "o jogador le qual faixa toca e em que ponto", r.d);
  r = await jogador.get(caminhoFaixa);
  ok(r.s === 200 && r.bruto.equals(som), "o jogador recebe o audio da faixa que toca para a mesa", r.s);
  r = await jogador.get(`/midia/c${cid}/audio/outra.mp3`);
  ok(r.s !== 200, "e so dela", r.s);
  r = await mestre.put(`/api/c/${cid}/trilha`, { id: null });
  ok(r.s === 200, "mestre para a faixa da mesa", r.d);
  r = await jogador.get(`/api/c/${cid}/trilha`);
  ok(r.s === 200 && r.d?.tocando === false && !r.d?.url, "parada, a mesa nao tem faixa", r.d);
  r = await jogador.get(caminhoFaixa);
  ok(r.s !== 200, "parada, o jogador volta a nao receber o audio", r.s);
  const fich = (await mestre.get(`/api/c/${cid}/fichas`)).d;
  const mapaPac = (await mestre.post(`/api/c/${cid}/mapas`, { nome: "Do pacote", largura: 1400, altura: 1000 })).d.id;
  await mestre.post(`/api/c/${cid}/mapas/${mapaPac}/elementos`, { dados: { nome: "Heroi no mapa", fichaId: fich[0].id, desl: 9 } });
  await mestre.post(`/api/c/${cid}/mapas/${mapaPac}/elementos`, { tipo: "PAREDE", dados: { kind: "porta", pts: [[100, 100], [400, 100]] } });
  await mestre.post(`/api/c/${cid}/mapas/${mapaPac}/elementos`, { tipo: "DESENHO", dados: { forma: "linha", pts: [[10, 10], [200, 200]] } });
  r = await mestre.get(`/api/c/${cid}/pacote`);
  ok(r.s === 200 && r.bruto.length > 100 && r.bruto.slice(0, 2).toString() === "PK", "exporta zip", { s: r.s, n: r.bruto.length });
  const zip = r.bruto;
  const estimado = Number(r.h.get("x-tamanho-estimado") || 0);
  ok(estimado > 0 && Math.abs(estimado - zip.length) < Math.max(zip.length, 70000), "a exportacao manda o tamanho estimado para a barra de progresso", { estimado, real: zip.length });
  const nomes = entradasZip(zip);
  ok(nomes.includes("pdf/LV.pdf") && nomes.includes("audio/clima/chuva-fina.mp3"), "o zip leva o PDF e a faixa", nomes);
  r = await mestre.get(`/api/c/${cid}/pacote?arquivos=false`);
  const soDados = r.s === 200 ? entradasZip(r.bruto) : [];
  ok(soDados.includes("campanha.json") && !soDados.some(n => /^(pdf|audio|img)\//.test(n)), "sem arquivos, o zip leva so os dados", soDados);
  r = await jogador.get(`/api/c/${cid}/pacote`);
  ok(r.s === 403, "jogador nao exporta", r.s);
  r = await mestre.post("/api/campanhas", { nome: "Destino", sistema: "generico" });
  const novo = r.d.id;
  r = await mestre.req("POST", `/api/c/${novo}/pacote`, undefined, { form: forma("arquivo", zip, "p.zip", "application/zip", { substituir: "true" }) });
  ok(r.s === 200, "importa o pacote em outra campanha", r.d);
  r = await mestre.get(`/api/c/${novo}/guia`);
  ok(r.s === 200 && JSON.parse(r.d.json).versao === 3, "guia chegou na campanha nova");
  r = await mestre.get(`/api/c/${novo}/midia`);
  const doc = r.d?.docs?.[0], fx = r.d?.faixas?.[0];
  ok(r.d?.docs?.length === 1 && doc.abrev === "LV" && doc.nome === "Livro" && doc.publico === true && doc.paginas === 1,
    "o PDF chega com nome, visibilidade e paginas", r.d?.docs);
  ok(r.d?.faixas?.length === 1 && fx.nome === "Chuva fina" && fx.cat === "Clima", "a faixa chega com nome e categoria", r.d?.faixas);
  r = await mestre.get(`/midia/c${novo}/pdf/LV.pdf`);
  ok(r.s === 200 && r.bruto.equals(pdf), "o PDF importado e o mesmo arquivo", r.s);
  r = await mestre.get(`/midia/c${novo}/audio/clima/chuva-fina.mp3`);
  ok(r.s === 200 && r.bruto.equals(som), "a faixa importada e o mesmo arquivo", r.s);
  r = await mestre.get(`/api/c/${novo}/indice`);
  ok(r.s === 200 && /dragao/i.test(r.bruto.toString()), "a busca da campanha nova acha o texto do PDF");
  r = await mestre.get(`/api/c/${novo}/fichas`);
  ok(r.s === 200 && r.d.some(f => /Heroi/.test(f.nome)), "fichas entram em nome de quem importou", r.d);
  const doMestre = (await mestre.get(`/api/c/${cid}/mapas`)).d;
  ok(doMestre.length >= 1 && /"mapas"/.test(await textoCampanhaJson(zip)), "o pacote leva os mapas da campanha", doMestre.length);
  r = await mestre.get(`/api/c/${novo}/mapas`);
  ok(r.s === 200 && r.d.length === doMestre.length && r.d.every(m => !m.ativo), "os mapas entram na campanha nova, todos desligados", r.d);
  const doNovo = r.d.find(m => m.nome === "Do pacote");
  const detNovo = doNovo ? (await mestre.get(`/api/c/${novo}/mapas/${doNovo.id}`)).d : {};
  const tipos = (detNovo.elementos || []).map(e => e.tipo).sort().join();
  ok(tipos === "DESENHO,PAREDE,TOKEN" && detNovo.elementos.find(e => e.tipo === "PAREDE").dados.kind === "porta" && doNovo.largura === 1400, "token, parede e desenho chegam, com o tamanho do mapa", { tipos, l: doNovo.largura });
  let tokensImportados = 0, ligacoes = 0;
  for (const m of r.d) {
    const det = (await mestre.get(`/api/c/${novo}/mapas/${m.id}`)).d; // NOSONAR
    for (const e of det.elementos || []) {
      if (e.tipo === "TOKEN") tokensImportados++;
      if (e.dono !== 0 || "fichaId" in (e.dados || {}) || "usado" in (e.dados || {})) ligacoes++;
    }
  }
  ok(tokensImportados >= 1 && ligacoes === 0, "os tokens vem sem dono, sem ficha e sem gasto de turno", { tokensImportados, ligacoes });
  r = await jogador.get(`/api/c/${novo}/mapas`);
  ok(r.s === 403 || (r.s === 200 && r.d.length === 0), "quem nao e da campanha nova nao ve os mapas", r.s);
  await mestre.req("POST", `/api/c/${novo}/pacote`, undefined, { form: forma("arquivo", zip, "p.zip", "application/zip", { substituir: "true" }) });
  r = await mestre.get(`/api/c/${novo}/mapas`);
  ok(r.d.length === doMestre.length, "importar o mesmo pacote de novo nao duplica os mapas", r.d.length);
  const mapaNovo = (await mestre.post(`/api/c/${novo}/mapas`, { nome: "Vai junto" })).d.id;
  await mestre.post(`/api/c/${novo}/mapas/${mapaNovo}/elementos`, { dados: { nome: "Token" } });
  r = await mestre.del(`/api/campanhas/${novo}`);
  ok(r.s === 204 || r.s === 200, "apaga a campanha importada, com mapa e token", r.s);
  r = await mestre.get(`/api/c/${novo}/mapas/${mapaNovo}`);
  ok(r.s === 403 || r.s === 404, "o mapa da campanha apagada nao abre mais", r.s);
}

console.log("\n=== modelos de campanha ===");
{
  let r = await mestre.post(`/api/admin/modelos/campanha/${cid}`, {});
  ok(r.s === 200 && r.d?.id && r.d?.nome, "admin salva como modelo uma campanha que mestra", r.d);
  const mid = r.d?.id;
  r = await jogador.post(`/api/admin/modelos/campanha/${cid}`, {});
  ok(r.s === 403, "quem nao e admin nao cria modelo", r.s);
  r = await mestre.req("POST", "/api/admin/modelos", undefined, { form: forma("arquivo", Buffer.from("nao sou zip"), "x.zip", "application/zip") });
  ok(r.s === 400, "arquivo que nao e pacote e recusado", r.d);
  r = await jogador.get("/api/modelos");
  ok(r.s === 200 && r.d.some(m => m.id === mid) && !JSON.stringify(r.d).includes("/data/"), "qualquer conta lista os modelos, sem caminho de disco", r.d);
  r = await anonimo.get("/api/modelos");
  ok(r.s === 401 || r.s === 403, "sem conta nao lista modelos", r.s);
  r = await mestre.put(`/api/admin/modelos/${mid}`, { nome: "Modelo do teste", descricao: "para experimentar" });
  ok(r.s === 200 && r.d?.nome === "Modelo do teste", "admin renomeia o modelo", r.d);
  r = await mestre.req("POST", `/api/admin/modelos/${mid}/capa`, undefined, { form: forma("arquivo", PNG, "capa.png", "image/png") });
  ok(r.s === 200 && r.d?.temCapa === true, "admin poe capa no modelo", r.d);
  r = await jogador.get(`/api/modelos/${mid}/capa`);
  ok(r.s === 200 && /image\/png/.test(r.tipo) && r.bruto.equals(PNG), "qualquer conta ve a capa do modelo", { s: r.s, t: r.tipo });
  r = await jogador.req("POST", `/api/admin/modelos/${mid}/capa`, undefined, { form: forma("arquivo", PNG, "capa.png", "image/png") });
  ok(r.s === 403, "quem nao e admin nao troca a capa", r.s);
  r = await mestre.req("POST", `/api/admin/modelos/${mid}/capa`, undefined, { form: forma("arquivo", Buffer.from("x"), "capa.exe", "application/octet-stream") });
  ok(r.s === 400, "capa que nao e imagem e recusada", r.d);
  r = await mestre.del(`/api/admin/modelos/${mid}/capa`);
  ok(r.s === 200 && r.d?.temCapa === false, "admin tira a capa", r.d);
  r = await mestre.get(`/api/modelos/${mid}/capa`);
  ok(r.s === 404, "sem capa, a rota responde 404", r.s);
  r = await mestre.get("/api/modelos/..%2f..%2fx/capa");
  ok(r.s === 404 || r.s === 400, "id de modelo invalido nao escapa da pasta", r.s);

  r = await mestre.post("/api/campanhas", { nome: "Do modelo", sistema: "" });
  const nova = r.d.id;
  r = await jogador.post(`/api/c/${nova}/modelo/${mid}`, {});
  ok(r.s === 403 || r.s === 404, "nao aplica modelo em campanha que nao mestra", r.s);
  r = await mestre.post(`/api/c/${nova}/modelo/${mid}`, {});
  ok(r.s === 200 && r.d?.guia === true && r.d?.pdfs === 1, "aplicar o modelo traz guia e livro", r.d);
  r = await mestre.get(`/api/c/${nova}/guia`);
  ok(r.s === 200 && JSON.parse(r.d.json).versao === 3, "a campanha nova abre com o guia do modelo");
  ok(JSON.parse(r.d.json).campanha?.titulo === "Do modelo", "o guia leva o nome dado a campanha, nao o do modelo", JSON.parse(r.d.json).campanha?.titulo);
  r = await mestre.get(`/api/c/${nova}/mesa`);
  ok(JSON.parse(r.d.json).titulo === "Do modelo", "a mesa tambem leva o nome da campanha");
  r = await mestre.get(`/api/c/${nova}/mapas`);
  ok(r.s === 200 && r.d.length === 0, "o modelo nao leva mapa (nem a arte dele)", r.d);
  r = await mestre.get(`/api/c/${nova}/midia`);
  ok(r.d?.docs?.[0]?.abrev === "LV" && r.d?.faixas?.length === 1, "a campanha nova tem o livro e a faixa do modelo", r.d);
  r = await mestre.post(`/api/c/${nova}/modelo/naoexiste12`, {});
  ok(r.s === 400, "modelo inexistente responde 400", r.s);
  await mestre.del(`/api/campanhas/${nova}`);

  r = await mestre.del(`/api/admin/modelos/${mid}`);
  ok(r.s === 204, "admin apaga o modelo", r.s);
  r = await mestre.get("/api/modelos");
  ok(r.s === 200 && !r.d.some(m => m.id === mid), "modelo apagado some da lista");
}

console.log("\n=== guias do site ===");
{
  const NPCS = "como-organizar-npcs-da-campanha";
  const DO_REPO = ["como-mestrar-misterio-sem-entregar-as-pistas", NPCS, "como-organizar-uma-campanha-de-rpg",
                   "como-preparar-uma-sessao-de-rpg", "ficha-de-rpg-online-para-qualquer-sistema"];
  let r = await anonimo.get("/pt/guias/" + NPCS);
  const g = r.bruto.toString();
  ok(r.s === 200 && /<h1>Como criar e organizar os NPCs da sua campanha<\/h1>/.test(g) && /<h2[^>]*>A ficha de NPC em duas camadas<\/h2>/.test(g) && !/noindex/.test(g),
     "o guia do repositorio abre montado do Markdown, indexavel", r.s);
  ok(!/\{\{/.test(g), "nada do modelo sobra na pagina do guia");
  ok(new RegExp('rel="canonical" href="https?://[^"/]+/pt/guias/' + NPCS + '"').test(g), "o guia leva canonical absoluto",
     (g.match(/rel="canonical" href="[^"]*"/) || [])[0]);
  let ld = null;
  try { ld = JSON.parse((g.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1]); } catch { /* ignorado */ }
  ok(ld?.["@graph"]?.some(x => x["@type"] === "Article" && x.headline === "Como criar e organizar os NPCs da sua campanha"),
     "o guia leva dado estruturado de artigo valido");
  ok(DO_REPO.some(n => n !== NPCS && g.includes('href="/pt/guias/' + n + '"')), "o guia mostra outros guias");
  r = await anonimo.get("/pt/guias/");
  const lista = r.bruto.toString();
  ok(r.s === 200 && DO_REPO.every(n => lista.includes('href="/pt/guias/' + n + '"')), "/guias/ lista os guias do repositorio", r.s);
  const ordem = DO_REPO.map(n => lista.indexOf('href="/pt/guias/' + n + '"'));
  ok(ordem.every((p, i) => !i || ordem[i - 1] < p), "/guias/ em ordem alfabetica do nome", ordem);
  const md = readFileSync(new URL("../../web/site/texts/pt/guides/" + NPCS + ".md", import.meta.url), "utf8");
  const atualizado = (md.match(/^atualizado:\s*"?(\d{4}-\d{2}-\d{2})/m) || [])[1];
  r = await anonimo.get("/sitemap.xml");
  ok(atualizado && new RegExp("/pt/guias/" + NPCS + String.raw`</loc>\s*<lastmod>` + atualizado + "</lastmod>").test(r.bruto.toString()),
     "o sitemap lista o guia com a data", r.bruto.toString().slice(0, 500));
  r = await mestre.get("/pt/guias/" + NPCS);
  ok(r.s === 200 && !/noindex/.test(r.bruto.toString()), "a administracao ve o mesmo guia que os outros", r.s);
  const fora = await Promise.all(["/api/publico/guias", "/api/publico/guias/" + NPCS].map(c => anonimo.get(c)));
  ok(fora.every(x => x.s === 404), "os guias nao saem mais pela api", fora.map(x => x.s));
  r = await mestre.get("/api/admin/guias");
  ok(r.s === 404, "a administracao nao tem mais envio de guias", r.s);
}

console.log("\n=== administracao e suporte ===");
{
  let r = await mestre.get("/api/admin/config");
  ok(r.s === 200, "admin le config");
  ok(!/sk-ant|"senha":"[^"]/.test(JSON.stringify(r.d)), "config nao devolve segredo");
  r = await mestre.post("/api/admin/usuarios", { login: "terceiro", nome: "Terceiro", senha: SENHA, admin: false });
  ok(r.s === 200 && r.d?.id, "admin cria usuario", r.d);
  const uid = r.d.id;
  r = await mestre.put(`/api/admin/usuarios/${uid}`, { ativo: false });
  ok(r.s === 200, "admin desativa usuario");
  const t = new Pessoa("terceiro");
  r = await t.entrar("terceiro", SENHA);
  ok(r.s === 401 || r.s === 403, "usuario desativado nao entra", r.s);
  r = await mestre.put(`/api/admin/usuarios/${uid}`, { ativo: true, senha: "Nova#Senha9" });
  ok(r.s === 200, "admin reativa e troca a senha");
  r = await t.entrar("terceiro", "Nova#Senha9");
  ok(r.s === 200, "entra com a senha nova");
  r = await t.get("/api/admin/usuarios");
  ok(r.s === 403, "terceiro nao e admin");
  await mestre.put(`/api/admin/usuarios/${uid}`, { admin: true });
  r = await t.get("/api/admin/usuarios");
  ok(r.s === 200, "promover vale na hora, sem novo login");
  await mestre.put(`/api/admin/usuarios/${uid}`, { admin: false });
  r = await t.get("/api/admin/usuarios");
  ok(r.s === 403, "rebaixar vale na hora");
  r = await t.post("/api/campanhas", { nome: "Mesa do terceiro", sistema: "" });
  const orfa = r.d?.id;
  ok(r.s === 200 && orfa, "terceiro cria uma campanha", r.d);
  r = await mestre.del(`/api/admin/usuarios/${uid}`);
  ok(r.s === 204 || r.s === 200, "admin remove usuario", r.s);
  r = await mestre.get("/api/admin/campanhas");
  ok((r.d || []).find(x => x.id === orfa)?.mestres?.length === 0, "a campanha de quem saiu fica sem mestre na lista", r.d);
  r = await mestre.del(`/api/admin/campanhas/${orfa}`);
  ok(r.s === 204, "admin apaga a campanha sem mestre", r.s);
  r = await mestre.get("/api/admin/campanhas");
  ok(!(r.d || []).some(x => x.id === orfa), "a campanha apagada sai da lista");
  r = await jogador.post("/api/suporte", { assunto: "oi", mensagem: "teste de suporte" });
  ok(r.s === 200, "suporte grava o chamado mesmo sem SMTP", r.d);
  r = await mestre.get("/api/admin/suporte");
  ok(r.s === 200 && JSON.stringify(r.d).includes("teste de suporte"), "admin ve o chamado", r.d);
  const chamado = (r.d || []).find(x => x.mensagem === "teste de suporte");
  ok(chamado?.resolvido === false, "chamado novo chega em aberto", chamado);
  r = await jogador.put(`/api/admin/suporte/${chamado?.id}`, { resolvido: true });
  ok(r.s === 403, "jogador nao marca chamado como resolvido", r.s);
  r = await mestre.put(`/api/admin/suporte/${chamado?.id}`, { resolvido: true });
  ok(r.s === 200, "admin marca o chamado como resolvido", r.d);
  r = await mestre.get("/api/admin/sistema");
  ok(r.s === 200 && (r.d?.sistema?.suporteAberto ?? -1) >= 0 && typeof r.d?.sistema?.conectados === "number" && typeof r.d?.deploy === "object",
    "visao geral traz suporte em aberto, conectados e o deploy", r.d?.sistema);
  ok(typeof r.d?.armazenamento?.modelos === "number" && r.d?.armazenamento?.limite === 0, "armazenamento soma os modelos e nasce sem limite do bucket", r.d?.armazenamento);
  r = await mestre.put("/api/admin/config", { cofreLimiteGb: "abc" });
  ok(r.s === 400, "limite do bucket que nao e numero e recusado", r);
  r = await mestre.put("/api/admin/config", { cofreLimiteGb: "2" });
  ok(r.s === 200, "limite do bucket em numero e aceito", r.s);
  r = await mestre.get("/api/admin/sistema");
  ok(r.d?.armazenamento?.limite === 2 * 1024 ** 3, "o limite do bucket vale em GB", r.d?.armazenamento?.limite);
  await mestre.put("/api/admin/config", { cofreLimiteGb: "" });
  r = await mestre.get("/api/admin/suporte");
  ok((r.d || []).find(x => x.id === chamado?.id)?.resolvido === true, "o chamado volta resolvido", r.d);
  r = await mestre.get("/api/admin/campanhas");
  const cAdm = (r.d || []).find(x => x.id === cid);
  ok(r.s === 200 && Array.isArray(cAdm?.mestres) && cAdm.mestres.length >= 1 && typeof cAdm.jogadores === "number",
    "admin ve quem mestra cada campanha", cAdm);
  r = await mestre.del(`/api/admin/campanhas/${cid}`);
  ok(r.s === 409, "admin nao apaga campanha que tem mestre", r);
  r = await jogador.del(`/api/admin/campanhas/${cid}`);
  ok(r.s === 403, "jogador nao apaga campanha pela administracao", r.s);
}

console.log("\n=== miniatura, textos publicos, 404, uso e recuperacao de senha ===");
{
  const camp = (await mestre.get("/api/sessao")).d.campanhas[0].id;
  let r = await mestre.req("POST", `/api/c/${camp}/midia/img`, undefined, { form: forma("arquivo", pngGrande(900, 40), "largo.png", "image/png", { nome: "largo" }) });
  ok(r.s === 200 && r.d?.arquivo, "mestre sobe imagem grande", r.d);
  const larg = r.d?.arquivo;
  r = await jogador.get(`/midia/c${camp}/${larg}`);
  ok(r.s === 200 && /image\/png/.test(r.tipo) && r.bruto.length > 0, "original continua servido sem ?mini", { s: r.s, t: r.tipo });
  const tamOrig = r.bruto.length;
  r = await jogador.get(`/midia/c${camp}/${larg}?mini=1`);
  ok(r.s === 200 && /image\//.test(r.tipo), "?mini=1 devolve uma imagem", { s: r.s, t: r.tipo });
  const larguraMini = r.bruto.length > 24 && /png/.test(r.tipo) ? r.bruto.readUInt32BE(16) : (r.bruto[0] === 0xff ? "jpeg" : "?");
  ok(larguraMini === "jpeg" || larguraMini <= 512, "a miniatura tem no maximo 512px de largura", { larguraMini, tamOrig, tamMini: r.bruto.length });
  r = await anonimo.get(`/midia/c${camp}/${larg}?mini=1`);
  ok(r.s !== 200, "anonimo nao baixa miniatura", r.s);
  r = await jogador.get(`/midia/c${camp}/img/../pdf/x.pdf?mini=1`);
  ok(r.s !== 200, "miniatura nao escapa da pasta img", r.s);

  r = await anonimo.get("/pt/privacidade");
  ok(r.s === 200 && /text\/html/.test(r.tipo), "/privacidade e uma pagina publica", r.s);
  ok(/class="top fora"/.test(r.bruto.toString()) && !/\{\{/.test(r.bruto.toString()), "/privacidade sai montada, com o topo do site", r.s);
  ok(/Lei Geral de Proteção de Dados/.test(r.bruto.toString()) && /<h1 id="tit">Privacidade<\/h1>/.test(r.bruto.toString()), "/privacidade traz o texto do arquivo do repositorio", r.s);
  ok(/<title>Política de privacidade do Grimório/.test(r.bruto.toString()) && /rel="canonical" href="[^"]*\/pt\/privacidade"/.test(r.bruto.toString()), "/privacidade tem titulo e canonical proprios", r.s);
  r = await anonimo.get("/pt/termos");
  ok(r.s === 200 && /text\/html/.test(r.tipo), "/termos e uma pagina publica", r.s);
  ok(/<title>Termos de uso do Grimório/.test(r.bruto.toString()) && /<h1 id="tit">Termos de uso<\/h1>/.test(r.bruto.toString()) && /rel="canonical" href="[^"]*\/pt\/termos"/.test(r.bruto.toString()), "/termos tem titulo, h1 e canonical proprios", r.s);
  ok(/painel para mesas de RPG/.test(r.bruto.toString()), "/termos traz o texto do arquivo do repositorio", r.s);
  r = await anonimo.get("/api/publico/texto/privacidade");
  ok(r.s !== 200, "o texto nao sai mais pela api", r.s);
  r = await mestre.put("/api/admin/textos/termos", { texto: "Termos da mesa de teste." });
  ok(r.s !== 200, "nem a administracao muda os termos pela api", r.s);

  await jogador.req("GET", "/nao-existe-esta-pagina", undefined, {});
  const html404 = await fetch(B + "/nao-existe-esta-pagina", { headers: { Accept: "text/html", Cookie: Object.entries(jogador.cookies).map(([k, v]) => k + "=" + v).join("; ") }, redirect: "manual" });
  const corpo404 = await html404.text();
  ok(html404.status === 404 && /Esta página não existe/.test(corpo404), "endereco que nao existe mostra a pagina 404 para quem navega", html404.status);
  ok(/frame-ancestors 'none'/.test(html404.headers.get("content-security-policy") || "") && html404.headers.get("x-frame-options") === "DENY" && !html404.headers.get("server"),
     "a pagina 404 sai com a CSP e os cabecalhos de seguranca", html404.headers.get("content-security-policy"));
  r = await jogador.get("/api/nao-existe");
  ok(r.s === 404 && r.d?.erro, "na API o 404 continua em JSON", r.s);

  r = await jogador.post("/api/metrica", { evento: "tela:mesa", novo: true });
  ok(r.s === 204, "contagem de uso aceita evento", r.s);
  r = await jogador.post("/api/metrica", { evento: "pessoas" });
  ok(r.s === 400, "contagem recusa o evento das pessoas por dia", r.s);
  r = await mestre.post("/api/metrica", { evento: "tela:mapa", novo: true });
  ok(r.s === 204, "a contagem responde para a administracao", r.s);
  r = await jogador.post("/api/metrica", { evento: "Nome de Alguém <b>" });
  ok(r.s === 400, "contagem recusa texto livre", r.s);
  r = await anonimo.post("/api/metrica", { evento: "tela:mesa" });
  ok(r.s === 401 || r.s === 403, "contagem exige conta", r.s);
  const visita = await fetch(B + "/api/publico/visita", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pagina: "apoie", novo: true }) });
  ok(visita.status === 204, "pagina publica conta a visita sem conta e sem token", visita.status);
  const visitaRuim = await fetch(B + "/api/publico/visita", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pagina: "qualquer-coisa" }) });
  ok(visitaRuim.status === 400, "visita so aceita as paginas do site", visitaRuim.status);
  r = await mestre.get("/api/admin/metricas?dias=7");
  ok(r.s === 200 && r.d?.porEvento?.["tela:mesa"] >= 1, "admin ve a contagem somada", r.d);
  ok(r.d?.porEvento?.["site:apoie"] === 1 && !r.d?.porEvento?.["site:qualquer-coisa"], "a visita do site entra na contagem", r.d?.porEvento);
  ok(!r.d?.porEvento?.["tela:mapa"] && !r.d?.porEvento?.pessoas, "a administracao fica fora da contagem", r.d?.porEvento);
  ok(Object.values(r.d?.porDia ?? {}).reduce((a, n) => a + n, 0) === 2, "por dia conta pessoas, nao aberturas", r.d?.porDia);
  r = await jogador.get("/api/admin/metricas");
  ok(r.s === 403, "jogador nao ve a contagem", r.s);

  r = await jogador.put("/api/perfil", { email: "errado", senhaAtual: SENHA });
  ok(r.s === 400, "e-mail mal escrito e recusado", r.s);
  r = await jogador.put("/api/perfil", { email: "jogador@exemplo.com" });
  ok(r.s === 403 && r.d?.codigo === "senha-atual", "S-05: trocar o e-mail sem a senha atual e recusado", { s: r.s, d: r.d });
  r = await jogador.put("/api/perfil", { email: "jogador@exemplo.com", senhaAtual: "errada#1" });
  ok(r.s === 403, "S-05: nem com a senha errada", r.s);
  r = await jogador.put("/api/perfil", { email: "jogador@exemplo.com", senhaAtual: SENHA });
  ok(r.s === 200 && r.d?.email === "jogador@exemplo.com", "pessoa grava o e-mail de recuperacao", r.d);
  r = await jogador.put("/api/perfil", { email: "Jogador@Exemplo.com" });
  ok(r.s === 200, "S-05: o mesmo e-mail com outra caixa nao pede a senha", r.s);
  r = await mestre.put("/api/perfil", { email: "JOGADOR@exemplo.com", senhaAtual: SENHA });
  ok(r.s === 400, "o mesmo e-mail nao vale em duas contas", r.s);
  await jogador.put("/api/perfil", { tourVisto: "guia-j-fichas" });
  await jogador.put("/api/perfil", { tourVisto: "qualquer-coisa" });
  r = await jogador.get("/api/sessao");
  ok((r.d?.toursVistos || []).includes("guia-j-fichas") && !(r.d?.toursVistos || []).includes("qualquer-coisa"), "guia visto fica na conta, e nome desconhecido nao entra", r.d?.toursVistos);
  await jogador.put("/api/perfil", { tourVisto: "novidades-001-17122026" });
  await jogador.put("/api/perfil", { tourVisto: "novidades-002-18122026" });
  r = await jogador.get("/api/sessao");
  {
    const n = (r.d?.toursVistos || []).filter((t) => t.startsWith("novidades-"));
    ok(n.length === 1 && n[0] === "novidades-002-18122026" && r.d.toursVistos.includes("guia-j-fichas"), "a conta guarda so a ultima novidade vista", r.d?.toursVistos);
  }
  await anonimo.ping();
  r = await anonimo.post("/api/publico/senha/esqueci", { conta: "jogador" });
  ok(r.s === 200 && r.d?.porEmail === false, "esqueci a senha responde igual e diz que nao ha e-mail configurado", r.d);
  r = await anonimo.post("/api/publico/senha/esqueci", { conta: "ninguem-existe" });
  ok(r.s === 200, "conta inexistente recebe a mesma resposta", r.s);
  r = await anonimo.post("/api/publico/senha/redefinir", { token: "abc", senha: "Nova#Senha9" });
  ok(r.s === 400 && /venceu|usado/.test(r.d?.erro || ""), "token invalido nao troca senha", r.d);
}

console.log("\n=== mesa: membros, papeis, convites e a lista de campanhas ===");
{
  const conta = async (login) => {
    const x = await mestre.post("/api/admin/usuarios", { login, nome: login, senha: SENHA, admin: false });
    const p = new Pessoa(login);
    await p.entrar(login, SENHA);
    return { id: x.d?.id, p };
  };
  let r = await mestre.post("/api/campanhas", { nome: "Mesa das contas", sistema: "generico" });
  const cm = r.d.id;
  const ana = await conta("ana-mesa"), beto = await conta("beto-mesa");

  const idMestre = (await mestre.get("/api/sessao")).d.id;
  r = await mestre.get(`/api/campanhas/${cm}/link`);
  const link = r.d?.token;
  ok(r.s === 200 && link && (await mestre.get(`/api/campanhas/${cm}/link`)).d?.token === link, "o link da campanha e um so", r.d);
  r = await ana.p.get(`/api/convites/${link}`);
  ok(r.s === 200 && r.d?.campanhaId === cm, "o link diz qual campanha abrir", r.d);
  r = await ana.p.post(`/api/convites/${link}`, {});
  ok(r.s >= 400 && !(await ana.p.get("/api/campanhas")).d.some((c) => c.id === cm), "o link nao poe ninguem direto na mesa", r.s);
  r = await ana.p.get(`/api/descobrir/${cm}`);
  ok(r.s === 404, "sem o link, a campanha fechada nao aparece", r.s);
  r = await ana.p.get(`/api/descobrir/${cm}?k=${link}`);
  ok(r.s === 200 && r.d?.id === cm && r.d?.convidado === false && r.d?.aberta === false, "com o link, a campanha aparece para pedir entrada, marcada como fechada", r.d);
  r = await ana.p.post(`/api/descobrir/${cm}/pedido`, { mensagem: "oi", k: link });
  ok(r.s === 200 && r.d?.situacao === "pedido", "pede entrada pelo link", r.d);
  r = await mestre.get(`/api/campanhas/${cm}/pedidos`);
  const pedAna = r.d?.find((p) => p.usuario?.id === ana.id);
  ok(r.s === 200 && pedAna, "o pedido chega ao mestre", r.d);
  r = await mestre.post(`/api/campanhas/${cm}/pedidos/${pedAna?.id}/aceitar`, {});
  ok(r.s === 200 && (await ana.p.get("/api/campanhas")).d.some((c) => c.id === cm && c.papel === "JOGADOR"), "aceito, entra como jogador", r.d);

  r = await mestre.post(`/api/campanhas/${cm}/convidar`, { login: "beto-mesa" });
  ok(r.s === 200 && r.d?.para?.id === beto.id, "mestre convida quem nao e amigo pelo login", r.d);
  r = await beto.p.get(`/api/conversas/${idMestre}`);
  ok(r.s === 200 && r.d?.mensagens?.some((m) => m.convite?.id === cm && m.convite?.membro === false) && r.d?.podeEscrever === true, "o convite chega na conversa, e quem administra pode ser respondido", r.d);
  r = await beto.p.get("/api/amigos");
  ok(r.s === 200 && r.d?.outras?.some((p) => p.id === idMestre && p.podeEscrever === true), "a conversa entra em Outras conversas", r.d?.outras);
  r = await beto.p.post(`/api/conversas/${idMestre}`, { texto: "oi" });
  ok(r.s === 200, "e a pessoa responde a administracao", r.s);
  r = await beto.p.get(`/api/descobrir/${cm}`);
  ok(r.s === 200 && r.d?.convidado === true, "o convidado ve a campanha fechada, com Entrar", r.d);
  r = await beto.p.post(`/api/descobrir/${cm}/entrar`, {});
  ok(r.s === 200 && r.d?.id === cm, "Entrar poe o convidado na mesa", r.d);
  r = await beto.p.post(`/api/conversas/${idMestre}`, { texto: "cheguei" });
  ok(r.s === 200, "dividindo a mesa, os dois podem escrever", r.s);
  r = await mestre.post(`/api/campanhas/${cm}/convidar`, { login: "beto-mesa" });
  ok(r.s === 400 && /já está/.test(r.d?.erro || ""), "convidar quem ja esta na mesa responde claro", r.d);
  const caio = await conta("caio-mesa");
  r = await caio.p.post(`/api/descobrir/${cm}/entrar`, {});
  ok(r.s === 404, "quem nao foi convidado nao entra", r.s);
  r = await caio.p.get(`/api/conversas/${idMestre}`);
  ok(r.s === 400, "e nao abre conversa com quem nao conhece", r.s);
  r = await ana.p.post(`/api/campanhas/${cm}/convidar`, { login: "caio-mesa" });
  ok(r.s === 403, "jogador nao convida", r.s);
  r = await mestre.post(`/api/campanhas/${cm}/link`, {});
  ok(r.s === 200 && r.d?.token && r.d.token !== link, "gerar outro link troca a chave", r.d);
  r = await caio.p.get(`/api/convites/${link}`);
  ok(r.s === 400, "e o link anterior para de abrir", r.s);
  r = await caio.p.get(`/api/descobrir/${cm}?k=${link}`);
  ok(r.s === 404, "nem mostra a campanha", r.s);

  r = await ana.p.get(`/api/campanhas/${cm}/membros`);
  ok(r.s === 200 && r.d?.length === 3 && r.d[0].dono === true && r.d.filter((m) => m.papel === "JOGADOR").length === 2, "jogador ve quem esta na mesa, com o mestre primeiro", r.d);
  r = await ana.p.get(`/api/campanhas/${cm}/link`);
  ok(r.s === 403, "jogador nao ve o link", r.s);
  r = await ana.p.put(`/api/campanhas/${cm}/membros/${beto.id}`, { papel: "MESTRE" });
  ok(r.s === 403, "jogador nao troca papel", r.s);
  r = await mestre.put(`/api/campanhas/${cm}/membros/${ana.id}`, { papel: "MESTRE" });
  ok(r.s === 200, "mestre promove alguem a mestre", r.d);
  r = await ana.p.get(`/api/c/${cm}/guia`);
  ok(r.s === 200, "a promovida le o guia na hora", r.s);
  r = await ana.p.put(`/api/campanhas/${cm}/membros/${(await mestre.get("/api/sessao")).d.id}`, { papel: "JOGADOR" });
  ok(r.s === 400 && /dono/.test(r.d?.erro || ""), "ninguem rebaixa o dono", r.d);
  r = await ana.p.del(`/api/campanhas/${cm}/membros/${(await mestre.get("/api/sessao")).d.id}`);
  ok(r.s === 400, "nem tira o dono da mesa", r.s);
  r = await mestre.put(`/api/campanhas/${cm}/membros/${caio.id}`, { papel: "MESTRE" });
  ok(r.s === 400 && /não está/.test(r.d?.erro || ""), "trocar o papel de quem nao esta na mesa responde claro", r.d);
  await mestre.put(`/api/campanhas/${cm}/membros/${ana.id}`, { papel: "JOGADOR" });
  r = await ana.p.get(`/api/c/${cm}/guia`);
  ok(r.s === 403, "rebaixada, perde o guia na hora", r.s);
  r = await mestre.del(`/api/campanhas/${cm}/membros/${beto.id}`);
  ok(r.s === 204, "mestre tira alguem da mesa", r.s);
  r = await beto.p.get(`/api/c/${cm}/mesa`);
  ok(r.s === 403, "quem saiu perde a mesa na hora", r.s);
  r = await ana.p.post(`/api/campanhas/${cm}/sair`, {});
  ok(r.s === 200, "jogador sai da campanha", r.s);
  r = await ana.p.get("/api/campanhas");
  ok(r.s === 200 && !r.d.some((c) => c.id === cm), "e ela some da lista dele", r.d);
  r = await mestre.post(`/api/campanhas/${cm}/sair`, {});
  ok(r.s === 400 && /dono/.test(r.d?.erro || ""), "o dono nao sai da propria campanha", r.d);


  r = await mestre.put(`/api/campanhas/${cm}`, { nome: "  Mesa renomeada  ", descricao: " desc ", tema: "floresta", arquivada: true, rolagensAbertas: false });
  ok(r.s === 200, "mestre edita a campanha", r.d);
  r = await mestre.put(`/api/campanhas/${cm}`, { capa: "../segredo.png" });
  ok(r.s === 400, "capa fora das imagens da campanha e recusada", r.s);
  r = await mestre.put(`/api/campanhas/${cm}`, { nome: "   " });
  ok(r.s === 200, "nome em branco nao apaga o nome", r.s);
  r = await mestre.get("/api/campanhas");
  {
    const c = r.d.find((x) => x.id === cm);
    ok(c?.nome === "Mesa renomeada" && c.descricao === "desc" && c.tema === "floresta" && c.arquivada === true && c.rolagensAbertas === false && c.papel === "MESTRE" && c.dono === true,
       "a lista traz a campanha como ficou", c);
  }
  r = await ana.p.put(`/api/campanhas/${cm}`, { nome: "Tomada" });
  ok(r.s === 403, "quem nao e mestre nao edita", r.s);

  const titulo = "A".repeat(118) + "\u{1F409}fim";
  const gv = (await mestre.get(`/api/c/${cm}/guia`)).d.versao;
  const guiaCm = { versao: 3, campanha: { titulo: "x", secoes: [], vocab: { sessao: "Capítulo" } }, elenco: { personagens: [], npcs: [], locais: [], pistas: [] },
    sessoes: [{ id: "s1", numero: 1, titulo: "Primeira", status: "encerrada", cenas: [] }, { id: "s2", numero: 2, titulo, status: "encerrada", cenas: [] }, { id: "s3", numero: 3, titulo: "Futura", cenas: [] }] };
  await mestre.put(`/api/c/${cm}/guia`, { json: JSON.stringify(guiaCm), versao: gv });
  r = await mestre.get("/api/campanhas");
  {
    const s = JSON.parse(r.d.find((x) => x.id === cm)?.sessao || "{}");
    ok(s.tipo === "ultima" && s.n === 2 && s.rotulo === "Capítulo", "o cartao do mestre mostra a ultima sessao encerrada", s);
    ok(s.titulo?.length <= 120 && !/[\uD800-\uDBFF]$|[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(s.titulo.replace(/…$/, "")), "o titulo cortado nao parte um emoji ao meio", Array.from((s.titulo || "").slice(-4), (c) => c.codePointAt(0).toString(16)));
  }

  r = await mestre.post("/api/campanhas", { nome: "Mesa quieta", sistema: "generico" });
  const quieta = r.d.id;
  await mestre.post(`/api/c/${quieta}/rolagens`, { formula: "1d6", publica: true, rotulo: "antiga 1" });
  await mestre.post(`/api/c/${quieta}/rolagens`, { formula: "1d6", publica: true, rotulo: "antiga 2" });
  const t0 = Date.now();
  for (let feitas = 0; feitas < 2001; feitas += 25)
    await Promise.all(Array.from({ length: Math.min(25, 2001 - feitas) }, () => mestre.post(`/api/c/${cm}/rolagens`, { formula: "1d4", publica: true }))); // NOSONAR
  await mestre.post(`/api/c/${quieta}/rolagens`, { formula: "1d6", publica: true, rotulo: "nova" });
  r = await mestre.get(`/api/c/${quieta}/rolagens`);
  ok(r.s === 200 && r.d?.length === 3, "rolar muito em outra campanha nao apaga o historico desta (" + (Date.now() - t0) + " ms)", r.d?.map((x) => x.rotulo));
  r = await mestre.get(`/api/c/${cm}/rolagens`);
  ok(r.s === 200 && r.d?.length === 60, "a campanha que rolou muito continua mostrando as ultimas", r.d?.length);
  await mestre.del(`/api/campanhas/${quieta}`);
}

console.log("\n=== IA (com um servidor falso no lugar da Anthropic) ===");
if (!process.env.IA_FALSA) console.log("  (pulada: rode com IA_FALSA=porta e a api com IA_ENDPOINT=http://127.0.0.1:porta/v1/messages)");
else {
  const { createServer } = await import("node:http");
  const CHAVE_IA = "sk-teste-falsa";
  const pedidos = [];
  const responde = (res, s, corpo) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(corpo)); };
  const falsa = createServer((req, res) => {
    let bruto = "";
    req.on("data", (c) => { bruto += c; });
    req.on("end", () => {
      const corpo = JSON.parse(bruto || "{}");
      pedidos.push({ cab: req.headers, corpo });
      if (req.headers["x-api-key"] !== CHAVE_IA) return responde(res, 401, { error: { message: "chave invalida" } });
      const m = corpo.messages?.[0]?.content;
      const texto = typeof m === "string" ? m : (m || []).map((b) => b.text || "").join(" ");
      if (/erro500/.test(texto)) return responde(res, 500, { error: { message: "sobrecarga" } });
      if (/recuse/.test(texto)) return responde(res, 200, { stop_reason: "refusal", content: [] });
      if (/grande/.test(texto)) return responde(res, 200, { stop_reason: "max_tokens", content: [] });
      if (/ficha de personagem/.test(corpo.system || "")) {
        if (/lixo/.test(texto)) return responde(res, 200, { stop_reason: "end_turn", content: [{ type: "text", text: "nao sei montar" }] });
        return responde(res, 200, { stop_reason: "end_turn", content: [{ type: "text", text: "```json\n{\"nome\":\"Thorin\",\"campos\":[{\"sec\":\"Atributos\",\"rot\":\"FOR\",\"tipo\":\"num\",\"val\":\"16\"}]}\n```" }] });
      }
      return responde(res, 200, { stop_reason: "end_turn", content: [{ type: "text", text: "  A regra esta no livro (Livro p.1).  " }] });
    });
  });
  await new Promise((ok2) => falsa.listen(Number(process.env.IA_FALSA), "0.0.0.0", ok2));
  try {
    const pergunta = (p, corpo) => p.post(`/api/c/${cid}/ia`, corpo);
    let r = await pergunta(jogador, { pergunta: "oi" });
    ok(r.s === 503 && /disponível/.test(r.d?.erro || ""), "sem a chave, a IA responde que nao esta disponivel", r);
    r = await jogador.post(`/api/c/${cid}/fichas/importar`, { texto: "FOR 16" });
    ok(r.s === 503, "sem a chave, importar ficha tambem responde que nao esta disponivel", r.s);
    r = await jogador.put("/api/admin/config", { iaApiKey: "x" });
    ok(r.s === 403, "jogador nao grava a chave da IA", r.s);
    await mestre.put("/api/admin/config", { iaApiKey: "  " + CHAVE_IA + "  ", iaModelo: "" });
    r = await mestre.get("/api/admin/config");
    ok(r.d?.iaConfigurada === true && !JSON.stringify(r.d).includes(CHAVE_IA), "a chave gravada liga a IA e nunca volta ao navegador", r.d);
    ok(r.d?.iaModelo === "claude-sonnet-5-5", "modelo em branco volta ao padrao", r.d?.iaModelo);
    await mestre.put("/api/admin/config", { iaLigada: "0" });
    r = await pergunta(jogador, { pergunta: "Teste" });
    ok(r.s === 503, "IA desligada responde que nao esta disponivel, com a chave guardada", r.s);
    r = await mestre.get("/api/admin/config");
    ok(r.d?.iaLigada === false && r.d?.iaConfigurada === true, "desligar a IA nao apaga a chave", r.d);
    await mestre.put("/api/admin/config", { iaLigada: "1" });

    let usadas = 0;
    r = await pergunta(jogador, { pergunta: "Como funciona o ataque?", sistema: " Sistema X ", campanha: " Mesa ", trechos: [{ livro: "Livro", pagina: 1, secao: "Combate", texto: "Ataque rola 1d20." }, { livro: "Vazio", pagina: 2, texto: "  " }] });
    usadas++;
    let ultimo = pedidos.at(-1);
    ok(r.s === 200 && r.d?.texto === "A regra esta no livro (Livro p.1).", "a resposta da IA chega ao jogador sem espacos sobrando", r.d);
    ok(ultimo.cab["x-api-key"] === CHAVE_IA && ultimo.cab["anthropic-version"] && ultimo.corpo.model === "claude-sonnet-5-5", "o pedido leva a chave sem espacos, a versao e o modelo", { m: ultimo.corpo.model, v: ultimo.cab["anthropic-version"] });
    ok(/JOGADOR/.test(ultimo.corpo.system) && /Sistema X, na campanha Mesa\./.test(ultimo.corpo.system), "a instrucao avisa que quem pergunta e jogador, com o sistema e a campanha", ultimo.corpo.system.slice(0, 160));
    ok(/### Livro p\.1 - Combate/.test(ultimo.corpo.system) && !/Vazio/.test(ultimo.corpo.system), "os trechos dos livros vao junto, sem o trecho vazio", ultimo.corpo.system.slice(-120));
    ok(ultimo.corpo.output_config?.effort === "low" && ultimo.corpo.fallbacks === "default" && /fallback/.test(ultimo.cab["anthropic-beta"] || ""), "a pergunta pede esforco baixo e o modelo reserva", { o: ultimo.corpo.output_config, b: ultimo.cab["anthropic-beta"] });
    r = await pergunta(mestre, { pergunta: "E o segredo do vilao?" });
    ultimo = pedidos.at(-1);
    ok(r.s === 200 && !/JOGADOR/.test(ultimo.corpo.system), "pergunta do mestre nao leva a trava de jogador", ultimo.corpo.system.slice(-120));
    r = await pergunta(jogador, { pergunta: "   " });
    usadas++;
    ok(r.s === 400, "pergunta vazia e recusada", r);
    r = await pergunta(jogador, { pergunta: "x".repeat(4001) });
    usadas++;
    ok(r.s === 400 && /comprida/.test(r.d?.erro || ""), "pergunta comprida demais e recusada", r.d);
    r = await pergunta(jogador, { pergunta: "recuse isto" });
    usadas++;
    ok(r.s === 502 && /não quis responder/.test(r.d?.erro || ""), "recusa da IA vira um aviso claro", r.d);
    r = await pergunta(jogador, { pergunta: "erro500" });
    usadas++;
    ok(r.s === 502 && /500: sobrecarga/.test(r.d?.erro || ""), "erro da Anthropic chega com o codigo e a mensagem", r.d);
    r = await pergunta(jogador, { pergunta: "resposta grande" });
    usadas++;
    ok(r.s === 502 && /grande demais/.test(r.d?.erro || ""), "resposta cortada por tamanho vira aviso", r.d);
    r = await pergunta(anonimo, { pergunta: "oi" });
    ok(r.s === 401, "anonimo nao pergunta a IA", r.s);

    r = await jogador.post(`/api/c/${cid}/fichas/importar`, { texto: "FOR 16" });
    ultimo = pedidos.at(-1);
    ok(r.s === 200 && r.d?.nome === "Thorin" && r.d?.campos?.[0]?.rot === "FOR", "importar ficha devolve os campos que a IA montou", r.d);
    ok(ultimo.corpo.output_config?.effort === "medium" && ultimo.corpo.max_tokens === 16000, "a ficha pede esforco medio e mais espaco", { o: ultimo.corpo.output_config, t: ultimo.corpo.max_tokens });
    r = await jogador.post(`/api/c/${cid}/fichas/importar`, { texto: "lixo" });
    ok(r.s === 502 && /não devolveu/.test(r.d?.erro || ""), "resposta sem ficha vira aviso", r.d);
    r = await jogador.post(`/api/c/${cid}/fichas/importar`, { texto: "  " });
    ok(r.s === 400 && /nada para ler/.test(r.d?.erro || ""), "ficha sem texto nem imagem e recusada", r.d);
    r = await jogador.post(`/api/c/${cid}/fichas/importar`, { texto: "", imagens: ["nao e base64!"] });
    ok(r.s === 400, "imagem de pagina que nao e base64 e recusada", r.d);
    r = await jogador.post(`/api/c/${cid}/fichas/importar`, { texto: "FOR 16", imagens: ["QUJD", "QUJD", "QUJD", "QUJD", "QUJD", "QUJD"] });
    ultimo = pedidos.at(-1);
    ok(r.s === 200 && ultimo.corpo.messages[0].content.filter((b) => b.type === "image").length === 4, "no maximo quatro paginas vao para a IA", ultimo.corpo.messages[0].content.length);

    let freado = null;
    for (let i = usadas; i < 61 && !freado; i++) {
      r = await pergunta(jogador, { pergunta: "pergunta " + i }); // NOSONAR
      if (r.s === 429) freado = { i, depois: r.h.get("retry-after") };
    }
    ok(freado?.i === 60 && Number(freado.depois) > 0, "a 61a pergunta da hora e freada, com Retry-After", freado);
    r = await pergunta(mestre, { pergunta: "outra conta" });
    ok(r.s === 200, "o freio de uma conta nao segura a outra", r.s);
  } finally {
    await mestre.put("/api/admin/config", { iaApiKey: "" });
    await new Promise((ok2) => falsa.close(ok2));
  }
}

console.log("\n=== seguranca (regressao) ===");
{
  const HTML = Buffer.from("<html><script>alert(1)</script></html>");
  const SVG = Buffer.from('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  let r = await mestre.post(`/api/c/${cid}/midia/img`, null, { form: forma("arquivo", HTML, "pagina.html", "text/html") });
  ok(r.s === 400, "S-01: imagem com extensao de pagina (.html) e recusada", r.s);
  r = await mestre.post(`/api/c/${cid}/midia/img`, null, { form: forma("arquivo", Buffer.from("alert(1)"), "x.js", "image/png") });
  ok(r.s === 400, "S-01: imagem com extensao de script (.js) e recusada", r.s);
  r = await mestre.post(`/api/c/${cid}/midia/img`, null, { form: forma("arquivo", HTML, "falsa.png", "image/png") });
  ok(r.s === 400, "S-01: .png que nao e PNG e recusado", r.s);
  r = await mestre.post(`/api/c/${cid}/midia/audio`, null, { form: forma("arquivo", HTML, "faixa.html", "text/html") });
  ok(r.s === 400, "S-01: audio com extensao de pagina e recusado", r.s);
  r = await mestre.post(`/api/c/${cid}/midia/audio`, null, { form: forma("arquivo", HTML, "faixa.mp3", "audio/mpeg") });
  ok(r.s === 400, "S-01: .mp3 que nao e audio e recusado", r.s);
  r = await mestre.post(`/api/c/${cid}/midia/pdf`, null, { form: forma("arquivo", HTML, "livro.pdf", "application/pdf", { abrev: "FK" }) });
  ok(r.s === 400, "S-01: .pdf que nao e PDF e recusado", r.s);
  r = await mestre.post(`/api/c/${cid}/midia/img`, null, { form: forma("arquivo", SVG, "desenho.svg", "image/svg+xml", { nome: "desenho" }) });
  ok(r.s === 200 && r.d?.arquivo === "img/desenho.svg", "SVG continua aceito como imagem", r.d);
  r = await jogador.get(`/midia/c${cid}/img/desenho.svg`);
  const cspSvg = r.h.get("content-security-policy") || "";
  ok(r.s === 200 && /image\/svg\+xml/.test(r.tipo) && /sandbox/.test(cspSvg) && /default-src 'none'/.test(cspSvg),
     "S-01: a midia sai com CSP em sandbox (script de SVG aberto direto nao roda)", { t: r.tipo, cspSvg });
  ok(r.h.get("x-content-type-options") === "nosniff", "S-01: a midia sai com nosniff", r.h.get("x-content-type-options"));
  r = await mestre.post("/api/campanhas", { nome: "Pacote hostil", sistema: "generico" });
  const hostil = r.d.id;
  const zipHostil = zipSimples([["img/pagina.html", HTML], ["img/fundo.png", PNG], ["img/falsa.png", HTML], ["img/.oculta.png", PNG]]);
  r = await mestre.req("POST", `/api/c/${hostil}/pacote`, undefined, { form: forma("arquivo", zipHostil, "p.zip", "application/zip") });
  ok(r.s === 200, "S-01: pacote com arquivo que nao e imagem ainda importa o resto", r.d);
  r = await mestre.get(`/midia/c${hostil}/img/pagina.html`);
  ok(r.s === 404, "S-01: a pagina do pacote nao foi gravada", r.s);
  r = await mestre.get(`/midia/c${hostil}/img/falsa.png`);
  ok(r.s === 404, "S-01: nem a imagem falsa", r.s);
  r = await mestre.get(`/midia/c${hostil}/img/.oculta.png`);
  ok(r.s === 403 || r.s === 404, "S-01: nem o arquivo de nome oculto", r.s);
  r = await mestre.get(`/midia/c${hostil}/img/fundo.png`);
  ok(r.s === 200 && /image\/png/.test(r.tipo), "S-01: a imagem de verdade do pacote entrou", r.s);

  r = await mestre.req("POST", `/api/c/${cid}/pacote`, undefined, { form: forma("arquivo", zipSimples([["img/sala secreta.png", pngGrande(64, 64)]]), "p.zip", "application/zip") });
  ok(r.s === 200, "S-02: imagem com espaco no nome entra pelo pacote", r.d);
  r = await mestre.post(`/api/c/${cid}/mapas`, { nome: "Sala secreta", imagem: "img/sala secreta.png" });
  ok(r.s === 200, "S-02: ela vira a imagem de um mapa", r.d);
  r = await jogador.get(`/midia/c${cid}/img/sala%20secreta.png`);
  ok(r.s === 403, "S-02: o jogador nao baixa a imagem do mapa pelo caminho", r.s);
  r = await jogador.get(`/midia/c${cid}/img/sala+secreta.png`);
  ok(r.s !== 200, "S-02: nem trocando o espaco por +", { s: r.s, t: r.tipo });
  r = await jogador.get(`/midia/c${cid}/img/%2Emini/sala%20secreta.png.jpg`);
  ok(r.s !== 200, "S-02: nem pela pasta das miniaturas", r.s);
  r = await jogador.get(`/midia/c${cid}/pdf/pasta/LV.pdf`);
  ok(r.s !== 200, "S-02: PDF so sai pelo caminho exato que foi conferido", r.s);
}

{
  const novaConta = async (login, admin = false) => {
    const r = await mestre.post("/api/admin/usuarios", { login, nome: login, senha: SENHA, admin });
    const p = new Pessoa(login);
    return { id: r.d?.id, p };
  };
  const cookieDe = (r, nome) => r.h.getSetCookie().find((c) => c.startsWith(nome + "=")) || "";

  const criaCom = (login, senha) => mestre.post("/api/admin/usuarios", { login, nome: login, senha, admin: false });
  let rs = await criaCom("seg-curta", "Ab#1xy9");
  ok(rs.s === 400 && /8 caracteres/.test(JSON.stringify(rs.d)), "S-18: senha de 7 caracteres e recusada, mesmo com letra, numero e simbolo", rs.d);
  rs = await criaCom("seg-comum", "Password1");
  ok(rs.s === 400 && /comum/.test(JSON.stringify(rs.d)), "S-18: senha comum e recusada sem diferenca de maiusculas", rs.d);
  rs = await criaCom("seg-longa", "dragão".repeat(13));
  ok(rs.s === 400 && /longa demais/.test(JSON.stringify(rs.d)), "S-18: senha acima de 72 bytes e recusada com mensagem, sem erro 500", rs.d);
  const frase = "cavalo correto bateria grampo";
  rs = await criaCom("seg-frase", frase);
  ok(rs.s === 200 && !!rs.d?.id, "S-18: frase longa sem numero nem simbolo e aceita", rs.d);
  const sf = new Pessoa("seg-frase");
  ok((await sf.entrar("seg-frase", frase)).s === 200, "S-18: e a conta entra com a frase");
  const rt = await mestre.put("/api/admin/usuarios/" + rs.d?.id, { senha: "12345678" });
  ok(rt.s === 400 && /comum/.test(JSON.stringify(rt.d)), "S-18: a administracao tambem nao troca a senha por uma comum", rt.d);

  const s3 = await novaConta("seg-cookie");
  let r = await s3.p.entrar("seg-cookie", SENHA);
  ok(r.s === 200 && cookieDe(r, "GRIMORIO") && !/;\s*secure/i.test(cookieDe(r, "GRIMORIO")), "S-03: em http o cookie da sessao nao leva Secure", cookieDe(r, "GRIMORIO"));
  const s3b = new Pessoa("seg-cookie");
  await s3b.get("/api/ping", { cab: { "X-Forwarded-Proto": "https" } });
  r = await s3b.req("POST", "/api/login", { login: "seg-cookie", senha: SENHA }, { urlenc: true, cab: { "X-Forwarded-Proto": "https" } });
  ok(r.s === 200 && /;\s*secure/i.test(cookieDe(r, "GRIMORIO")), "S-03: atras do https o cookie da sessao leva Secure", cookieDe(r, "GRIMORIO"));

  const s4 = await novaConta("seg-freio");
  const bruto = new Pessoa("bruto");
  await bruto.ping();
  const codigos = [];
  for (let i = 0; i < 6; i++) {
    const x = await bruto.req("POST", "/api/login", { login: "seg-freio", senha: "errada#" + i }, { urlenc: true, cab: { "X-Forwarded-For": "203.0.113." + (i + 10) } }); // NOSONAR
    codigos.push(x.s);
  }
  ok(codigos[5] === 429, "S-04: trocar o X-Forwarded-For nao escapa do freio de login", codigos);
  await mestre.put(`/api/admin/usuarios/${s4.id}`, { ativo: false });

  const s6 = await novaConta("seg-sessoes");
  const a = new Pessoa("a"), b = new Pessoa("b");
  await a.entrar("seg-sessoes", SENHA);
  await b.entrar("seg-sessoes", SENHA);
  r = await a.put("/api/perfil", { senhaAtual: SENHA, senhaNova: "Outra#Senha7" });
  ok(r.s === 200, "S-06: troca a senha numa sessao", r.d);
  r = await a.get("/api/sessao");
  ok(r.s === 200, "S-06: quem trocou continua dentro", r.s);
  r = await b.get("/api/sessao");
  ok(r.s === 401 && r.d?.codigo === "sessao-encerrada", "S-06: a outra sessao cai no pedido seguinte", { s: r.s, d: r.d });
  await b.entrar("seg-sessoes", "Outra#Senha7");
  await mestre.put(`/api/admin/usuarios/${s6.id}`, { senha: "Mais#Uma8" });
  r = await b.get("/api/sessao");
  ok(r.s === 401, "S-06: a senha trocada pela administracao tambem derruba a sessao", r.s);

  const s8 = await novaConta("seg-suporte");
  await s8.p.entrar("seg-suporte", SENHA);
  const sup = [];
  for (let i = 0; i < 10; i++) sup.push(await s8.p.post("/api/suporte", { assunto: "limite", mensagem: "teste do limite " + i })); // NOSONAR
  ok(sup.slice(0, 8).every((x) => x.s === 200) && sup.slice(8).every((x) => x.s === 400), "o suporte recusa a partir da 9a mensagem na hora", sup.map((x) => x.s));

  const enorme = Buffer.alloc(81 * 1024 * 1024);
  PNG.copy(enorme);
  r = await mestre.post(`/api/c/${cid}/midia/img`, null, { form: forma("arquivo", enorme, "enorme.png", "image/png") });
  ok(r.s === 400, "S-09: imagem acima do teto e recusada antes de ir para a memoria", r.s);

  await mestre.put("/api/admin/config", { smtpHost: "192.0.2.1", smtpPorta: "587", smtpRemetente: "grimorio@exemplo.com" });
  const tempo = async (conta) => { const t0 = Date.now(); const x = await anonimo.post("/api/publico/senha/esqueci", { conta }); return { s: x.s, ms: Date.now() - t0 }; };
  await anonimo.ping();
  const comEmail = await tempo("jogador"), semConta = await tempo("ninguem-mesmo");
  ok(comEmail.s === 200 && semConta.s === 200 && comEmail.ms < 2000, "S-12: esqueci a senha responde na hora mesmo com o e-mail saindo", { comEmail, semConta });
  await mestre.put("/api/admin/config", { smtpHost: "", smtpRemetente: "" });

  if (process.env.SMTP_FALSO) {
    const cartas = [];
    const smtp = servidorTcp((c) => {
      let buf = "", dados = false, auth = "", espera = false, carta = { para: [], texto: "" };
      const diz = (l) => c.write(l + "\r\n");
      const linha = (l) => {
        if (dados) {
          if (l !== ".") { carta.texto += l + "\n"; return; }
          dados = false; cartas.push({ ...carta, auth }); carta = { para: [], texto: "" }; diz("250 ok"); return;
        }
        if (espera) { auth = Buffer.from(l, "base64").toString("utf8"); espera = false; diz("235 ok"); return; }
        const cmd = l.slice(0, 4).toUpperCase(), arg = l.split(" ")[2];
        if (cmd === "EHLO") { diz("250-falso"); diz("250 AUTH PLAIN"); }
        else if (cmd === "AUTH" && arg) { auth = Buffer.from(arg, "base64").toString("utf8"); diz("235 ok"); }
        else if (cmd === "AUTH") { espera = true; diz("334 "); }
        else if (cmd === "RCPT") { carta.para.push(l); diz("250 ok"); }
        else if (cmd === "DATA") { dados = true; diz("354 pode mandar"); }
        else if (cmd === "QUIT") { diz("221 tchau"); c.end(); }
        else diz("250 ok");
      };
      diz("220 falso");
      c.on("data", (b) => {
        buf += b.toString("utf8");
        for (let i = buf.indexOf("\r\n"); i >= 0; i = buf.indexOf("\r\n")) { linha(buf.slice(0, i)); buf = buf.slice(i + 2); }
      });
      c.on("error", () => {});
    });
    await new Promise((f) => smtp.listen(Number(process.env.SMTP_FALSO), "127.0.0.1", f));
    const legivel = (t) => t.replaceAll("=\n", "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCodePoint(Number.parseInt(h, 16)));
    const vistas = new Set();
    const chega = async (casa) => {
      for (let i = 0; i < 50; i++) {
        const c = cartas.find((x) => !vistas.has(x) && casa(legivel(x.texto), x.para));
        if (c) { vistas.add(c); return c; }
        await new Promise((f) => setTimeout(f, 200));
      }
    };
    const SENHA_SMTP = "smtp-falso#" + Date.now();
    await mestre.put("/api/admin/config", { smtpHost: "127.0.0.1", smtpPorta: process.env.SMTP_FALSO, smtpUsuario: "grim",
      smtpSenha: SENHA_SMTP, smtpRemetente: "grimorio@exemplo.com", suporteEmail: "suporte@exemplo.com" });
    r = await mestre.post("/api/admin/suporte/teste", {});
    let carta = await chega((t, para) => para.some((p) => p.includes("suporte@exemplo.com")));
    ok(r.s === 200 && carta?.para.some((p) => p.includes("suporte@exemplo.com")) && /suporte do Grim/.test(legivel(carta?.texto || "")),
       "P-02: o e-mail de teste sai pelo SMTP e chega ao destino do suporte", { s: r.s, para: carta?.para });
    const cru = legivel(carta?.texto || "");
    ok(/multipart\/alternative/i.test(cru) && /text\/plain/i.test(cru) && /text\/html/i.test(cru), "o e-mail sai em HTML, com a versao em texto ao lado", cru.slice(0, 300));
    ok(/<!doctype html>/i.test(cru) && /\/images\/icon-192\.png/.test(cru) && /Grim/.test(cru), "o HTML vem do modelo, com a logo do Grimorio");
    ok((carta?.auth || "").split("\0").slice(-2).join("|") === "grim|" + SENHA_SMTP, "P-02: o SMTP recebe o usuario e a senha gravados (a senha guardada cifrada volta inteira)", carta?.auth?.length);
    await anonimo.post("/api/publico/senha/esqueci", { conta: "jogador" });
    carta = await chega((t) => /\/pt\/login\?redefinir=/.test(t));
    ok(/\/login\?redefinir=[\w-]{20,}/.test(legivel(carta?.texto || "")) && carta?.para.some((p) => /jogador@exemplo\.com/i.test(p)),
       "P-02: esqueci a senha manda o link de redefinicao para o e-mail da conta", { para: carta?.para });
    const sc = await novaConta("seg-confirma");
    await sc.p.entrar("seg-confirma", SENHA);
    await sc.p.ping();
    r = await sc.p.put("/api/perfil", { email: "confirma@exemplo.com", senhaAtual: SENHA });
    carta = await chega((t) => /\/pt\/login\?confirmar=/.test(t));
    const tokenConf = (legivel(carta?.texto || "").match(/\/login\?confirmar=([\w-]{20,})/) || [])[1];
    ok(r.s === 200 && !!tokenConf && carta?.para.some((p) => /confirma@exemplo\.com/i.test(p)), "o e-mail novo recebe o link de confirmacao", { s: r.s, para: carta?.para });
    r = await sc.p.get("/api/sessao");
    ok(r.d?.emailConfirmado === false && r.d?.envioEmail === true, "antes do link, o e-mail fica sem confirmar", r.d);
    r = await anonimo.post("/api/publico/email/confirmar", { token: "token-que-nao-existe-0000000000" });
    ok(r.s === 400, "link de confirmacao inventado e recusado", r.s);
    r = await anonimo.post("/api/publico/email/confirmar", { token: tokenConf });
    ok(r.s === 200, "o link confirma o e-mail", r.d);
    r = await sc.p.get("/api/sessao");
    ok(r.d?.emailConfirmado === true, "depois do link, o e-mail fica confirmado", r.d);
    r = await anonimo.post("/api/publico/email/confirmar", { token: tokenConf });
    ok(r.s === 400, "o link de confirmacao vale uma vez so", r.s);
    r = await sc.p.put("/api/perfil", { idioma: "xx" });
    ok(r.s === 400, "idioma que nao existe e recusado", r.s);
    await sc.p.put("/api/perfil", { idioma: "en", fuso: "America/Mexico_City" });
    await sc.p.put("/api/perfil", { fuso: "Lua/Mar" });
    r = await sc.p.get("/api/sessao");
    ok(r.d?.idioma === "en" && r.d?.fuso === "America/Mexico_City", "a conta guarda o idioma e o fuso, e ignora um fuso inventado", { idioma: r.d?.idioma, fuso: r.d?.fuso });
    for (const [idioma, assunto, oi] of [["en", /Confirm your email/, /Hi, /], ["es", /Confirma tu correo/, /Hola, /]]) {
      await sc.p.put("/api/perfil", { idioma });
      await sc.p.put("/api/perfil", { email: `confirma-${idioma}@exemplo.com`, senhaAtual: SENHA });
      carta = await chega((t) => t.includes(`/${idioma}/login?confirmar=`));
      const t = legivel(carta?.texto || "");
      ok(assunto.test(t) && oi.test(t) && new RegExp('<html lang="' + idioma).test(t) && !/Olá|Se o botão/.test(t), "o e-mail sai no idioma da conta: " + idioma, t.slice(0, 200));
    }
    if (sc.id) await mestre.put(`/api/admin/usuarios/${sc.id}`, { ativo: false });
    await mestre.put("/api/admin/config", { smtpHost: "", smtpUsuario: "", smtpRemetente: "", suporteEmail: "" });
    smtp.close();
  }

  r = await mestre.get("/api/ping");
  ok(/^[0-9a-f-]{8,64}$/i.test(r.h.get("x-request-id") || ""), "S-13: toda resposta da api leva o id do pedido", r.h.get("x-request-id"));

  const base32 = (s) => {
    const AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let bits = "", out = [];
    for (const ch of s.split("=")[0]) bits += AL.indexOf(ch).toString(2).padStart(5, "0");
    for (let i = 0; i + 8 <= bits.length; i += 8) out.push(Number.parseInt(bits.slice(i, i + 8), 2));
    return Buffer.from(out);
  };
  const totp = (seg, passo) => {
    const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(passo));
    const h = createHmac("sha1", base32(seg)).update(m).digest();
    const o = h[h.length - 1] & 15;
    return String(((h.readUInt32BE(o) & 0x7fffffff) % 1000000)).padStart(6, "0");
  };
  const s11 = await novaConta("seg-admin", true);
  await s11.p.entrar("seg-admin", SENHA);
  r = await s11.p.post("/api/admin/duas-etapas/iniciar", {});
  const seg = r.d?.segredo || "";
  ok(r.s === 200 && /^[A-Z2-7]{32}$/.test(seg) && (r.d?.uri || "").startsWith("otpauth://totp/") && /<svg/.test(r.d?.qr || ""), "S-11: a administracao gera o segredo e o QR", { s: r.s, uri: r.d?.uri });
  r = await jogador.post("/api/admin/duas-etapas/iniciar", {});
  ok(r.s === 403, "S-11: quem nao administra nao liga as duas etapas", r.s);
  if (seg) {
    const resto = 30 - (Math.floor(Date.now() / 1000) % 30);
    if (resto < 8) await new Promise((f) => setTimeout(f, resto * 1000 + 300));
    const agora = Math.floor(Date.now() / 1000 / 30);
    r = await s11.p.post("/api/admin/duas-etapas/confirmar", { codigo: totp(seg, agora + 5) });
    ok(r.s === 400, "S-11: codigo fora da janela nao liga", r.s);
    r = await s11.p.post("/api/admin/duas-etapas/confirmar", { codigo: totp(seg, agora - 1) });
    ok(r.s === 200, "S-11: o codigo certo liga as duas etapas", r.d);
    r = await s11.p.get("/api/sessao");
    ok(r.d?.duasEtapas === true, "S-11: a sessao diz que estao ligadas", r.d?.duasEtapas);
    const outra = new Pessoa("seg-admin-2");
    r = await outra.entrar("seg-admin", SENHA);
    ok(r.s === 401 && r.d?.codigo === "duas-etapas", "S-11: so a senha nao entra: pede o codigo", { s: r.s, d: r.d });
    r = await outra.entrar("seg-admin", "errada#9");
    ok(r.s === 401 && r.d?.codigo !== "duas-etapas", "S-11: senha errada nao revela que a conta tem duas etapas", r.d);
    r = await outra.req("POST", "/api/login", { login: "seg-admin", senha: SENHA, codigo: "000000" === totp(seg, agora) ? "111111" : "000000" }, { urlenc: true });
    ok(r.s === 401 && r.d?.codigo === "codigo-errado", "S-11: codigo errado nao entra", r.d);
    r = await outra.post("/api/publico/duas-etapas", { codigo: "000000" === totp(seg, agora) ? "111111" : "000000" });
    ok(r.s === 401 && r.d?.codigo === "codigo-errado", "S-11: na tela do codigo, o errado nao entra", r.d);
    r = await outra.get("/api/sessao");
    ok(r.s === 401, "S-11: com a senha certa e sem o codigo, a sessao ainda nao entrou", r.s);
    r = await outra.post("/api/publico/duas-etapas", { codigo: totp(seg, agora) });
    ok(r.s === 200, "S-11: depois da senha, o codigo certo entra", r.d);
    r = await outra.get("/api/sessao");
    ok(r.s === 200 && r.d?.login === "seg-admin", "S-11: e a sessao passa a ser da conta", r.d?.login);
    const semSenha = new Pessoa("seg-admin-4");
    await semSenha.ping();
    r = await semSenha.post("/api/publico/duas-etapas", { codigo: totp(seg, agora) });
    ok(r.s === 410, "S-11: o codigo sozinho, sem a senha antes, nao entra", r.s);
    const terceira = new Pessoa("seg-admin-3");
    await terceira.ping();
    r = await terceira.req("POST", "/api/login", { login: "seg-admin", senha: SENHA, codigo: totp(seg, agora) }, { urlenc: true });
    ok(r.s === 401, "S-11: o mesmo codigo nao vale duas vezes", r.s);
    r = await s11.p.post("/api/admin/duas-etapas/desligar", { senha: "errada#9", codigo: totp(seg, agora + 1) });
    ok(r.s === 403, "S-11: desligar pede a senha certa", r.s);
    r = await s11.p.post("/api/admin/duas-etapas/desligar", { senha: SENHA, codigo: totp(seg, agora + 1) });
    ok(r.s === 200, "S-11: senha e codigo desligam", r.d);
    r = await terceira.entrar("seg-admin", SENHA);
    ok(r.s === 200, "S-11: desligadas, a senha basta de novo", r.s);
  }
  const s19 = await novaConta("seg-cifra", true);
  await s19.p.entrar("seg-cifra", SENHA);
  const seg19 = (await s19.p.post("/api/admin/duas-etapas/iniciar", {})).d?.segredo || "";
  r = await s19.p.post("/api/admin/duas-etapas/confirmar", { codigo: totp(seg19, Math.floor(Date.now() / 1000 / 30)) });
  ok(r.s === 200, "S-19: uma conta fica com as duas etapas ligadas (o CI confere o segredo cifrado no banco)", r.d);
  for (const c of [s3, s6, s8, s11, s19]) if (c.id) await mestre.put(`/api/admin/usuarios/${c.id}`, { ativo: false }); // NOSONAR
}

async function discordFalso(ana, bia, dani) {
  console.log("\n=== social: Discord (com um servidor falso no lugar do Discord) ===");
  if (!process.env.DISCORD_FALSO) {
    console.log("  (pulada: rode com DISCORD_FALSO=porta e a api com DISCORD_URL=http://127.0.0.1:porta)");
    return;
  }
  const { createServer } = await import("node:http");
  const contas = { "dc-ana": { id: "900000000000000001", username: "ana_dc", global_name: "Ana DC" },
    "dc-novo": { id: "900000000000000002", username: "novo.dc", global_name: null } };
  let ultimoForm = null;
  const falso = createServer((req, res) => {
    let corpo = "";
    req.on("data", (c) => { corpo += c; });
    req.on("end", () => {
      const json = (s, d) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(d)); };
      if (req.method === "POST" && req.url === "/api/oauth2/token") {
        ultimoForm = new URLSearchParams(corpo);
        const code = ultimoForm.get("code");
        return contas[code] && ultimoForm.get("client_secret") === "segredo-dc" ? json(200, { access_token: "tok-" + code, token_type: "Bearer" }) : json(400, { error: "invalid_grant" });
      }
      if (req.method === "GET" && req.url === "/api/users/@me") {
        const code = String(req.headers.authorization || "").replace("Bearer tok-", "");
        return contas[code] ? json(200, contas[code]) : json(401, { message: "401" });
      }
      json(404, {});
    });
  });
  await new Promise((ok2) => falso.listen(Number(process.env.DISCORD_FALSO), "0.0.0.0", ok2));
  try {
    let r = await mestre.put("/api/admin/config", { discordId: "123456", discordSegredo: "segredo-dc" });
    ok(r.s === 200, "a administracao configura o Discord", r.d);
    r = await mestre.get("/api/admin/config");
    ok(r.d?.discordSegredoSalvo === true && !JSON.stringify(r.d).includes("segredo-dc"), "o segredo do Discord nao volta para a tela", r.d);
    ok((r.d?.discordVolta || "").endsWith("/api/publico/discord/volta"), "a tela mostra o endereco de volta", r.d?.discordVolta);
    r = await anonimo.get("/api/publico/discord");
    ok(r.d?.ligado === true, "o login sabe que da para entrar com o Discord", r.d);
    r = await mestre.put("/api/admin/config", { discordLigado: "0" });
    ok(r.s === 200, "a administracao desliga o Discord sem apagar os campos", r.d);
    r = await anonimo.get("/api/publico/discord");
    ok(r.d?.ligado === false, "desligado, o login nao oferece o Discord", r.d);
    r = await mestre.get("/api/admin/config");
    ok(r.d?.discordLigado === false && r.d?.discordId === "123456" && r.d?.discordSegredoSalvo === true, "desligar guarda o Client ID e o segredo", r.d);
    r = await mestre.put("/api/admin/config", { discordLigado: "talvez" });
    ok(r.s === 400, "ligado so aceita 1 ou 0", r.s);
    await mestre.put("/api/admin/config", { discordLigado: "1" });
    r = await anonimo.get("/api/publico/discord");
    ok(r.d?.ligado === true, "ligar de novo volta a oferecer o Discord", r.d);
    const estadoDe = (loc) => new URL(loc, "http://x").searchParams.get("state");

    r = await ana.p.get("/api/discord/ligar");
    const loc = r.h.get("location") || "";
    ok(r.s === 302 && loc.includes("/oauth2/authorize") && loc.includes("scope=identify") && estadoDe(loc), "ligar leva ao Discord com um estado", loc);
    const est = estadoDe(loc);
    r = await ana.p.get("/api/publico/discord/volta?code=dc-ana&state=errado");
    ok(/discord=vencido/.test(r.h.get("location") || ""), "estado errado e recusado", r.h.get("location"));
    r = await ana.p.get("/api/publico/discord/volta?code=dc-ana&state=" + est);
    ok(/discord=vencido/.test(r.h.get("location") || ""), "o estado vale uma vez so", r.h.get("location"));
    r = await ana.p.get("/api/discord/ligar");
    r = await ana.p.get("/api/publico/discord/volta?code=dc-ana&state=" + estadoDe(r.h.get("location")));
    ok(r.s === 302 && /discord=ligado/.test(r.h.get("location") || ""), "a volta liga o Discord a conta", r.h.get("location"));
    ok(ultimoForm?.get("redirect_uri")?.endsWith("/api/publico/discord/volta"), "a troca do codigo leva o endereco de volta", ultimoForm?.toString());
    r = await ana.p.get("/api/sessao");
    ok(r.d?.discord?.nome === "Ana DC", "a sessao mostra o Discord ligado", r.d?.discord);
    r = await bia.p.get("/api/usuarios/" + ana.id + "/perfil");
    ok(r.d?.contato?.discord === "900000000000000001", "a amiga ve o Discord no Contatar", r.d?.contato);
    r = await dani.p.get("/api/usuarios/" + ana.id + "/perfil");
    ok(!r.d?.contato, "quem nao e amigo nem divide mesa nao ve", r.d?.contato);

    r = await bia.p.get("/api/discord/ligar");
    r = await bia.p.get("/api/publico/discord/volta?code=dc-ana&state=" + estadoDe(r.h.get("location")));
    ok(/discord=em-uso/.test(r.h.get("location") || ""), "o mesmo Discord nao liga em duas contas", r.h.get("location"));

    const fora = new Pessoa("discord-fora");
    r = await fora.get("/api/publico/discord/entrar");
    r = await fora.get("/api/publico/discord/volta?code=dc-ana&state=" + estadoDe(r.h.get("location")));
    ok(r.s === 302 && (r.h.get("location") || "") === "/#/campanhas", "entrar com o Discord ligado abre a conta", r.h.get("location"));
    ok(!!fora.cookies.GRIMORIO_LEMBRAR, "e deixa a pessoa conectada", Object.keys(fora.cookies));
    r = await fora.get("/api/sessao");
    ok(r.s === 200 && r.d?.login === "soc-ana", "a sessao e da conta ligada", r.d?.login);

    const nova = new Pessoa("discord-nova");
    r = await nova.get("/api/publico/discord/entrar?idioma=es");
    r = await nova.get("/api/publico/discord/volta?code=dc-novo&state=" + estadoDe(r.h.get("location")));
    ok((r.h.get("location") || "").startsWith("/es/login?discord=novo"), "Discord sem conta leva a criar uma, no idioma da pagina de onde saiu", r.h.get("location"));
    r = await nova.get("/api/sessao");
    ok(r.s === 401, "antes de criar, nao ha sessao", r.s);
    r = await nova.get("/api/publico/discord/novo");
    ok(r.s === 200 && r.d?.sugestao === "novo.dc", "sugere o login pelo Discord", r.d);
    await nova.ping();
    r = await nova.post("/api/publico/discord/criar", { login: "novo.dc", aceite: false });
    ok(r.s === 400 && r.d?.codigo === "aceite", "sem aceitar os termos, nao cria", r.d);
    r = await nova.post("/api/publico/discord/criar", { login: "novo.dc", aceite: true });
    ok(r.s === 200, "cria a conta pelo Discord", r.d);
    r = await nova.get("/api/sessao");
    ok(r.s === 200 && r.d?.login === "novo.dc" && r.d?.semSenha === true, "ja entra, numa conta sem senha", r.d);
    r = await nova.del("/api/discord");
    ok(r.s === 400, "sem senha, nao desliga o Discord", r.s);
    r = await nova.put("/api/perfil", { senhaNova: "uma frase longa de teste 42" });
    ok(r.s === 200, "cria a senha sem pedir a atual", r.d);
    r = await nova.get("/api/sessao");
    ok(r.d?.semSenha === false, "com senha, a conta deixa de ser so do Discord", r.d);
    r = await nova.del("/api/discord");
    ok(r.s === 200, "e pode desligar o Discord", r.s);
    r = await anonimo.get("/api/publico/discord/novo");
    ok(r.s === 404, "sem Discord pendente, nao ha conta para criar", r.s);
    await mestre.put("/api/admin/config", { discordId: "" });
  } finally {
    falso.close();
  }
}

async function googleFalso(ana, bia) {
  console.log("\n=== social: Google (com um servidor falso no lugar do Google) ===");
  if (!process.env.GOOGLE_FALSO) {
    console.log("  (pulada: rode com GOOGLE_FALSO=porta e a api com GOOGLE_URL=http://127.0.0.1:porta)");
    return;
  }
  const { createServer } = await import("node:http");
  const contas = {
    "gg-ana": { sub: "110000000000000000001", name: "Ana G", given_name: "Ana", email: "ana.google@exemplo.com", email_verified: true },
    "gg-copia": { sub: "110000000000000000002", name: "Outra", email: "SOC-ANA@exemplo.com", email_verified: true },
    "gg-bia": { sub: "110000000000000000005", name: "Bia G", email: "bia.google@exemplo.com", email_verified: true },
    "gg-novo": { sub: "110000000000000000003", name: "Novo G", given_name: "Novo", email: "novo.g@exemplo.com", email_verified: true },
    "gg-nv": { sub: "110000000000000000004", name: "Sem Verificar", given_name: "Sem", email: "nv@exemplo.com", email_verified: false },
  };
  let ultimoForm = null;
  const falso = createServer((req, res) => {
    let corpo = "";
    req.on("data", (c) => { corpo += c; });
    req.on("end", () => {
      const json = (st, d) => { res.writeHead(st, { "Content-Type": "application/json" }); res.end(JSON.stringify(d)); };
      if (req.method === "POST" && req.url === "/token") {
        ultimoForm = new URLSearchParams(corpo);
        const code = ultimoForm.get("code");
        return contas[code] && ultimoForm.get("client_secret") === "segredo-g" ? json(200, { access_token: "tok-" + code, id_token: "x" }) : json(400, { error: "invalid_grant" });
      }
      if (req.method === "GET" && req.url === "/v1/userinfo") {
        const code = String(req.headers.authorization || "").replace("Bearer tok-", "");
        return contas[code] ? json(200, contas[code]) : json(401, { error: "invalid_token" });
      }
      json(404, {});
    });
  });
  await new Promise((ok2) => falso.listen(Number(process.env.GOOGLE_FALSO), "0.0.0.0", ok2));
  const estadoDe = (loc) => new URL(loc, "http://x").searchParams.get("state");
  const volta = async (p, code, modo = "entrar") => {
    const ida = await p.get(modo === "ligar" ? "/api/google/ligar" : "/api/publico/google/entrar");
    return p.get("/api/publico/google/volta?code=" + code + "&state=" + estadoDe(ida.h.get("location")));
  };
  try {
    let r = await mestre.put("/api/admin/config", { googleId: "cliente.apps.googleusercontent.com", googleSegredo: "segredo-g" });
    ok(r.s === 200, "a administracao configura o Google", r.d);
    r = await mestre.get("/api/admin/config");
    ok(r.d?.googleSegredoSalvo === true && !JSON.stringify(r.d).includes("segredo-g"), "o segredo do Google nao volta para a tela", r.d);
    ok((r.d?.googleVolta || "").endsWith("/api/publico/google/volta"), "a tela mostra o endereco de volta do Google", r.d?.googleVolta);
    r = await anonimo.get("/api/publico/google");
    ok(r.d?.ligado === true, "o login sabe que da para entrar com o Google", r.d);
    r = await anonimo.get("/api/publico/facebook");
    ok(r.s === 404, "entrada que nao existe da 404", r.s);

    r = await ana.p.get("/api/google/ligar");
    const loc = r.h.get("location") || "";
    ok(r.s === 302 && loc.includes("/o/oauth2/v2/auth") && loc.includes("scope=openid+email+profile") && estadoDe(loc), "ligar leva ao Google com um estado", loc);
    r = await ana.p.get("/api/publico/google/volta?code=gg-ana&state=errado");
    ok(/google=vencido/.test(r.h.get("location") || ""), "estado errado e recusado", r.h.get("location"));
    r = await ana.p.get("/api/publico/discord/volta?code=gg-ana&state=" + estadoDe(loc));
    ok(/discord=vencido/.test(r.h.get("location") || ""), "o estado do Google nao vale na volta do Discord", r.h.get("location"));
    r = await volta(ana.p, "gg-ana", "ligar");
    ok(r.s === 302 && /google=ligado/.test(r.h.get("location") || ""), "a volta liga o Google a conta", r.h.get("location"));
    ok(ultimoForm?.get("redirect_uri")?.endsWith("/api/publico/google/volta"), "a troca do codigo leva o endereco de volta", ultimoForm?.toString());
    r = await ana.p.get("/api/sessao");
    ok(r.d?.google?.nome === "Ana G", "a sessao mostra o Google ligado", r.d?.google);
    ok(r.d?.email === "soc-ana@exemplo.com", "o e-mail que a conta ja tinha nao e trocado pelo do Google", r.d?.email);
    r = await bia.p.get("/api/usuarios/" + ana.id + "/perfil");
    ok(!JSON.stringify(r.d || {}).includes("ana.google"), "o e-mail do Google nao aparece no perfil", r.d?.contato);
    r = await ana.p.get("/api/sessao");
    ok(/ana\.google/.test(r.d?.google?.email || "") && r.d?.mostraGoogle === false, "a sessao guarda o e-mail do Google, que nasce escondido do perfil", r.d?.google);
    await ana.p.put("/api/perfil", { mostraGoogle: true });
    r = await bia.p.get("/api/usuarios/" + ana.id + "/perfil");
    ok(/ana\.google/.test(r.d?.contato?.email || ""), "ligado, a amiga ve o e-mail do Google no Contatar", r.d?.contato);
    await ana.p.put("/api/perfil", { mostraGoogle: false });

    r = await volta(bia.p, "gg-ana", "ligar");
    ok(/google=em-uso/.test(r.h.get("location") || ""), "o mesmo Google nao liga em duas contas", r.h.get("location"));
    await volta(bia.p, "gg-bia", "ligar");
    r = await bia.p.get("/api/sessao");
    ok(r.d?.email === "bia.google@exemplo.com" && r.d?.emailConfirmado === true, "a conta sem e-mail passa a usar o do Google, ja confirmado", r.d);

    const fora = new Pessoa("google-fora");
    r = await volta(fora, "gg-ana");
    ok(r.s === 302 && (r.h.get("location") || "") === "/#/campanhas", "entrar com o Google ligado abre a conta", r.h.get("location"));
    r = await fora.get("/api/sessao");
    ok(r.s === 200 && r.d?.login === "soc-ana", "a sessao e da conta ligada", r.d?.login);

    const copia = new Pessoa("google-copia");
    r = await volta(copia, "gg-copia");
    ok(/\/login\?google=email-em-uso/.test(r.h.get("location") || ""), "Google com o e-mail de outra conta nao cria conta nem entra nela", r.h.get("location"));
    r = await copia.get("/api/publico/google/novo");
    ok(r.s === 404, "e nao deixa conta pendente", r.s);

    const nv = new Pessoa("google-nv");
    await volta(nv, "gg-nv");
    r = await nv.get("/api/publico/google/novo");
    ok(r.s === 200 && r.d?.email === "" && r.d?.sugestao === "sem", "e-mail nao verificado pelo Google nao entra na conta", r.d);

    const nova = new Pessoa("google-nova");
    r = await volta(nova, "gg-novo");
    ok(/\/login\?google=novo/.test(r.h.get("location") || ""), "Google sem conta leva a criar uma", r.h.get("location"));
    r = await nova.get("/api/publico/google/novo");
    ok(r.s === 200 && r.d?.sugestao === "novo.g" && r.d?.email === "novo.g@exemplo.com", "sugere o login pelo e-mail e mostra o e-mail", r.d);
    await nova.ping();
    r = await nova.post("/api/publico/google/criar", { login: "novo.g", aceite: true });
    ok(r.s === 200, "cria a conta pelo Google", r.d);
    r = await nova.get("/api/sessao");
    ok(r.s === 200 && r.d?.login === "novo.g" && r.d?.semSenha === true && r.d?.email === "novo.g@exemplo.com" && r.d?.emailConfirmado === true,
      "ja entra, numa conta sem senha e com o e-mail do Google", r.d);
    r = await nova.del("/api/google");
    ok(r.s === 400, "sem senha, nao desliga o Google", r.s);
    await nova.put("/api/perfil", { senhaNova: "uma frase longa de teste 43" });
    r = await nova.del("/api/google");
    ok(r.s === 200, "com senha, desliga o Google", r.s);
    r = await nova.get("/api/sessao");
    ok(r.d?.google === null && r.d?.email === "novo.g@exemplo.com", "desligar o Google mantem o e-mail", r.d);
    await mestre.put("/api/admin/config", { googleId: "" });
    r = await anonimo.get("/api/publico/google");
    ok(r.d?.ligado === false, "sem o Client ID, o login nao oferece o Google", r.d);
  } finally {
    falso.close();
  }
}

console.log("\n=== social: perfil, amigos, conversa, descobrir e pedidos ===");
{
  const conta = async (login) => {
    const c = await mestre.post("/api/admin/usuarios", { login, nome: login.toUpperCase(), senha: SENHA, admin: false });
    const p = new Pessoa(login);
    await p.entrar(login, SENHA);
    await p.ping();
    return { id: c.d?.id, p };
  };
  const ana = await conta("soc-ana"), bia = await conta("soc-bia"), caio = await conta("soc-caio");
  let r = await ana.p.put("/api/perfil", { bio: "Mestra de terror", sistemas: ["Sistema A", "Sistema B", "sistema a"], perfilTodas: false });
  ok(r.s === 200, "grava o perfil", r.d);
  r = await ana.p.get("/api/sessao");
  ok(r.d?.bio === "Mestra de terror" && r.d?.sistemas?.length === 2, "o perfil volta na sessao, sem sistema repetido", r.d);
  r = await ana.p.put("/api/perfil", { bio: "x".repeat(700) });
  ok(r.s === 400, "bio longa demais e recusada", r.s);
  r = await bia.p.get(`/api/usuarios/${ana.id}/perfil`);
  ok(r.s === 404, "quem nao divide nada com a pessoa nao ve o perfil (404)", r.s);
  r = await bia.p.get(`/api/usuarios/${ana.id}/foto`);
  ok(r.s === 404, "nem a foto", r.s);

  r = await ana.p.post("/api/perfil/foto", null, { form: forma("arquivo", Buffer.from("nao sou imagem"), "foto.png", "image/png") });
  ok(r.s === 400, "foto que nao e imagem e recusada", r.s);
  r = await ana.p.post("/api/perfil/foto", null, { form: forma("arquivo", pngGrande(64, 64), "foto.png", "image/png") });
  ok(r.s === 200 && /^[0-9a-f]{12}$/.test(r.d?.foto || ""), "troca a foto", r.d);
  r = await ana.p.get(`/api/usuarios/${ana.id}/foto`);
  ok(r.s === 200 && /image\/png/.test(r.tipo) && /sandbox/.test(r.h.get("content-security-policy") || ""), "a foto sai como imagem, com a CSP em sandbox", r.tipo);

  r = await ana.p.post("/api/amigos", { login: "ninguem-com-esse-login" });
  ok(r.s === 400 && /achei/.test(r.d?.erro || ""), "login que nao existe nao vira pedido", r.d);
  r = await ana.p.post("/api/amigos", { login: "soc-bia" });
  ok(r.s === 200 && r.d?.situacao === "enviado", "pede amizade pelo login", r.d);
  r = await bia.p.get("/api/eu/pendencias");
  ok(r.d?.amizades?.length === 1, "o pedido de amizade aparece nas pendencias", r.d);
  await bia.p.post("/api/eu/pendencias/vistas", { amizades: r.d?.amizades?.map((x) => x.id) || [] });
  r = await bia.p.get("/api/eu/pendencias");
  ok(r.d?.amizades?.length === 0, "visto, o pedido sai das pendencias", r.d);
  r = await bia.p.get(`/api/usuarios/${ana.id}/perfil`);
  ok(r.s === 200 && r.d?.amizade === "recebido", "com um pedido entre as duas, o perfil abre", r.d);
  r = await bia.p.post(`/api/conversas/${ana.id}`, { texto: "oi" });
  ok(r.s === 400, "antes de aceitar, nao ha conversa", r.s);
  r = await bia.p.post(`/api/amigos/${ana.id}/aceitar`);
  ok(r.s === 200, "aceita a amizade", r.d);
  r = await bia.p.post(`/api/conversas/${ana.id}`, { texto: "oi, ana" });
  ok(r.s === 200 && r.d?.texto === "oi, ana", "manda mensagem a amiga", r.d);
  r = await bia.p.post(`/api/conversas/${ana.id}`, { texto: "x".repeat(2001) });
  ok(r.s === 400, "mensagem longa demais e recusada", r.s);
  r = await ana.p.get("/api/amigos");
  ok(r.d?.amigos?.[0]?.naoLidas === 1, "a mensagem conta como nao lida", r.d);
  r = await ana.p.get(`/api/conversas/${bia.id}`);
  ok(r.d?.mensagens?.length === 1, "a conversa traz a mensagem", r.d);
  r = await ana.p.get("/api/amigos");
  ok(r.d?.amigos?.[0]?.naoLidas === 0, "abrir a conversa marca como lida", r.d);
  r = await caio.p.get(`/api/conversas/${ana.id}`);
  ok(r.s === 400 || r.s === 404, "quem nao e amigo nao le a conversa", r.s);

  r = await ana.p.post("/api/campanhas", { nome: "Cripta Aberta", sistema: "Sistema A" });
  const cAb = r.d?.id;

  r = await ana.p.get("/api/eu/conquistas");
  const cq = (id) => r.d?.conquistas?.find((x) => x.id === id);
  ok(r.s === 200 && cq("mestra")?.nivel === 1 && cq("amigos")?.valor === 1 && cq("dados")?.nivel === 0,
    "a conta ve as proprias conquistas, com o numero e o nivel", r.d?.conquistas);
  ok(r.d?.novas?.some((x) => x.id === "mestra") && r.d?.novas?.some((x) => x.id === "amigos"), "o nivel novo vem para avisar", r.d?.novas);
  r = await ana.p.post("/api/eu/conquistas/avisadas");
  ok(r.s === 200, "marca os niveis como avisados", r.s);
  r = await ana.p.get("/api/eu/conquistas");
  ok(r.d?.novas?.length === 0, "avisado, o nivel nao volta como novo", r.d?.novas);
  r = await ana.p.put("/api/eu/conquistas", { insignias: ["mestra", "amigos", "guias", "joga"] });
  ok(r.s === 400, "mais de tres insignias e recusado", r.s);
  r = await ana.p.put("/api/eu/conquistas", { insignias: ["dados"] });
  ok(r.s === 400, "insignia ainda nao conquistada e recusada", r.s);
  r = await ana.p.put("/api/eu/conquistas", { insignias: ["mestra", "amigos"] });
  ok(r.s === 200 && r.d?.insignias?.join() === "mestra,amigos", "escolhe as insignias do perfil", r.d);
  r = await bia.p.get(`/api/usuarios/${ana.id}/perfil`);
  ok(r.d?.insignias?.length === 2 && r.d.insignias[0].id === "mestra" && r.d.insignias[0].nivel === 1 && !("valor" in r.d.insignias[0]),
    "a amiga ve as insignias escolhidas no perfil, sem as contagens", r.d?.insignias);
  r = await caio.p.get(`/api/usuarios/${ana.id}/perfil`);
  ok(r.s === 404 && !JSON.stringify(r.d || {}).includes("insignias"), "quem nao pode ver o perfil nao ve as insignias (404)", r.s);
  await ana.p.put("/api/eu/conquistas", { esconde: true });
  r = await bia.p.get(`/api/usuarios/${ana.id}/perfil`);
  ok(Array.isArray(r.d?.insignias) && r.d.insignias.length === 0, "escondidas, as insignias somem do perfil", r.d?.insignias);
  r = await ana.p.put("/api/eu/conquistas", { esconde: false });
  ok(r.s === 200 && r.d?.esconde === false && r.d?.insignias?.length === 2, "mostrar de novo guarda a escolha", r.d);
  r = await anonimo.get("/api/eu/conquistas");
  ok(r.s === 401, "as conquistas pedem conta", r.s);

  ok(!cq("apoio"), "quem nao apoia nao ve a conquista de apoiador", r.d?.conquistas);
  r = await bia.p.put(`/api/admin/usuarios/${ana.id}`, { apoiador: true });
  ok(r.s === 403, "so a administracao marca quem apoia (403)", r.s);
  r = await mestre.put(`/api/admin/usuarios/${ana.id}`, { apoiador: true });
  ok(r.s === 200, "a administracao marca a conta como apoiadora", r.d);
  r = await mestre.get("/api/admin/usuarios");
  ok(r.d?.find?.((x) => x.id === ana.id)?.apoiador === true, "a lista de contas mostra quem apoia", r.s);
  r = await ana.p.get("/api/eu/conquistas");
  ok(r.d?.selos?.some((x) => x.id === "apoio" && x.tem) && !cq("apoio") && r.d?.novas?.some((x) => x.id === "apoio"),
    "a conta marcada ganha o selo de apoiador, fora das insignias, e ele vem para avisar", r.d);
  r = await ana.p.put("/api/eu/conquistas", { insignias: ["mestra", "apoio"] });
  ok(r.s === 400, "o selo nao ocupa o lugar de uma insignia", r.s);
  await ana.p.put("/api/eu/conquistas", { insignias: ["mestra"] });
  r = await bia.p.get(`/api/usuarios/${ana.id}/perfil`);
  ok(r.d?.selos?.join() === "apoio", "o selo de apoiador vai para o perfil", r.d?.selos);
  await ana.p.put("/api/eu/conquistas", { mostraApoio: false });
  ok((await bia.p.get(`/api/usuarios/${ana.id}/perfil`)).d?.selos === undefined, "e a pessoa pode esconde-lo");
  await ana.p.put("/api/eu/conquistas", { mostraApoio: true });
  await mestre.put(`/api/admin/usuarios/${ana.id}`, { apoiador: false });
  r = await bia.p.get(`/api/usuarios/${ana.id}/perfil`);
  ok(r.s === 200 && r.d?.selos === undefined, "desmarcar tira o selo de apoiador do perfil", r.d?.selos);
  r = await ana.p.get("/api/eu/conquistas");
  ok(r.d?.selos?.some((x) => x.id === "apoio" && !x.tem) && r.d?.insignias?.join() === "mestra", "e nas conquistas ele volta a ficar por ganhar", r.d);
  await ana.p.put("/api/eu/conquistas", { insignias: ["mestra", "amigos"] });

  r = await ana.p.put(`/api/campanhas/${cAb}/divulgacao`, { publica: true, resumo: "Uma cripta antiga", vagas: 1 });
  ok(r.s === 400 && r.d?.codigo === "email-necessario", "sem e-mail, a campanha nao abre", r.d);
  await ana.p.put("/api/perfil", { email: "soc-ana@exemplo.com", senhaAtual: SENHA });
  r = await ana.p.put(`/api/campanhas/${cAb}/divulgacao`, { publica: true, resumo: "", vagas: 1 });
  ok(r.s === 400, "sem resumo, a campanha nao abre", r.s);
  r = await ana.p.put(`/api/campanhas/${cAb}/divulgacao`, { publica: true, resumo: "Uma cripta antiga", vagas: 1, frequencia: "Sábados" });
  ok(r.s === 200, "com e-mail e resumo, a campanha abre", r.d);
  r = await bia.p.put(`/api/campanhas/${cAb}/divulgacao`, { publica: false });
  ok(r.s === 403 || r.s === 404, "so quem mestra muda a divulgacao", r.s);
  r = await anonimo.get("/api/descobrir");
  ok(r.s === 401, "o Descobrir pede conta", r.s);
  r = await caio.p.get("/api/descobrir?q=cripta");
  const aberta = (r.d || []).find((x) => x.id === cAb);
  ok(aberta?.vagas === 1 && aberta?.jogadores === 0 && aberta?.mestre?.id === ana.id, "o Descobrir lista a campanha aberta", r.d);
  ok(!JSON.stringify(r.d).includes("apresentacao") && !("guia" in (aberta || {})), "o Descobrir nao manda nada do guia");
  r = await caio.p.get(`/api/usuarios/${ana.id}/perfil`);
  ok(r.s === 200 && r.d?.campanhas?.some((x) => x.id === cAb), "quem mestra campanha aberta tem o perfil visivel, com ela", r.d);
  r = await caio.p.get(`/api/descobrir/${cAb}`);
  ok(r.s === 200 && r.d?.aberta === true, "a campanha aberta se diz aberta, para o compartilhar", r.d);
  r = await caio.p.get(`/api/descobrir/${cid}`);
  ok(r.s === 404, "campanha fechada nao abre pelo Descobrir", r.s);
  r = await caio.p.post(`/api/descobrir/${cAb}/pedido`, { mensagem: "posso?" });
  ok(r.s === 200, "pede para entrar", r.d);
  r = await caio.p.post(`/api/descobrir/${cAb}/pedido`, { mensagem: "posso?" });
  ok(r.s === 400, "pedido repetido e recusado", r.s);
  r = await caio.p.get(`/api/campanhas/${cAb}/pedidos`);
  ok(r.s === 403 || r.s === 404, "quem pediu nao ve a lista de pedidos", r.s);
  r = await ana.p.get(`/api/campanhas/${cAb}/pedidos`);
  const ped = r.d?.[0];
  ok(r.s === 200 && ped?.mensagem === "posso?" && ped?.usuario?.id === caio.id, "quem mestra ve o pedido com a mensagem", r.d);
  r = await ana.p.get("/api/eu/pendencias");
  ok(r.d?.pedidos?.some((x) => x.id === ped?.id), "o pedido aparece nas pendencias de quem mestra", r.d);
  r = await caio.p.post(`/api/campanhas/${cAb}/pedidos/${ped?.id}/aceitar`);
  ok(r.s === 403 || r.s === 404, "quem pediu nao aceita o proprio pedido", r.s);
  r = await ana.p.post(`/api/campanhas/${cAb}/pedidos/${ped?.id}/aceitar`);
  ok(r.s === 200, "quem mestra aceita", r.d);
  r = await caio.p.get("/api/eu/pendencias");
  ok(r.d?.decididos?.some((x) => x.campanhaId === cAb && x.aceito), "quem pediu fica sabendo", r.d);
  r = await caio.p.get(`/api/campanhas/${cAb}/membros`);
  ok(r.s === 200 && r.d?.some((m) => m.usuarioId === caio.id && m.papel === "JOGADOR"), "aceito, entra como jogador", r.d);
  r = await caio.p.get(`/api/c/${cAb}/guia`);
  ok(r.s === 403, "quem entrou pelo Descobrir nao le o guia", r.s);
  r = await bia.p.get(`/api/descobrir/${cAb}`);
  ok(r.d?.lotada === true, "sem vaga, a campanha fica lotada", r.d);
  r = await bia.p.post(`/api/descobrir/${cAb}/pedido`, {});
  ok(r.s === 400, "campanha lotada nao recebe pedido", r.s);

  console.log("\n=== social: grupos de conversa ===");
  r = await ana.p.get("/api/grupos/candidatos");
  ok(r.s === 200 && [bia.id, caio.id].every((id) => r.d?.some((x) => x.id === id)), "entram amigos e quem divide mesa", r.d);
  r = await bia.p.get("/api/grupos/candidatos");
  ok(r.s === 200 && !r.d?.some((x) => x.id === caio.id), "quem nao e amigo nem divide mesa nao aparece", r.d);
  r = await ana.p.post("/api/grupos", { nome: "  ", pessoas: [bia.id] });
  ok(r.s === 400, "grupo sem nome e recusado", r.s);
  r = await ana.p.post("/api/grupos", { nome: "Cripta", pessoas: [] });
  ok(r.s === 400, "grupo sem ninguem e recusado", r.s);
  r = await bia.p.post("/api/grupos", { nome: "Intruso", pessoas: [caio.id] });
  ok(r.s === 400, "nao se poe no grupo quem nao e amigo nem divide mesa", r.s);
  r = await ana.p.post("/api/grupos", { nome: "Cripta", pessoas: [bia.id, caio.id] });
  const gid = r.d?.id;
  ok(r.s === 200 && r.d?.membros === 3 && r.d?.dono === ana.id, "cria o grupo", r.d);
  r = await caio.p.get("/api/grupos");
  ok(r.d?.some((g) => g.id === gid), "o grupo aparece para quem entrou", r.d);
  r = await mestre.get("/api/grupos/" + gid);
  ok(r.s === 404, "quem esta fora nao ve o grupo (404)", r.s);
  r = await mestre.post("/api/grupos/" + gid + "/mensagens", { texto: "oi" });
  ok(r.s === 404, "nem manda mensagem nele", r.s);
  r = await bia.p.post("/api/grupos/" + gid + "/mensagens", { texto: "quem leva os dados?" });
  ok(r.s === 200 && r.d?.nome === "SOC-BIA", "manda mensagem no grupo, com o nome de quem escreveu", r.d);
  r = await ana.p.get("/api/grupos");
  ok(r.d?.find((g) => g.id === gid)?.naoLidas === 1, "a mensagem conta como nao lida", r.d);
  r = await ana.p.get("/api/grupos/" + gid + "/mensagens");
  ok(r.d?.mensagens?.length === 1 && r.d.mensagens[0].texto === "quem leva os dados?", "a conversa do grupo traz a mensagem", r.d);
  r = await ana.p.get("/api/grupos");
  ok(r.d?.find((g) => g.id === gid)?.naoLidas === 0, "abrir marca como lida", r.d);
  r = await bia.p.put("/api/grupos/" + gid, { nome: "Golpe" });
  ok(r.s === 400, "so quem administra renomeia", r.s);
  r = await ana.p.put("/api/grupos/" + gid, { nome: "Cripta Velha" });
  ok(r.s === 200 && r.d?.nome === "Cripta Velha", "quem administra renomeia", r.d);
  r = await ana.p.post("/api/grupos/" + gid + "/foto", null, { form: forma("arquivo", pngGrande(48, 48), "g.png", "image/png") });
  ok(r.s === 200 && /^[0-9a-f]{12}$/.test(r.d?.foto || ""), "poe a foto do grupo", r.d);
  r = await caio.p.get("/api/grupos/" + gid + "/foto");
  ok(r.s === 200 && /image\/png/.test(r.tipo) && /sandbox/.test(r.h.get("content-security-policy") || ""), "a foto sai para quem esta no grupo, com a CSP em sandbox", r.tipo);
  r = await mestre.get("/api/grupos/" + gid + "/foto");
  ok(r.s === 404, "e nao sai para quem esta fora", r.s);
  r = await bia.p.del("/api/grupos/" + gid + "/pessoas/" + caio.id);
  ok(r.s === 400, "so quem administra tira gente", r.s);
  r = await ana.p.del("/api/grupos/" + gid + "/pessoas/" + caio.id);
  ok(r.s === 200, "quem administra tira alguem", r.s);
  r = await caio.p.get("/api/grupos/" + gid + "/mensagens");
  ok(r.s === 404, "quem saiu nao le mais o grupo", r.s);
  r = await ana.p.put("/api/grupos/" + gid + "/dono", { id: caio.id });
  ok(r.s === 400, "a administracao so passa para quem esta no grupo", r.s);
  r = await ana.p.put("/api/grupos/" + gid + "/dono", { id: bia.id });
  ok(r.s === 200, "passa a administracao", r.s);
  r = await ana.p.put("/api/grupos/" + gid, { nome: "De volta" });
  ok(r.s === 400, "quem passou nao administra mais", r.s);
  r = await bia.p.post("/api/grupos/" + gid + "/sair");
  ok(r.s === 200, "quem administra pode sair", r.s);
  r = await ana.p.get("/api/grupos/" + gid);
  ok(r.s === 200 && r.d?.dono === ana.id && r.d?.pessoas?.length === 1, "a administracao passa a quem ficou", r.d);
  await ana.p.post("/api/grupos/" + gid + "/sair");
  r = await ana.p.get("/api/grupos/" + gid);
  ok(r.s === 404, "saindo a ultima pessoa, o grupo some", r.s);

  console.log("\n=== social: WhatsApp e Contatar ===");
  r = await ana.p.put("/api/perfil", { telefone: "12" });
  ok(r.s === 400, "telefone curto demais e recusado", r.s);
  r = await ana.p.put("/api/perfil", { telefone: "(11) 91234-5678" });
  ok(r.s === 200 && r.d?.telefone === "+5511912345678", "grava o WhatsApp com o codigo do pais", r.d);
  r = await bia.p.get("/api/usuarios/" + ana.id + "/perfil");
  ok(r.d?.contato?.whatsapp === "5511912345678", "a amiga ve o Contatar", r.d?.contato);
  r = await ana.p.put("/api/perfil", { mostraWhatsapp: false });
  ok(r.s === 200, "esconder o WhatsApp do perfil", r.s);
  r = await bia.p.get("/api/usuarios/" + ana.id + "/perfil");
  ok(!r.d?.contato?.whatsapp, "escondido, a amiga nao ve o WhatsApp", r.d?.contato);
  await ana.p.put("/api/perfil", { mostraWhatsapp: true });
  r = await ana.p.put("/api/perfil", { perfilTema: "noir" });
  r = await bia.p.get("/api/usuarios/" + ana.id + "/perfil");
  ok(r.d?.tema === "noir", "o perfil leva o tema escolhido", r.d?.tema);
  r = await ana.p.put("/api/perfil", { perfilTema: "<b>" });
  ok(r.s === 400, "tema com caracteres estranhos e recusado", r.s);
  await ana.p.put("/api/perfil", { perfilTema: "" });
  r = await bia.p.get("/api/usuarios/" + ana.id + "/perfil");
  ok(r.d && !("tema" in r.d), "sem tema, o perfil segue o de quem ve", r.d?.tema);
  r = await caio.p.get("/api/usuarios/" + ana.id + "/perfil");
  ok(r.d?.contato?.whatsapp === "5511912345678", "quem divide mesa tambem", r.d?.contato);
  const dani = await conta("soc-dani");
  r = await dani.p.get("/api/usuarios/" + ana.id + "/perfil");
  ok(r.s === 200 && !r.d?.contato, "quem so ve o perfil pelo Descobrir nao ve o contato", r.d?.contato);
  await discordFalso(ana, bia, dani);
  await googleFalso(ana, bia);
  if (dani.id) await mestre.put("/api/admin/usuarios/" + dani.id, { ativo: false });

  r = await ana.p.get("/api/push/chave");
  ok(r.s === 200 && (r.d?.chave || "").length > 80, "a chave publica das notificacoes sai", r.d);
  for (const endpoint of ["https://exemplo.com/x", "http://fcm.googleapis.com/x", "https://127.0.0.1:8123/api/ping", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x"]) { // NOSONAR
    r = await ana.p.post("/api/push/inscricao", { endpoint, keys: { p256dh: "BAAA", auth: "AAAA" } });
    ok(r.s === 400, "endereco de notificacao fora dos servicos conhecidos e recusado: " + endpoint, r.s);
  }

  r = await ana.p.post(`/api/conversas/${bia.id}`, { texto: "antes do bloqueio" });
  const antesDoBloqueio = r.d?.id;
  r = await bia.p.post(`/api/amigos/${ana.id}/bloquear`);
  ok(r.s === 200, "bloqueia", r.s);
  r = await bia.p.get("/api/amigos");
  ok(r.d?.bloqueados?.some((x) => x.id === ana.id) && !r.d?.amigos?.some((x) => x.id === ana.id), "bloquear desfaz a amizade", r.d);
  r = await ana.p.post(`/api/conversas/${bia.id}`, { texto: "oi" });
  ok(r.s === 400, "quem foi bloqueado nao manda mensagem", r.s);
  r = await ana.p.put(`/api/conversas/${bia.id}/${antesDoBloqueio}`, { texto: "depois do bloqueio" });
  ok(antesDoBloqueio && r.s === 400, "nem muda o que ja tinha mandado", r.s);
  r = await ana.p.post("/api/amigos", { login: "soc-bia" });
  ok(r.s >= 400, "nem pede amizade de novo", r.s);
  r = await ana.p.get(`/api/usuarios/${bia.id}/perfil`);
  ok(r.s === 404, "nem ve o perfil de quem bloqueou", r.s);
  for (const c of [ana, bia, caio]) if (c.id) await mestre.put(`/api/admin/usuarios/${c.id}`, { ativo: false }); // NOSONAR
}

/* ---------- MODERACAO, AGENDA, DISCORD E PAGINA PUBLICA ---------- */

async function webhookFalso() {
  const chegou = [];
  if (!process.env.DISCORD_FALSO) return { chegou, fecha: () => undefined };
  const { createServer } = await import("node:http");
  const falso = createServer((req, res) => {
    let corpo = "";
    req.on("data", (c) => { corpo += c; });
    req.on("end", () => {
      chegou.push({ url: req.url, corpo: JSON.parse(corpo || "{}") });
      res.writeHead(req.url.includes("/api/webhooks/404") ? 404 : 204);
      res.end();
    });
  });
  await new Promise((pronto) => falso.listen(Number(process.env.DISCORD_FALSO), "0.0.0.0", pronto));
  return { chegou, fecha: () => falso.close() };
}

async function ate(condicao, ms = 6000) {
  for (const fim = Date.now() + ms; Date.now() < fim;) {
    if (condicao()) return true;
    await new Promise((x) => setTimeout(x, 100)); // NOSONAR
  }
  return condicao();
}

console.log("\n=== moderacao: editar, denunciar, ler e bloquear ===");
{
  const conta = async (login) => {
    const c = await mestre.post("/api/admin/usuarios", { login, nome: login, senha: SENHA, admin: false });
    const p = new Pessoa(login);
    await p.entrar(login, SENHA);
    await p.ping();
    return { id: c.d?.id, p, login };
  };
  const eva = await conta("mod-eva"), ivo = await conta("mod-ivo"), leo = await conta("mod-leo");
  await eva.p.post("/api/amigos", { login: "mod-ivo" });
  await ivo.p.post("/api/amigos", { login: "mod-eva" });
  let r = await eva.p.post(`/api/conversas/${ivo.id}`, { texto: "primeira versao" });
  const msg = r.d?.id ?? r.d?.mensagem?.id;
  ok(r.s === 200 && msg, "manda a mensagem", r.d);
  r = await ivo.p.put(`/api/conversas/${eva.id}/${msg}`, { texto: "nao e minha" });
  ok(r.s === 400 || r.s === 404 || r.s === 403, "so quem escreveu edita", r.s);
  r = await eva.p.put(`/api/conversas/${ivo.id}/${msg}`, { texto: "segunda versao" });
  ok(r.s === 200, "quem escreveu edita logo depois", r.d);
  r = await ivo.p.get(`/api/conversas/${eva.id}`);
  const vista = JSON.stringify(r.d);
  ok(vista.includes("segunda versao") && !vista.includes("primeira versao") && /editada/.test(vista), "o outro ve a nova, marcada como editada, e nunca a antiga", r.d);

  r = await leo.p.post(`/api/usuarios/${eva.id}/denuncia`, { tipo: "ofensa" });
  ok(r.s === 404, "quem nao ve o perfil nao denuncia", r.s);
  r = await ivo.p.post(`/api/usuarios/${eva.id}/denuncia`, { tipo: "nada-disso" });
  ok(r.s === 400, "motivo fora da lista e recusado", r.s);
  r = await ivo.p.post(`/api/usuarios/${eva.id}/denuncia`, { tipo: "ofensa", texto: "Me xingou", mensagem: msg, quantas: 5 });
  ok(r.s === 200 && r.d?.anexadas === 1, "a denuncia leva o trecho da conversa", r.d);
  r = await ivo.p.post(`/api/usuarios/${eva.id}/denuncia`, { tipo: "ofensa" });
  ok(r.s === 400, "denuncia repetida em seguida e recusada", r.s);
  r = await ivo.p.get("/api/admin/denuncias/1");
  ok(r.s === 403, "quem nao administra nao le denuncia", r.s);
  r = await mestre.get("/api/admin/suporte");
  const lista = Array.isArray(r.d) ? r.d : r.d?.chamados ?? [];
  const chamado = lista.find((c) => c.denuncia);
  ok(chamado && /Me xingou/.test(JSON.stringify(chamado)), "ela vira um chamado para a administracao", lista[0]);
  r = await mestre.get("/api/admin/denuncias/" + chamado?.denuncia);
  ok(r.s === 200 && r.d?.mensagens?.[0]?.texto === "segunda versao" && r.d?.mensagens?.[0]?.original === "primeira versao", "o trecho anexado mostra o texto de antes da edicao", r.d);

  r = await ivo.p.post("/api/admin/conversas/ler", { a: "mod-eva", b: "mod-ivo", motivo: "um motivo comprido de teste", senha: SENHA });
  ok(r.s === 403, "so a administracao pede a leitura formal", r.s);
  r = await mestre.post("/api/admin/conversas/ler", { a: "mod-eva", b: "mod-ivo", motivo: "um motivo comprido de teste", senha: "errada" });
  ok(r.s === 403 && r.d?.codigo === "senha-atual", "sem a senha certa, nao abre", r.d);
  r = await mestre.post("/api/admin/conversas/ler", { a: "mod-eva", b: "mod-ivo", motivo: "curto", senha: SENHA });
  ok(r.s === 400, "sem motivo escrito, nao abre", r.s);
  r = await mestre.post("/api/admin/conversas/ler", { a: "mod-eva", b: "mod-ivo", motivo: "Ordem judicial 123, caso de teste", senha: SENHA });
  ok(r.s === 200 && r.d?.mensagens?.length === 1, "com motivo e senha, abre", r.d);
  r = await mestre.get("/api/admin/registro");
  ok(JSON.stringify(r.d).includes("Ordem judicial 123"), "e fica registrado quem leu e por que", r.d?.[0]);

  await mestre.put("/api/admin/config", { discordId: "1", discordSegredo: "segredo-do-olho" });
  r = await mestre.post("/api/admin/segredo", { qual: "discord", senha: "errada" });
  ok(r.s === 403 && !JSON.stringify(r.d).includes("segredo-do-olho"), "ver um segredo pede a senha", r.d);
  r = await mestre.post("/api/admin/segredo", { qual: "discord", senha: SENHA });
  ok(r.s === 200 && r.d?.valor === "segredo-do-olho" && /no-store/.test(r.h.get("cache-control") || ""), "com a senha, mostra e nao fica guardado", r.d);
  await mestre.put("/api/admin/config", { discordId: "" });

  r = await mestre.post(`/api/conversas/${leo.id}`, { texto: "Ola, aqui e a administracao" });
  ok(r.s === 200, "quem administra escreve para qualquer conta", r.d);
  r = await mestre.get(`/api/usuarios/${leo.id}/perfil`);
  ok(r.s === 200, "e ve qualquer perfil", r.s);

  r = await ivo.p.post(`/api/admin/usuarios/${eva.id}/bloqueio`, { motivo: "x" });
  ok(r.s === 403, "so a administracao bloqueia", r.s);
  const fim = Date.now() + 3 * 86_400_000;
  r = await mestre.post(`/api/admin/usuarios/${eva.id}/bloqueio`, { ate: fim, motivo: "Ofensas na conversa" });
  ok(r.s === 200, "bloqueia ate uma data, com motivo", r.d);
  r = await eva.p.get("/api/sessao");
  ok(r.s === 401 && r.d?.codigo === "conta-bloqueada" && r.d?.motivo === "Ofensas na conversa", "quem estava dentro cai no pedido seguinte", r.d);
  const volta = new Pessoa("mod-eva");
  r = await volta.entrar("mod-eva", SENHA);
  ok(r.s === 401 && r.d?.codigo === "conta-bloqueada" && r.d?.ate === fim, "o login diz o motivo e ate quando", r.d);
  r = await volta.entrar("mod-eva", "senha errada qualquer");
  ok(r.s === 401 && r.d?.codigo !== "conta-bloqueada", "com a senha errada, nao conta que esta bloqueada", r.d);
  await mestre.del(`/api/admin/usuarios/${eva.id}/bloqueio`);
  r = await volta.entrar("mod-eva", SENHA);
  ok(r.s === 200, "desbloqueada, entra de novo", r.s);
  const eu = (await mestre.get("/api/sessao")).d.id;
  r = await mestre.post(`/api/admin/usuarios/${eu}/bloqueio`, { motivo: "eu mesmo" });
  ok(r.s === 400, "ninguem se bloqueia", r.s);

  console.log("\n=== agenda, Discord e pagina publica ===");
  const falso = await webhookFalso();
  try {
    r = await ivo.p.post("/api/campanhas", { nome: "Mesa da agenda", sistema: "Livre" });
    const cx = r.d.id;
    await ivo.p.get(`/api/campanhas/${cx}/link`);
    await ivo.p.put(`/api/campanhas/${cx}/divulgacao`, { publica: true, resumo: "Um farol acende sozinho", vagas: 4, frequencia: "Sextas" });
    r = await anonimo.get(`/api/publico/campanhas/${cx}/pagina`);
    ok(r.s === 200 && r.d?.existe === false, "sem divulgar, a pagina publica nao existe", r.d);
    await ivo.p.put("/api/perfil", { email: "ivo@exemplo.com", senhaAtual: SENHA });
    r = await ivo.p.put(`/api/campanhas/${cx}/divulgacao`, { publica: true, resumo: "Um farol acende sozinho", vagas: 4, frequencia: "Sextas" });
    const aberta = r.s === 200;
    if (aberta) {
      r = await anonimo.get(`/api/publico/campanhas/${cx}/pagina`);
      ok(r.d?.existe === true && !JSON.stringify(r.d).includes("mod-ivo"), "aberta, a pagina existe e nao diz quem mestra", r.d);
      const pg = await anonimo.get("/pt/campanha/" + cx);
      ok(pg.s === 200 && /Mesa da agenda/.test(pg.bruto.toString()) && /<link rel="canonical"/.test(pg.bruto.toString()), "o Caddy monta a pagina da campanha", pg.s);
      const m = await ivo.p.get(`/api/c/${cx}/mesa`);
      await ivo.p.put(`/api/c/${cx}/mesa`, { versao: m.d.versao, json: JSON.stringify({ titulo: "Mesa da agenda", resumos: [{ n: "1", titulo: "A chegada", texto: "Chovia <script>x</script> muito." }] }) });
      r = await anonimo.get(`/api/publico/campanhas/${cx}/pagina`);
      ok(!JSON.stringify(r.d).includes("Chovia"), "os resumos ficam de fora ate o mestre ligar", r.d);
      await ivo.p.put(`/api/campanhas/${cx}/divulgacao`, { publica: true, resumo: "Um farol acende sozinho", vagas: 4, publicaResumos: true });
      const html = (await anonimo.get("/pt/campanha/" + cx)).bruto.toString();
      ok(/Chovia &lt;script&gt;/.test(html) && !/<script>x/.test(html), "ligados, aparecem escapados na pagina", html.length);
      r = await leo.p.get(`/api/descobrir/${cx}`);
      ok(r.s === 200, "a campanha aberta se ve no Descobrir", r.s);
      await mestre.post(`/api/admin/usuarios/${ivo.id}/bloqueio`, { motivo: "teste" });
      r = await leo.p.get(`/api/descobrir/${cx}`);
      ok(r.s === 404, "com quem mestra bloqueado, ela sai do Descobrir", r.s);
      await mestre.del(`/api/admin/usuarios/${ivo.id}/bloqueio`);
      await ivo.p.entrar(ivo.login, SENHA);
      await ivo.p.ping();
    } else ok(false, "abre a campanha no Descobrir", r.d);
    r = await anonimo.get("/pt/campanha/99999999");
    ok(r.s === 404, "campanha que nao existe da 404", r.s);

    r = await leo.p.get(`/api/c/${cx}/agenda`);
    ok(r.s === 403 || r.s === 404, "quem nao e da mesa nao ve a agenda", r.s);
    await ivo.p.post(`/api/campanhas/${cx}/convidar`, { login: "mod-leo" });
    r = await leo.p.get(`/api/conversas/${ivo.id}`);
    ok(r.d?.podeEscrever === false && r.d?.mensagens?.some((m) => m.convite?.id === cx), "convite de quem nao administra: sem mesa em comum, so o cartao", r.d);
    r = await leo.p.post(`/api/conversas/${ivo.id}`, { texto: "oi" });
    ok(r.s === 400, "sem amizade nem mesa, nao da para escrever", r.s);
    r = await leo.p.post(`/api/descobrir/${cx}/entrar`, {});
    ok(r.s === 200, "a mesa ganha um jogador", r.d);
    r = await ivo.p.put(`/api/c/${cx}/discord`, { endereco: "https://exemplo.com/api/webhooks/1/abc", avisos: ["agenda"] });
    ok(r.s === 400, "webhook fora do Discord e recusado", r.d);
    r = await ivo.p.put(`/api/c/${cx}/discord`, { endereco: "https://discord.com/api/webhooks/123456789/" + "a".repeat(40), avisos: ["agenda", "resumo"] });
    ok(r.s === 200 && r.d?.ligado && !JSON.stringify(r.d).includes("aaaa"), "o canal liga e o endereco nao volta", r.d);
    r = await leo.p.get(`/api/c/${cx}/discord`);
    ok(r.s === 403, "o jogador nao ve o canal", r.s);

    const quando = new Date(Date.now() + 30 * 3_600_000).toISOString();
    r = await leo.p.post(`/api/c/${cx}/agenda`, { titulo: "Minha", quando });
    ok(r.s === 403, "so quem mestra marca", r.s);
    r = await ivo.p.post(`/api/c/${cx}/agenda`, { titulo: "", quando });
    ok(r.s === 400, "encontro sem nome e recusado", r.s);
    await ivo.p.put("/api/perfil", { idioma: "en" });
    r = await ivo.p.post(`/api/c/${cx}/agenda`, { titulo: "Sessao 1", quando, minutos: 180, nota: "Tragam, dados; sim", sessaoId: "s-secreta" });
    const eid = r.d?.id;
    ok(r.s === 200 && eid, "marca a data", r.d);
    if (process.env.DISCORD_FALSO) {
      await ate(() => falso.chegou.length > 0);
      ok(/webhooks\/123456789\//.test(falso.chegou[0]?.url) && /Sessao 1/.test(JSON.stringify(falso.chegou[0]?.corpo)) && falso.chegou[0]?.corpo?.allowed_mentions?.parse?.length === 0,
        "o canal recebe o aviso, sem poder marcar ninguem", falso.chegou[0]);
      ok(/Sessao 1 was scheduled/.test(JSON.stringify(falso.chegou[0]?.corpo)), "o aviso do canal sai no idioma de quem mestra", falso.chegou[0]);
    }
    await ivo.p.put("/api/perfil", { idioma: "pt" });
    r = await leo.p.get(`/api/c/${cx}/agenda`);
    ok(r.s === 200 && r.d?.[0]?.pessoas?.length === 2 && !JSON.stringify(r.d).includes("s-secreta"), "o jogador ve a data e quem e da mesa, sem a sessao do mestre", r.d);
    r = await leo.p.put(`/api/c/${cx}/agenda/${eid}/presenca`, { resposta: "vou" });
    ok(r.s === 200, "responde que vai", r.s);
    r = await leo.p.put(`/api/c/${cx}/agenda/${eid}/presenca`, { resposta: "quem-sabe" });
    ok(r.s === 400, "resposta fora da lista e recusada", r.s);
    r = await ivo.p.get(`/api/c/${cx}/agenda`);
    ok(r.d?.[0]?.pessoas?.find((x) => x.id === leo.id)?.resposta === "vou" && r.d?.[0]?.sessaoId === "s-secreta", "quem mestra ve a resposta", r.d);
    r = await leo.p.get("/api/eu/agenda");
    ok(r.d?.some((x) => x.campanha === "Mesa da agenda" && x.minha === "vou"), "a data entra na lista da conta", r.d);
    r = await leo.p.get(`/api/c/${cx}/agenda/${eid}/sessao.ics`);
    const ics = r.bruto.toString();
    ok(/text\/calendar/.test(r.tipo) && ics.includes("BEGIN:VEVENT") && ics.includes(String.raw`Tragam\, dados\; sim`) && ics.includes("\r\n"), "o arquivo do calendario sai certo", ics.slice(0, 200));
    r = await eva.p.get(`/api/c/${cx}/agenda/${eid}/sessao.ics`);
    ok(r.s >= 400, "e so para quem e da mesa", r.s);
    await ivo.p.put(`/api/c/${cx}/agenda/${eid}`, { titulo: "Sessao 1", quando: new Date(Date.now() + 90 * 3_600_000).toISOString(), minutos: 180 });
    r = await leo.p.get(`/api/c/${cx}/agenda`);
    ok(r.d?.[0]?.minha === "", "remarcar para outro dia pede a resposta de novo", r.d?.[0]);
    if (process.env.DISCORD_FALSO) {
      const n = falso.chegou.length;
      r = await ivo.p.post(`/api/c/${cx}/discord/resumo`, { n: 1, titulo: "A chegada", texto: "O **grupo** chegou." });
      await ate(() => falso.chegou.slice(n).some((x) => /A chegada/.test(JSON.stringify(x.corpo))));
      ok(r.s === 200 && falso.chegou.slice(n).some((x) => /grupo/.test(JSON.stringify(x.corpo))), "o resumo vai para o canal quando o mestre manda", falso.chegou.at(-1));
      await ivo.p.put(`/api/c/${cx}/discord`, { avisos: ["lembrete"] });
      const antes = falso.chegou.length;
      const marca = async (titulo, daqui) => (await ivo.p.post(`/api/c/${cx}/agenda`, { titulo, quando: new Date(Date.now() + daqui).toISOString() })).d.id;
      const horaEmBrasilia = Number(new Date(Date.now() + 30_000).toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }));
      const ids = [await marca("Daqui a pouco", 3_605_000)];
      if (horaEmBrasilia < 17) ids.push(await marca("Amanha tem", 86_405_000));
      await ate(() => falso.chegou.length > antes, 9000);
      await new Promise((x) => setTimeout(x, 1500));
      const lembretes = falso.chegou.slice(antes).map((x) => JSON.stringify(x.corpo));
      ok(!lembretes.some((x) => /Daqui a pouco/.test(x)), "uma hora antes nao sai lembrete", lembretes);
      if (horaEmBrasilia < 17) ok(lembretes.filter((x) => /Amanha tem est/.test(x)).length === 1, "um dia antes, o lembrete sai na hora e uma vez so", lembretes);
      for (const x of ids) await ivo.p.del(`/api/c/${cx}/agenda/${x}`);
      await ivo.p.put(`/api/c/${cx}/discord`, { endereco: "https://discord.com/api/webhooks/404404/" + "b".repeat(40), avisos: ["agenda"] });
      r = await ivo.p.post(`/api/c/${cx}/discord/teste`);
      ok(r.d?.ok === false && /webhook/.test(r.d?.canal?.falha || ""), "webhook apagado la avisa aqui", r.d);
    }
    r = await leo.p.del(`/api/c/${cx}/agenda/${eid}`);
    ok(r.s === 403, "o jogador nao desmarca", r.s);
    r = await ivo.p.del(`/api/c/${cx}/agenda/${eid}`);
    ok(r.s === 200 && (await ivo.p.get(`/api/c/${cx}/agenda`)).d?.length === 0, "quem mestra desmarca", r.s);
    r = await ivo.p.del(`/api/campanhas/${cx}`);
    ok(r.s === 204 && !(await leo.p.get("/api/eu/agenda")).d?.some((x) => x.campanhaId === cx), "apagar a campanha leva a agenda junto", r.s);
  } finally {
    falso.fecha();
  }

  console.log("\n=== visitante sem conta ===");
  r = await anonimo.get("/api/publico/sessao");
  ok(r.s === 200 && r.d?.logado === false, "sem conta, a sessao publica diz que nao ha ninguem", r.d);
  r = await leo.p.get("/api/publico/sessao");
  ok(r.d?.logado === true, "com conta, diz que ha", r.d);
  r = await anonimo.get("/api/publico/descobrir");
  ok(r.s === 200 && Array.isArray(r.d) && r.d.every((c) => !c.mestre), "o Descobrir abre sem conta, sem dizer quem mestra", r.d?.[0]);
  r = await anonimo.get("/campanhas");
  ok(r.s === 200 && /\/app\/assets\//.test(r.bruto.toString()), "/campanhas abre o app", r.s);
  r = await anonimo.get("/pt/cafe");
  ok(r.s === 418 && /bule|caf/i.test(r.bruto.toString()), "/cafe responde 418", r.s);
  for (const c of [eva, ivo, leo]) if (c.id) await mestre.put(`/api/admin/usuarios/${c.id}`, { ativo: false }); // NOSONAR
}

console.log("\n=== sair ===");
{
  const r = await jogador.post("/api/logout", {});
  ok(r.s === 200 || r.s === 204 || (r.s >= 300 && r.s < 400), "logout", r.s);
  const s = await jogador.get("/api/sessao");
  ok(s.s !== 200, "depois do logout a sessao nao vale", s.s);
}

console.log("\n================\ntestes: " + total + "  falhas: " + falhas);
process.exit(falhas ? 1 : 0);
