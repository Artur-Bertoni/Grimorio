import { chromium } from 'playwright-core';
import { existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const AQUI = dirname(fileURLToPath(import.meta.url));
export const RAIZ = join(AQUI, '..', '..');
export const B = process.env.BASE || 'http://127.0.0.1:8099';
export const FOTOS = process.env.FOTOS || '';
const COBERTURA = process.env.COBERTURA || '';
const coletas = new Map();
const medidas = new Set();

function mapaDaEntrada(e) {
  const tam = Math.max(0, ...e.functions.flatMap((f) => f.ranges.map((r) => r.endOffset)));
  const desta = new Uint8Array(tam);
  for (const f of e.functions) for (const r of f.ranges) desta.fill(r.count > 0 ? 2 : 1, r.startOffset, r.endOffset);
  return desta;
}

function acumula(nome, desta) {
  let tudo = coletas.get(nome);
  if (!tudo || tudo.length < desta.length) {
    const maior = new Uint8Array(desta.length);
    if (tudo) maior.set(tudo);
    tudo = maior;
    coletas.set(nome, tudo);
  }
  for (let i = 0; i < desta.length; i++) if (desta[i] > tudo[i]) tudo[i] = desta[i];
}

function junta(entradas) {
  for (const e of entradas) if (e.url.includes('/app/assets/')) acumula(e.url.split('?')[0].split('/').pop(), mapaDaEntrada(e));
}

async function recolhe(p, deNovo) {
  if (!medidas.has(p) || p.isClosed()) return;
  junta(await p.coverage.stopJSCoverage());
  if (deNovo) await p.coverage.startJSCoverage({ resetOnNavigation: false });
  else medidas.delete(p);
}
export const NOVIDADE = readdirSync(join(RAIZ, 'web', 'site', 'texts', 'pt', 'updates')).filter((a) => a.endsWith('.md')).sort((a, b) => a.localeCompare(b)).at(-1)?.slice(0, -3) ?? '';
if (FOTOS) mkdirSync(FOTOS, { recursive: true });

function acharNavegador() {
  if (process.env.NAVEGADOR) return process.env.NAVEGADOR;
  const pf = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const fixos = [];
  for (const d of pf) fixos.push(join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  fixos.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
  for (const f of fixos) if (existsSync(f)) return f;
  for (const d of pf) {
    const base = join(d, 'Microsoft', 'EdgeCore');
    if (!existsSync(base)) continue;
    for (const v of readdirSync(base).sort().reverse()) {
      const f = join(base, v, 'msedge.exe');
      if (existsSync(f)) return f;
    }
  }
  return null;
}

/* ---------- RESULTADO ---------- */

export const erros = [];
export const falhas = [];
const INICIO = Date.now();
let ultimoOk = Date.now();
const relogio = () => {
  const s = Math.round((Date.now() - INICIO) / 1000);
  return Math.floor(s / 60) + 'm' + String(s % 60).padStart(2, '0') + 's';
};

export function ok(c, msg, extra) {
  if (!c) falhas.push(msg);
  const gasto = Date.now() - ultimoOk;
  ultimoOk = Date.now();
  const lento = process.env.ESPERA_DIAG && gasto > 2000 ? '  (+' + (gasto / 1000).toFixed(1) + 's)' : '';
  console.log((c ? '  ok  ' : '  XX  ') + msg + lento + (!c && extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 300) : ''));
}

let secaoAtual = '';
export const titulo = (t) => { secaoAtual = t; console.log('\n=== ' + t + ' === [' + relogio() + ']'); };

/* ---------- PAGINA QUIETA ---------- */

function instrumenta() {
  document.addEventListener('securitypolicyviolation', (e) => console.error('CSP recusou ' + e.effectiveDirective + ': ' + (e.blockedURI || '?')));
  const pend = new Map();
  let seq = 0;
  const q = { pend, timers: new Map(), quadros: 0 };
  q.limpa = (agora) => { for (const [id, t] of q.timers) if (t < agora - 200) q.timers.delete(id); };
  q.descreve = (el) => el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList?.length ? '.' + [...el.classList].join('.') : '') : '?';
  Object.defineProperty(window, '__quieto', { value: q });
  const marca = (d) => { const id = ++seq; pend.set(id, { d, t: Date.now() }); return () => { pend.delete(id); }; };
  const fetchOrig = window.fetch;
  window.fetch = function (...a) {
    const fim = marca('fetch ' + String(a[0]?.url || a[0]).replace(location.origin, ''));
    return Reflect.apply(fetchOrig, this, a).finally(fim);
  };
  const abreOrig = XMLHttpRequest.prototype.open;
  const enviaOrig = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u, ...r) { this.__pedido = m + ' ' + u; return abreOrig.call(this, m, u, ...r); };
  XMLHttpRequest.prototype.send = function (...a) {
    const fim = marca('xhr ' + this.__pedido);
    this.addEventListener('loadend', fim, { once: true });
    try { return enviaOrig.apply(this, a); } catch (e) { fim(); throw e; }
  };
  const toBlobOrig = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (cb, ...a) {
    const fim = marca('toBlob');
    return toBlobOrig.call(this, function (b) { try { return cb(b); } finally { fim(); } }, ...a);
  };
  if (window.createImageBitmap) {
    const cibOrig = window.createImageBitmap;
    window.createImageBitmap = (...a) => { const fim = marca('createImageBitmap'); return cibOrig.apply(window, a).finally(fim); };
  }
  for (const m of ['readAsDataURL', 'readAsArrayBuffer', 'readAsText', 'readAsBinaryString']) {
    const orig = FileReader.prototype[m];
    if (orig) FileReader.prototype[m] = function (...a) { this.addEventListener('loadend', marca('FileReader'), { once: true }); return orig.apply(this, a); };
  }
  const rafOrig = window.requestAnimationFrame;
  const cafOrig = window.cancelAnimationFrame;
  const quadros = new Set();
  window.requestAnimationFrame = function (cb) {
    const id = rafOrig.call(window, (t) => { quadros.delete(id); q.quadros = quadros.size; return cb(t); });
    quadros.add(id);
    q.quadros = quadros.size;
    return id;
  };
  window.cancelAnimationFrame = function (id) { quadros.delete(id); q.quadros = quadros.size; return cafOrig.call(window, id); };
  const disparou = new Map();
  const elos = new Map();
  const ehLaco = (d, agora) => {
    if (d < 16 || d > 100) return false;
    const ult = disparou.get(d);
    if (ult === undefined || agora - ult > 50) return false;
    const l = (elos.get(d) || []).filter((t) => agora - t < 1500);
    l.push(agora);
    elos.set(d, l);
    return l.length >= 3;
  };
  const stOrig = window.setTimeout;
  const ctOrig = window.clearTimeout;
  window.setTimeout = function (fn, ms, ...r) {
    if (typeof fn !== 'function') return stOrig.call(window, fn, ms, ...r);
    const d = Number(ms) || 0;
    const agora = Date.now();
    const id = stOrig.call(window, function () { q.timers.delete(id); disparou.set(d, Date.now()); return fn.apply(this, r); }, ms);
    if (d <= 1500 && !ehLaco(d, agora)) q.timers.set(id, agora + d);
    return id;
  };
  window.clearTimeout = function (id) { q.timers.delete(id); return ctOrig.call(window, id); };
}

