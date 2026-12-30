import { createServer } from "node:net";
const B = process.env.BASE || "http://127.0.0.1:8123";
const PORTA = Number(process.env.SMTP_FALSO || 8127);
const SENHA = "umaSenhaBoa1";
let falhas = 0;

/* A api sobe numa pasta vazia com HOJE_DE_TESTE dentro da semana de uma data festiva (2027-12-18T12:00). */

const ok = (cond, msg, extra) => {
  if (cond) console.log("  ok  " + msg);
  else { falhas++; console.log("  FALHOU  " + msg + (extra === undefined ? "" : " -> " + JSON.stringify(extra).slice(0, 300))); }
};
const dorme = (ms) => new Promise((f) => setTimeout(f, ms));

/* ---------- SMTP FALSO ---------- */

const cartas = [];
const smtp = createServer((c) => {
  let buf = "", dados = false, carta = { para: "", texto: "" };
  const diz = (l) => c.write(l + "\r\n");
  const linha = (l) => {
    if (dados) {
      if (l !== ".") { carta.texto += l + "\n"; return; }
      dados = false; cartas.push(carta); carta = { para: "", texto: "" }; diz("250 ok"); return;
    }
    const cmd = l.slice(0, 4).toUpperCase();
    if (cmd === "RCPT") carta.para += l;
    if (cmd === "DATA") { dados = true; diz("354 pode mandar"); }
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
await new Promise((f) => smtp.listen(PORTA, "127.0.0.1", f));
const legivel = (t) => Buffer.from(t.replace(/=\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCodePoint(Number.parseInt(h, 16))), "latin1").toString("utf8");
const deFesta = (email) => cartas.filter((c) => c.para.includes(email) && !legivel(c.texto).includes("?confirmar="));
const chega = async (acha, voltas = 60) => {
  for (let i = 0; i < voltas; i++) {
    const x = acha();
    if (x) return x;
    await dorme(500); // NOSONAR
  }
  return null;
};

/* ---------- CONTAS ---------- */

function pessoa() {
  const cookies = {};
  return async (metodo, caminho, corpo, urlenc) => {
    const h = { Cookie: Object.entries(cookies).map(([k, v]) => k + "=" + v).join("; ") };
    if (cookies["XSRF-TOKEN"]) h["X-XSRF-TOKEN"] = decodeURIComponent(cookies["XSRF-TOKEN"]);
    let body;
    if (corpo) {
      body = urlenc ? new URLSearchParams(corpo).toString() : JSON.stringify(corpo);
      h["Content-Type"] = urlenc ? "application/x-www-form-urlencoded" : "application/json";
    }
    const r = await fetch(B + caminho, { method: metodo, headers: h, body, redirect: "manual" });
    for (const c of r.headers.getSetCookie()) {
      const [par] = c.split(";"), i = par.indexOf("=");
      if (/max-age=0/i.test(c)) delete cookies[par.slice(0, i)]; else cookies[par.slice(0, i)] = par.slice(i + 1);
    }
    const t = await r.text();
    try { return { s: r.status, d: JSON.parse(t) }; } catch { return { s: r.status, d: null }; }
  };
}

async function conta(login) {
  const p = pessoa();
  await p("GET", "/api/ping");
  const r = await p("POST", "/api/registrar", { login, nome: login, senha: SENHA, aceite: true });
  if (r.s >= 300) console.log("  registro de " + login, r);
  await p("GET", "/api/ping");
  await p("POST", "/api/login", { login, senha: SENHA }, true);
  await p("GET", "/api/ping");
  return p;
}

async function confirma(p, email) {
  await p("PUT", "/api/perfil", { email, senhaAtual: SENHA });
  const c = await chega(() => cartas.find((x) => x.para.includes(email) && /\?confirmar=/.test(legivel(x.texto))));
  const token = (legivel(c?.texto || "").match(/confirmar=([\w-]{20,})/) || [])[1];
  return p("POST", "/api/publico/email/confirmar", { token });
}

console.log("aviso das datas festivas");
const chefe = await conta("chefe");
let r = await chefe("PUT", "/api/admin/config", { smtpHost: "127.0.0.1", smtpPorta: String(PORTA), smtpRemetente: "grimorio@exemplo.com" });
ok(r.s < 300, "a administracao configura o e-mail", r);
const liga = await conta("querfesta");
const desliga = await conta("semfesta");
r = await confirma(liga, "quer@exemplo.com");
ok(r.s === 200, "a conta confirma o e-mail", r);
await confirma(desliga, "sem@exemplo.com");
r = await liga("GET", "/api/sessao");
ok(r.d?.notificacoes?.["email.festa"] === true && r.d?.notificacoes?.["push.festa"] === true, "o aviso de festa nasce ligado, no e-mail e no push", r.d?.notificacoes);
r = await desliga("PUT", "/api/perfil", { notificacoes: { "email.festa": false } });
ok(r.s < 300, "e cada um desliga o seu", r);

const carta = await chega(() => deFesta("quer@exemplo.com")[0]);
const texto = legivel(carta?.texto || "");
ok(/O Natal est\S+ chegando/.test(texto), "uma semana antes, o e-mail avisa que o Natal esta chegando", texto.slice(0, 200));
ok(/1 de janeiro/.test(texto) && /configuracoes\/aparencia/.test(texto), "diz ate quando o tema fica e leva a Aparencia");
await dorme(9500);
ok(deFesta("quer@exemplo.com").length === 1, "e sai uma vez so", deFesta("quer@exemplo.com").length);
ok(deFesta("sem@exemplo.com").length === 0, "quem desligou nao recebe", deFesta("sem@exemplo.com").length);

smtp.close();
console.log(falhas ? falhas + " falhas" : "tudo certo");
process.exit(falhas ? 1 : 0);
