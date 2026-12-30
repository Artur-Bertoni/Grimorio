import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/* ---------- O POUCO DOS MODELOS DO CADDY QUE AS PAGINAS PUBLICAS USAM ---------- */

const ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };
const escapa = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESCAPE[c]);

function pedacos(texto) {
  const lista = [];
  let i = 0, apara = false;
  for (;;) {
    const ini = texto.indexOf('{{', i);
    const fim = ini < 0 ? -1 : texto.indexOf('}}', ini + 2);
    if (fim < 0) break;
    let antes = texto.slice(i, ini);
    let dentro = texto.slice(ini + 2, fim);
    if (apara) antes = antes.trimStart();
    if (dentro.startsWith('-')) {
      antes = antes.trimEnd();
      dentro = dentro.slice(1);
    }
    apara = dentro.endsWith('-');
    if (apara) dentro = dentro.slice(0, -1);
    lista.push({ txt: antes }, { acao: dentro.trim() });
    i = fim + 2;
  }
  const resto = texto.slice(i);
  lista.push({ txt: apara ? resto.trimStart() : resto });
  return lista;
}

/* ---------- ARVORE ---------- */

function abreIf(a, pilha) {
  const no = { tipo: 'if', ramos: [] };
  const ramo = { cond: a.slice(3), filhos: [], no };
  no.ramos.push(ramo);
  pilha.at(-1).filhos.push(no);
  pilha.push(ramo);
}

function abreRange(a, pilha) {
  const resto = a.slice(6);
  const i = resto.indexOf(':=');
  const nomes = i < 0 ? [] : resto.slice(0, i).split(',').map((n) => n.trim().slice(1));
  const no = { tipo: 'range', a: nomes[0], b: nomes[1], expr: resto.slice(i < 0 ? 0 : i + 2).trim(), filhos: [] };
  pilha.at(-1).filhos.push(no);
  pilha.push(no);
}

function abreElse(a, pilha) {
  const no = pilha.pop().no;
  const ramo = { cond: a === 'else' ? null : a.slice(8), filhos: [], no };
  no.ramos.push(ramo);
  pilha.push(ramo);
}

function poeAcao(a, pilha) {
  if (a.startsWith('if ')) abreIf(a, pilha);
  else if (a.startsWith('range ')) abreRange(a, pilha);
  else if (a === 'else' || a.startsWith('else if ')) abreElse(a, pilha);
  else if (a === 'end') pilha.pop();
  else pilha.at(-1).filhos.push({ tipo: 'acao', acao: a });
}

function arvore(lista) {
  const raiz = { filhos: [] };
  const pilha = [raiz];
  for (const p of lista) {
    if (!('txt' in p)) poeAcao(p.acao, pilha);
    else if (p.txt) pilha.at(-1).filhos.push(p);
  }
  return raiz.filhos;
}

/* ---------- EXPRESSOES ---------- */

function fichas(expr) {
  return expr.match(/"(?:[^"\\]|\\.)*"|`[^`]*`|[()|]|[^\s()|]+/g) || [];
}

const verdade = (v) => !(v === undefined || v === null || v === false || v === '' || v === 0 || (Array.isArray(v) && !v.length));

function campo(v, caminho) {
  return caminho.reduce((o, k) => o?.[k], v);
}

function operando(t, ctx) {
  if (t.startsWith('"')) return JSON.parse(t);
  if (t.startsWith('`')) return t.slice(1, -1);
  if (/^-?\d+$/.test(t)) return Number(t);
  if (t === 'true' || t === 'false') return t === 'true';
  if (t.startsWith('$')) {
    const [nome, ...resto] = t.slice(1).split('.');
    return campo(ctx.vars[nome], resto);
  }
  if (t === '.Args') return ctx.args;
  if (t === '.OriginalReq.URL.Path') return ctx.caminho;
  if (t === '.') return ctx.ponto;
  return undefined;
}

function dataGo(d, layout) {
  const [a, m, dia] = String(d).slice(0, 10).split('-');
  return layout.replace('2006', a).replace('01', m).replace('02', dia);
}

function links(s) {
  return s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, texto, url) => '<a href="' + url + '">' + texto + '</a>'); // NOSONAR
}