function quieta() {
  const q = window.__quieto;
  if (!q) return '';
  const agora = Date.now();
  q.limpa(agora);
  const presa = [...q.pend.values()].find((p) => agora - p.t < 8000);
  if (presa) return presa.d;
  if (q.timers.size > 0) return 'timer ' + [...new Set([...q.timers.values()].map((t) => Math.round((t - agora) / 50) * 50))].join(',') + 'ms';
  if (q.quadros > 0) return 'quadro (requestAnimationFrame)';
  const an = document.getAnimations().find((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime));
  if (an) return 'animacao ' + (an.animationName || an.transitionProperty || '?') + ' em ' + q.descreve(an.effect?.target);
  const im = [...document.images].find((i) => i.src && !i.complete && i.loading !== 'lazy');
  return im ? 'imagem na pagina ' + im.src.replace(location.origin, '') : '';
}

/* ---------- NAVEGADOR ---------- */

const exe = acharNavegador();
if (!exe) { console.error('Nao achei Edge nem Chrome. Aponte um com NAVEGADOR=caminho.'); process.exit(2); }

export const nav = await chromium.launch({ executablePath: exe });

function ouve(p) {
  p.on('pageerror', (e) => erros.push('pageerror: ' + e.message + ' [' + secaoAtual + ']'));
  p.on('console', (m) => {
    const url = m.location()?.url || '';
    if (m.type() !== 'error') return;
    if (/403|507|409|503/.test(m.text()) || /\/(mapas\/)?eventos$/.test(url) || /EventSource/.test(m.text())) return;
    if (/400/.test(m.text()) && (url.endsWith('/api/admin/duas-etapas/confirmar') || url.endsWith('/divulgacao') || url.endsWith('/api/perfil'))) return;
    if (/401/.test(m.text()) && (url.endsWith('/api/login') || url.endsWith('/api/publico/duas-etapas'))) return;
    erros.push('console: ' + m.text() + (url ? ' ' + url.replace(/^https?:\/\/[^/]+/, '') : '') + ' [' + secaoAtual + ']');
  });
  p.on('dialog', (d) => d.accept());
}

