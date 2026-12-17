import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ok, titulo, RAIZ } from '../harness.mjs';

function temas() {
  const ts = readFileSync(join(RAIZ, 'web', 'app', 'src', 'theme', 'themes.ts'), 'utf8');
  const marca = 'export const TEMAS: Record<string, Tema> = ';
  const ini = ts.indexOf(marca) + marca.length;
  const fim = ts.indexOf('\n}\n', ini) + 2;
  return JSON.parse(ts.slice(ini, fim));
}

const hex = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
const lum = (c) => {
  const a = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
};
const cr = (a, b) => { const x = lum(hex(a)); const y = lum(hex(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

export default async function areaQualidade() {
  titulo('qualidade de cor: contraste dos temas e nenhuma cor solta');
  const T = temas();
  const ruins = [];
  for (const [id, t] of Object.entries(T)) {
    const v = t.v;
    for (const k of ['fg', 'fg2', 'fg3', 'gold']) for (const f of ['bg', 'bg2', 'bg3', 'bg4']) if (cr(v[k], v[f]) < 4.5) ruins.push(id + ' ' + k + '/' + f + ' ' + cr(v[k], v[f]).toFixed(2));
    for (const k of ['blood2', 'ok']) for (const f of ['bg', 'bg2', 'bg3']) if (cr(v[k], v[f]) < 4.5) ruins.push(id + ' ' + k + '/' + f + ' ' + cr(v[k], v[f]).toFixed(2));
    if (cr(v['sobre-gold'], v.gold) < 4.5) ruins.push(id + ' sobre-gold');
    if (cr(v['sobre-blood'], v.blood) < 4.5) ruins.push(id + ' sobre-blood');
    for (const f of ['bg', 'bg2']) if (cr(v['campo-borda'], v[f]) < 3) ruins.push(id + ' campo-borda/' + f);
  }
  ok(Object.keys(T).length === 11, 'onze temas');
  ok(ruins.length === 0, 'texto 4,5:1 e borda de campo 3:1 nos ' + Object.keys(T).length + ' temas' + (ruins.length ? ': ' + ruins.join(', ') : ''));

  const pastaTemas = join(RAIZ, 'web', 'app', 'src', 'immersion', 'themes');
  const pastas = [join(RAIZ, 'web', 'app', 'src', 'styles'), join(RAIZ, 'web', 'site', 'css'), ...readdirSync(pastaTemas).map((t) => join(pastaTemas, t))];
  const soltas = [];
  for (const pasta of pastas) {
    const folhas = readdirSync(pasta).filter((x) => x.endsWith('.css') && (pasta.endsWith('styles') || x === 'site.css' || x === 'theme.css'));
    for (const f of folhas) {
      readFileSync(join(pasta, f), 'utf8').split('\n').forEach((l, i) => {
        const semDef = l.replaceAll(/--[a-z0-9-]+\s*:[^;]+;?/gi, '').replaceAll(/mask[^;]*/g, '').replaceAll(/url\("[^"]*"\)/g, '').replaceAll(/url\('[^']*'\)/g, '').replaceAll(/url\([^)]*\)/g, ''); // NOSONAR
        if (/rgba?\(|hsla?\(|#[0-9a-f]{3,8}\b/i.test(semDef)) soltas.push(pasta.split(/[\\/]/).pop() + '/' + f + ':' + (i + 1));
      });
    }
  }
  ok(soltas.length === 0, 'cor so por token nas folhas (fora de definicao de token e de mascara)' + (soltas.length ? ': ' + soltas.join(', ') : ''));

  const tsx = [];
  const anda = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) anda(join(d, e.name));
      else if (/\.(tsx?|css)$/.test(e.name)) tsx.push(join(d, e.name));
    }
  };
  anda(join(RAIZ, 'web', 'app', 'src'));
  const ad = [];
  for (const f of tsx) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/(?:id|className)="([^"]+)"/g)) {
      if (m[1].split(/\s+/).some((n) => /^(ad(?!d)|banner|sponsor|promo)/i.test(n))) ad.push(f.split(/[\\/]/).pop() + ': ' + m[1]);
    }
    for (const m of s.matchAll(/(?:^|[\s,{])[.#](ad(?!d)[a-z0-9-]*|banner[a-z0-9-]*|sponsor[a-z0-9-]*|promo[a-z0-9-]*)\b/gim)) {
      if (f.endsWith('.css')) ad.push(f.split(/[\\/]/).pop() + ': ' + m[1]);
    }
  }
  ok(ad.length === 0, 'nenhum id ou classe que o bloqueador de anuncio esconde' + (ad.length ? ': ' + ad.join(', ') : ''));
}