function mdInline(s) {
  return links(escapa(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>'));
}

function markdown(texto) {
  const saida = [];
  let lista = null;
  let tipoLista = 'ul';
  let par = [];
  const fechaPar = () => {
    if (par.length) saida.push('<p>' + mdInline(par.join(' ')) + '</p>');
    par = [];
  };
  const fechaLista = () => {
    if (lista) {
      saida.push(`<${tipoLista}>\n` + lista.map((l) => '<li>' + mdInline(l) + '</li>').join('\n') + `\n</${tipoLista}>`);
    }
    lista = null;
  };
  for (const linha of String(texto).split('\n')) {
    const t = linha.trim();
    const nivel = t.startsWith('#') ? t.indexOf(' ') : -1;
    if (!t) {
      fechaPar();
      fechaLista();
    } else if (t.startsWith('- ') || t.startsWith('* ') || /^\d+\. /.test(t)) {
      fechaPar();
      const tipo = /^\d/.test(t) ? 'ol' : 'ul';
      if (lista && tipo !== tipoLista) fechaLista();
      tipoLista = tipo;
      lista = lista ?? [];
      lista.push(t.slice(t.indexOf(' ') + 1).trim());
    } else if (nivel >= 2 && nivel <= 4) {
      fechaPar();
      fechaLista();
      saida.push(`<h${nivel}>${mdInline(t.slice(nivel + 1))}</h${nivel}>`);
    } else if (lista) {
      lista[lista.length - 1] += ' ' + t;
    } else {
      par.push(t);
    }
  }
  fechaPar();
  fechaLista();
  return saida.join('\n');
}

function frente(texto) {
  const linhas = String(texto).replaceAll('\r\n', '\n').split('\n');
  const fim = linhas[0] === '---' ? linhas.indexOf('---', 1) : -1;
  if (fim < 0) return { Meta: {}, Body: String(texto) };
  const Meta = {};
  for (const l of linhas.slice(1, fim)) {
    const i = l.indexOf(':');
    if (i > 0) Meta[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return { Meta, Body: linhas.slice(fim + 1).join('\n') };
}

export class ErroHttp extends Error {
  constructor(status) {
    super('httpError ' + status);
    this.status = status;
  }
}

function regex(padrao) {
  const m = /^\(\?([a-z]+)\)/.exec(padrao);
  return m ? new RegExp(padrao.slice(m[0].length), m[1]) : new RegExp(padrao);
}

const FUNCOES = {
  eq: (a, b) => a === b,
  ne: (a, b) => a !== b,
  lt: (a, b) => a < b,
  and: (...v) => v.find((x) => !verdade(x)) ?? v.at(-1),
  or: (...v) => v.find((x) => verdade(x)) ?? v.at(-1),
  not: (a) => !verdade(a),
  len: (a) => a?.length ?? 0,
  index: (a, n) => a?.[n],
  add: (a, b) => a + b,
  sub: (a, b) => a - b,
  print: (...v) => v.join(''),
  splitList: (sep, s) => String(s).split(sep),
  reverse: (l) => [...l].reverse(),
  sortAlpha: (l) => [...l].map(String).sort((a, b) => a.localeCompare(b)),
  hasSuffix: (suf, s) => String(s).endsWith(suf),
  hasPrefix: (pre, s) => String(s).startsWith(pre),
  trimPrefix: (pre, s) => (String(s).startsWith(pre) ? String(s).slice(pre.length) : String(s)),
  trimSuffix: (suf, s) => (String(s).endsWith(suf) ? String(s).slice(0, -suf.length) : String(s)),
  toString: (v) => (v === undefined || v === null ? '<nil>' : String(v)),
  list: (...v) => v,
  regexMatch: (padrao, s) => regex(padrao).test(String(s)),
  fromJson: (s) => JSON.parse(s),
  httpInclude: function (url) { return JSON.stringify(this.pedidos?.(url) ?? {}); },
  toJson: (v) => JSON.stringify(v ?? null),
  httpError: (status) => { throw new ErroHttp(status); },
  replace: (de, para, s) => String(s).replaceAll(de, para),
  trim: (s) => String(s ?? '').trim(),
  regexReplaceAll: (padrao, s, troca) => String(s).replace(new RegExp(padrao, 'g'), troca.replaceAll('${', '$').replaceAll('}', '')),
  kindIs: (tipo, v) => (tipo === 'string' ? typeof v === 'string' : typeof v === tipo),
  html: (s) => escapa(s),
  markdown: (s) => markdown(s),
  splitFrontMatter: (s) => frente(s),
  toDate: (_layout, s) => s,
  date: (layout, d) => dataGo(d, layout),
  env: function (k) { return this.env[k] ?? ''; },
  '.Cookie': function (k) { return this.cookies[k] ?? ''; },
  fileExists: function (arq) { return existsSync(join(this.raiz, arq)); },
  listFiles: function (pasta) {
    const dir = pasta.replace(/\/+$/, '') + '/';
    const virtuais = Object.keys(this.virtuais ?? {}).filter((a) => a.startsWith(dir) && !a.slice(dir.length).includes('/')).map((a) => a.slice(dir.length));
    return readdirSync(join(this.raiz, pasta)).concat(virtuais).sort().reverse();
  },
  readFile: function (arq) { return this.virtuais?.[arq] ?? readFileSync(join(this.raiz, arq), 'utf8'); },
  include: function (arq, ...a) { return montaModelo(arq, { ...this, args: a, vars: {} }); },
};

function fechaParentese(ts, i) {
  let n = 0;
  for (let j = i; j < ts.length; j++) {
    if (ts[j] === '(') n++;
    if (ts[j] === ')') n--;
    if (!n) return j;
  }
  return ts.length - 1;
}

function operandos(ts, ctx) {
  const ops = [];
  let i = 0;
  while (i < ts.length) {
    if (ts[i] === '(') {
      const j = fechaParentese(ts, i);
      ops.push({ v: tubo(ts.slice(i + 1, j), ctx) });
      i = j + 1;
    } else {
      ops.push(Object.hasOwn(FUNCOES, ts[i]) ? { f: ts[i] } : { v: operando(ts[i], ctx) });
      i++;
    }
  }
  return ops;
}

function comando(ts, ctx, entrada) {
  const [cabeca, ...resto] = operandos(ts, ctx);
  if (!cabeca) return entrada;
  if (!cabeca.f) return cabeca.v;
  const args = resto.map((o) => o.v);
  if (entrada !== undefined) args.push(entrada);
  return FUNCOES[cabeca.f].apply(ctx, args);
}

function tubo(ts, ctx) {
  const partes = [[]];
  let n = 0;
  for (const t of ts) {
    if (t === '(') n++;
    if (t === ')') n--;
    if (t === '|' && !n) partes.push([]);
    else partes.at(-1).push(t);
  }
  let v;
  partes.forEach((p, i) => { v = comando(p, ctx, i ? v : undefined); });
  return v;
}

const avalia = (expr, ctx) => tubo(fichas(expr), ctx);

function atribui(a, ctx) {
  const i = a.indexOf('=');
  if (!a.startsWith('$') || i < 0) return false;
  const nome = a.slice(1, a[i - 1] === ':' ? i - 1 : i).trim();
  if (!/^\w+$/.test(nome)) return false;
  ctx.vars[nome] = avalia(a.slice(i + 1).trim(), ctx);
  return true;
}

/* ---------- EXECUCAO ---------- */

function executa(nos, ctx) {
  let saida = '';
  for (const no of nos) {
    if ('txt' in no) saida += no.txt;
    else if (no.tipo === 'if') {
      const ramo = no.ramos.find((r) => r.cond === null || verdade(avalia(r.cond, ctx)));
      if (ramo) saida += executa(ramo.filhos, ctx);
    } else if (no.tipo === 'range') {
      const lista = avalia(no.expr, ctx) ?? [];
      lista.forEach((x, i) => {
        if (no.b) { ctx.vars[no.a] = i; ctx.vars[no.b] = x; } else if (no.a) ctx.vars[no.a] = x;
        saida += executa(no.filhos, { ...ctx, ponto: x });
      });
    } else if (!atribui(no.acao, ctx)) {
      const v = avalia(no.acao, ctx);
      if (v !== undefined && v !== null) saida += String(v);
    }
  }
  return saida;
}

export function montaModelo(arquivo, ctx) {
  const texto = readFileSync(join(ctx.raiz, arquivo), 'utf8');
  return executa(arvore(pedacos(texto)), { vars: {}, ...ctx });
}

export function lerCookies(cabecalho = '') {
  const c = {};
  for (const par of cabecalho.split(';')) {
    const i = par.indexOf('=');
    if (i > 0) c[par.slice(0, i).trim()] = decodeURIComponent(par.slice(i + 1).trim());
  }
  return c;
}