export const GUIAS_MESTRE = ['m-campanha', 'm-sessoes', 'm-elenco', 'm-biblioteca', 'm-mesa', 'm-mapa', 'm-topo'];
export const GUIAS_JOGADOR = ['j-diario', 'j-descobertas', 'j-personagem', 'j-mapa', 'j-consulta', 'j-topo'];
const GUIAS = ['inicio-m', 'inicio-j', 'inicio-prologo', ...GUIAS_MESTRE, ...GUIAS_JOGADOR];

export async function novoContexto(o = {}) {
  const c = await nav.newContext({
    locale: o.locale ?? process.env.LOCALE ?? 'pt-BR',
    viewport: { width: o.largura ?? (+process.env.LARGURA || 1366), height: o.altura ?? (+process.env.ALTURA || 900) },
    hasTouch: !!o.toque,
  });
  await c.addInitScript(instrumenta);
  if (!o.guias) await c.addInitScript((ids) => { for (const id of ids) localStorage.setItem('grim_tour_guia-' + id + '_1', '1'); }, GUIAS);
  else if (!o.prologo) await c.addInitScript(() => { for (const u of [1, 2, 3, 4, 5]) localStorage.setItem('grim_tour_guia-inicio-prologo_' + u, '1'); });
  if (!o.novidades) await c.addInitScript((id) => { for (const u of [1, 2, 3, 4, 5]) localStorage.setItem('grim_tour_novidades-' + id + '_' + u, '1'); }, NOVIDADE);
  if (!o.marcas) await c.addInitScript((id) => {
    if (localStorage.getItem('grim_nov_marcas') !== null) return;
    const telas = ['home', 'sessoes', 'sessao', 'elenco', 'biblioteca', 'mesa', 'mapa', 'diario', 'descobertas', 'personagem', 'consulta', 'configuracoes'];
    const site = ['inicio', 'guias', 'novidades', 'sobre', 'privacidade', 'termos', 'login'];
    const vistos = [...telas.map((t) => 'c:' + t), ...site.map((t) => 'site:/' + t), 'campanhas', 'configuracoes', 'administracao'];
    localStorage.setItem('grim_nov_marcas', JSON.stringify({ nota: id, vistos }));
  }, NOVIDADE);
  if (!o.mundos) await c.addInitScript(() => localStorage.setItem('grim_mundo_visto', '1'));
  if (o.dia) await c.addInitScript((alvo) => {
    const Real = Date;
    const passo = Real.parse(alvo + 'T12:00:00') - Real.now();
    globalThis.Date = class extends Real {
      constructor(...a) { if (a.length) super(...a); else super(Real.now() + passo); }
      static now() { return Real.now() + passo; }
    };
  }, o.dia);
  if (o.visitante) await c.addCookies([{ name: 'VISITANTE', value: '1', url: B }]);
  if (!o.instalar) await c.addInitScript(() => { for (const u of [1, 2, 3, 4, 5]) localStorage.setItem('grim_tour_aviso-instalar_' + u, '1'); });
  if (!o.mundo) await c.addInitScript(() => { if (localStorage.getItem('grim_trilha_base') === null) localStorage.setItem('grim_trilha_base', '0'); });
  const p = await c.newPage();
  ouve(p);
  if (COBERTURA) {
    await p.coverage.startJSCoverage({ resetOnNavigation: false });
    medidas.add(p);
    const fecha = c.close.bind(c);
    c.close = async (...a) => { await recolhe(p, false); return fecha(...a); };
    for (const m of ['goto', 'reload']) {
      const original = p[m].bind(p);
      p[m] = async (...a) => { await recolhe(p, true); return original(...a); };
    }
  }
  return { ctx: c, pg: p };
}

