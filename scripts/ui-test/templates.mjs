import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/* ---------- O POUCO DOS MODELOS DO CADDY QUE AS PAGINAS PUBLICAS USAM ---------- */

const ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' };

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

const fichas = (expr) => expr.match(/"(?:[^"\\]|\\.)*"|[^\s]+/g) || [];
const verdade = (v) => !(v === undefined || v === null || v === false || v === '' || v === 0);

function valor(t, ctx) {
  if (t.startsWith('"')) return JSON.parse(t);
  if (/^-?\d+$/.test(t)) return Number(t);
  if (t.startsWith('$')) return ctx.vars[t.slice(1)];
  if (t === '.Args') return ctx.args;
  return t;
}

function avalia(expr, ctx) {
  const [f, ...resto] = fichas(expr);
  const args = () => resto.map((t) => valor(t, ctx));
  switch (f) {
    case 'eq': { const [a, b] = args(); return a === b; }
    case 'index': { const [a, n] = args(); return a?.[n]; }
    case 'env': return ctx.env[args()[0]] ?? '';
    case '.Cookie': return ctx.cookies[args()[0]] ?? '';
    case 'fileExists': return existsSync(join(ctx.raiz, args()[0]));
    case 'html': return String(args()[0] ?? '').replace(/[&<>"']/g, (c) => ESCAPE[c]);
    case 'include': { const [arq, ...a] = args(); return montaModelo(arq, { ...ctx, args: a, vars: {} }); }
    default: return valor(f, ctx);
  }
}

function controle(a, pilha, ctx) {
  const topo = pilha.at(-1);
  if (a.startsWith('if ')) {
    const pode = topo.ativo && verdade(avalia(a.slice(3), ctx));
    pilha.push({ ativo: pode, feito: pode, pai: topo.ativo });
  } else if (a === 'else') {
    topo.ativo = topo.pai && !topo.feito;
    topo.feito = true;
  } else if (a === 'end') {
    pilha.pop();
  } else {
    return false;
  }
  return true;
}

function atribui(a, ctx) {
  const i = a.indexOf('=');
  if (!a.startsWith('$') || i < 0) return false;
  let nome = a.slice(1, i).trimEnd();
  if (nome.endsWith(':')) nome = nome.slice(0, -1).trimEnd();
  if (!/^\w+$/.test(nome)) return false;
  ctx.vars[nome] = avalia(a.slice(i + 1).trim(), ctx);
  return true;
}

export function montaModelo(arquivo, ctx) {
  const texto = readFileSync(join(ctx.raiz, arquivo), 'utf8');
  const pilha = [{ ativo: true, feito: true }];
  let saida = '';
  for (const p of pedacos(texto)) {
    const ativo = pilha.at(-1).ativo;
    if ('txt' in p) {
      if (ativo) saida += p.txt;
    } else if (!controle(p.acao, pilha, ctx) && ativo && !atribui(p.acao, ctx)) {
      const v = avalia(p.acao, ctx);
      if (v !== undefined && v !== null) saida += String(v);
    }
  }
  return saida;
}

export function lerCookies(cabecalho = '') {
  const c = {};
  for (const par of cabecalho.split(';')) {
    const i = par.indexOf('=');
    if (i > 0) c[par.slice(0, i).trim()] = decodeURIComponent(par.slice(i + 1).trim());
  }
  return c;
}
