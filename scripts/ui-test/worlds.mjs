/* ---------- A FOTO DE CADA MUNDO, PARA OS CARTOES DE ESCOLHER TEMA ---------- */

import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const DEST = process.env.DESTINO || join(AQUI, '..', '..', 'web', 'site', 'images', 'worlds');
const BASE = process.env.BASE || 'http://127.0.0.1:8099';
const [W, H, LARG, ALTO] = [1040, 650, 480, 300];
mkdirSync(DEST, { recursive: true });

/* tema: qual das passagens, em que ponto dela e quanto esperar antes */
const CENAS = {
  floresta: [0, 0.5], pergaminho: [2, 0.36], taverna: [0, 0.5], dragao: [0, 0.5], ouro: [0, 0.42], pirata: [0, 0.5],
  sangue: [1, 0.55], abismo: [0, 0.5], esqueleto: [0, 0.5], veu: [0, 0.5], luar: [1, 0.5], maldicao: [0, 0.5],
  noir: [1, 0.5], dossie: [0, 0.5], cinza: [0, 0.5], vapor: [1, 0.5], neon: [2, 0.5], alien: [0, 0.5], hacker: [0, 0.5],
  natal: [0, 0.5, 6500], halloween: [0, 0.5, 6500], anonovo: [0, 0.8], pascoa: [0, 0.4, 7000],
};

function navegador() {
  if (process.env.NAVEGADOR) return process.env.NAVEGADOR;
  const pf = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  for (const d of pf) {
    const b = join(d, 'Microsoft', 'EdgeCore'); if (!existsSync(b)) continue;
    for (const v of readdirSync(b).sort().reverse()) { const f = join(b, v, 'msedge.exe'); if (existsSync(f)) return f; }
  }
  for (const d of pf) for (const f of [join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'), join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe')]) if (existsSync(f)) return f;
  return undefined;
}

const br = await chromium.launch({ executablePath: navegador(), args: ['--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist'] });
const temas = (process.env.TEMAS || Object.keys(CENAS).join(',')).split(',');
const esquemas = (process.env.ESQUEMAS || 'escuro,claro').split(',');
const fila = temas.flatMap((t) => esquemas.map((e) => [t, e]));

async function foto(tema, esquema) {
  const [qual, em, antes = 3600] = CENAS[tema];
  const cx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await cx.addInitScript(([t, e]) => {
    for (const [k, v] of Object.entries({ grim_tema: t, grim_esquema: e, grim_fx: 'epico', grim_som: '0', grim_trilha_base: '0', grim_mundo_visto: '1' })) localStorage.setItem(k, v);
  }, [tema, esquema]);
  const pg = await cx.newPage();
  await pg.goto(BASE + '/campanhas#/configuracoes/sobre');
  await pg.waitForTimeout(antes);
  await pg.addStyleTag({ content: 'html{scrollbar-width:none}body *{visibility:hidden!important}.atmo,.atmo *,canvas[id^=amb]{visibility:visible!important}' });
  await pg.evaluate(([q, p]) => dispatchEvent(new CustomEvent('grim:passagem', { detail: { qual: q, em: p } })), [qual, em]);
  await pg.waitForTimeout(700);
  const png = (await pg.screenshot()).toString('base64');
  const webp = await pg.evaluate(async ([b64, w, h]) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    return cv.toDataURL('image/webp', 0.78).split(',')[1];
  }, [png, LARG, ALTO]);
  writeFileSync(join(DEST, tema + '-' + esquema + '.webp'), Buffer.from(webp, 'base64'));
  await cx.close();
}

await Promise.all([0, 1, 2].map(async () => { for (let x = fila.shift(); x; x = fila.shift()) await foto(...x).catch((e) => console.log(x.join(' '), String(e).slice(0, 160))); }));
await br.close();
