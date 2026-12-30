import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const B = process.env.BASE || 'http://127.0.0.1:8099';
const TEMA = process.env.TEMA || 'sangue';
const FX = process.env.FX ?? '';

function acharNavegador() {
  if (process.env.NAVEGADOR) return process.env.NAVEGADOR;
  const pf = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  for (const d of pf) for (const f of [join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), join(d, 'Google', 'Chrome', 'Application', 'chrome.exe')]) if (existsSync(f)) return f;
  for (const d of pf) {
    const base = join(d, 'Microsoft', 'EdgeCore');
    if (!existsSync(base)) continue;
    for (const v of readdirSync(base).sort().reverse()) if (existsSync(join(base, v, 'msedge.exe'))) return join(base, v, 'msedge.exe');
  }
  return null;
}

const nav = await chromium.launch({ executablePath: acharNavegador() });
const ctx = await nav.newContext({ locale: 'pt-BR', viewport: { width: 1366, height: 900 } });
await ctx.addInitScript(([tema, fx]) => {
  for (const id of ['inicio-prologo', 'inicio-m', 'inicio-j', 'm-campanha', 'm-sessoes', 'm-elenco', 'm-biblioteca', 'm-mesa', 'm-mapa', 'm-topo']) localStorage.setItem('grim_tour_guia-' + id + '_1', '1');
  localStorage.setItem('grim_tema', tema);
  localStorage.setItem('grim_tema_c1', tema); localStorage.setItem('grim_tema_c3', tema);
  if (fx) localStorage.setItem('grim_fx', fx);
  globalThis.__lcp = 0;
  globalThis.__inp = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) globalThis.__inp.push(e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
}, [TEMA, FX]);
const pg = await ctx.newPage();
const erros = [];
pg.on('pageerror', (e) => erros.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error' && !/EventSource|eventos/.test(m.text())) erros.push(m.text()); });

async function quadros(ms, acao) {
  await pg.evaluate(() => {
    globalThis.__q = [];
    let ult = performance.now();
    const passo = (t) => { globalThis.__q.push(t - ult); ult = t; if (globalThis.__q.length < 100000) globalThis.__qid = requestAnimationFrame(passo); };
    globalThis.__qid = requestAnimationFrame(passo);
  });
  const fim = Date.now() + ms;
  if (acao) await acao(fim);
  else await pg.waitForTimeout(ms);
  const q = await pg.evaluate(() => { cancelAnimationFrame(globalThis.__qid); return globalThis.__q.slice(2); });
  const total = q.reduce((a, b) => a + b, 0);
  const ord = [...q].sort((a, b) => a - b);
  return { fps: Math.round((q.length / total) * 1000), p95ms: Math.round(ord[Math.floor(ord.length * 0.95)] ?? 0), lentos: q.filter((x) => x > 34).length };
}

const res = {};
await pg.goto(B + '/#/campanhas');
await pg.waitForTimeout(2500);
res.lcpLista = Math.round(await pg.evaluate(() => globalThis.__lcp));
await pg.goto(B + '/#/c/1');
await pg.waitForTimeout(2500);
res.lcpCampanha = Math.round(await pg.evaluate(() => globalThis.__lcp));
res.paradoCampanha = await quadros(3000);
res.rolandoCampanha = await quadros(3000, async (fim) => { while (Date.now() < fim) { await pg.mouse.wheel(0, 240); await pg.waitForTimeout(60); await pg.mouse.wheel(0, -200); await pg.waitForTimeout(60); } });
await pg.mouse.move(400, 400);
res.mouseCampanha = await quadros(2500, async (fim) => { let i = 0; while (Date.now() < fim) { await pg.mouse.move(200 + (i * 37) % 900, 250 + (i * 23) % 500, { steps: 4 }); i++; } });
for (const aba of ['sessoes', 'elenco', 'mesa', 'home']) {
  await pg.goto(B + '/#/c/1/' + aba).catch(() => undefined);
  await pg.waitForTimeout(700);
}
await pg.goto(B + '/#/c/1');
await pg.waitForTimeout(1200);
for (const l of await pg.locator('nav a, nav button').all().then((x) => x.slice(0, 6))) { await l.click({ timeout: 2000 }).catch(() => undefined); await pg.waitForTimeout(500); }
await pg.goto(B + '/#/c/3/mapa/31');
await pg.waitForTimeout(3500);
const cv = pg.locator('canvas').first();
if (await cv.count()) {
  const bx = await cv.boundingBox();
  const cx = bx.x + bx.width / 2;
  const cy = bx.y + bx.height / 2;
  res.paradoMapa = await quadros(3000);
  res.arrastandoMapa = await quadros(3000, async (fim) => {
    await pg.keyboard.down('Space');
    await pg.mouse.move(cx, cy);
    await pg.mouse.down({ button: 'middle' });
    let i = 0;
    while (Date.now() < fim) { await pg.mouse.move(cx + Math.sin(i / 5) * 200, cy + Math.cos(i / 7) * 120, { steps: 2 }); i++; }
    await pg.mouse.up({ button: 'middle' });
    await pg.keyboard.up('Space');
  });
}
const inp = await pg.evaluate(() => globalThis.__inp);
res.inpMaxMs = Math.round(Math.max(0, ...inp));
res.interacoesLentas = inp.length;
res.erros = erros;
console.log(JSON.stringify({ tema: TEMA, fx: FX || 'padrao', ...res }, null, 1));
await nav.close();