export const { ctx, pg } = await novoContexto();

const ESPERA_FIXA = process.env.ESPERA === 'fixa';
const DIAG = process.env.ESPERA_DIAG ? new Map() : null;

export const pausa = (ms, p = pg) => p.waitForTimeout(ms);

export async function espera(ms, p = pg) {
  if (ESPERA_FIXA) return p.waitForTimeout(ms);
  const fim = Date.now() + ms;
  await p.waitForTimeout(Math.min(ms, 20));
  let seguidas = 0;
  let motivo = '';
  while (Date.now() < fim) {
    try { motivo = await p.evaluate(quieta); } catch { motivo = 'navegando'; } // NOSONAR
    seguidas = motivo ? 0 : seguidas + 1;
    if (seguidas >= 2) return;
    await p.waitForTimeout(Math.max(0, Math.min(15, fim - Date.now()))); // NOSONAR
  }
  if (DIAG && motivo) {
    const d = DIAG.get(motivo) || { n: 0, ms: 0 };
    d.n++;
    d.ms += ms;
    DIAG.set(motivo, d);
  }
}

/* ---------- AJUDANTES ---------- */

export async function foto(nome, p = pg) {
  if (FOTOS) await p.screenshot({ path: join(FOTOS, nome + '.png'), fullPage: false });
}

export async function arrastar(alca, alvo, lado = 'antes', p = pg) {
  const a = await alca.boundingBox();
  const b = await alvo.boundingBox();
  await p.mouse.move(a.x + Math.min(30, a.width / 2), a.y + a.height / 2);
  await p.mouse.down();
  await p.mouse.move(a.x + 40, a.y + a.height / 2 + 12, { steps: 3 });
  await p.mouse.move(b.x + (lado === 'antes' ? 8 : b.width - 8), lado === 'antes' ? b.y + 8 : b.y + b.height - 8, { steps: 10 });
  await p.mouse.up();
  await espera(450, p);
}

export const aba = async (rotulo, p = pg) => {
  await p.locator('nav.tabs .tab', { hasText: rotulo }).first().click();
  await espera(700, p);
};

export const guia = async (cid) => JSON.parse((await (await ctx.request.get(B + '/api/c/' + cid + '/guia')).json()).json);
export const mesa = async (cid) => JSON.parse((await (await ctx.request.get(B + '/api/c/' + cid + '/mesa')).json()).json);
export const zera = () => ctx.request.get(B + '/api/zerar');

export async function vaiPara(hash, p = pg) {
  await p.goto(B + '/' + hash);
  await espera(1500, p);
}

export async function fim() {
  if (COBERTURA) {
    for (const p of [...medidas]) await recolhe(p, false); // NOSONAR
    writeFileSync(COBERTURA, JSON.stringify([...coletas].map(([nome, cob]) => ({ nome, cob: Buffer.from(cob).toString('base64') }))));
  }
  await nav.close();
  if (DIAG) {
    console.log('\nesperas que foram ate o teto, por motivo:');
    for (const [m, d] of [...DIAG].sort((a, z) => z[1].ms - a[1].ms)) console.log('  ' + String(Math.round(d.ms / 1000)).padStart(4) + 's  ' + String(d.n).padStart(4) + 'x  ' + m);
  }
  console.log('\n================ [' + relogio() + (ESPERA_FIXA ? ', espera fixa' : '') + ']');
  console.log('falhas: ' + falhas.length + (falhas.length ? '\n - ' + falhas.join('\n - ') : ''));
  console.log('erros de pagina: ' + erros.length + (erros.length ? '\n - ' + erros.join('\n - ') : ''));
  process.exit(falhas.length || erros.length ? 1 : 0);
}
