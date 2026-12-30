import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/* ---------- ONDE ---------- */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEMAS_TS = join(RAIZ, 'web', 'app', 'src', 'theme', 'themes.ts');
const PASTA = join(RAIZ, 'web', 'app', 'src', 'immersion', 'themes');

const PASTAS = {
  sangue: 'blood', abismo: 'abyss', floresta: 'forest', cinza: 'steel', neon: 'neon', pergaminho: 'parchment',
  taverna: 'tavern', dragao: 'dragon', ouro: 'gold', veu: 'veil', luar: 'moonlight', noir: 'noir',
  dossie: 'dossier', maldicao: 'curse', vapor: 'steampunk', alien: 'alien',
  pirata: 'pirate', hacker: 'hacker', esqueleto: 'skeleton', natal: 'christmas', halloween: 'halloween',
  anonovo: 'new-year', pascoa: 'easter',
};

/* ---------- PALETAS ---------- */

function paletas() {
  const s = readFileSync(TEMAS_TS, 'utf8');
  const lerBloco = (de) => {
    const ini = s.indexOf('{', de);
    let n = 0;
    for (let i = ini; i < s.length; i++) {
      if (s[i] === '{') n++;
      if (s[i] === '}' && --n === 0) return s.slice(ini, i + 1);
    }
    return '';
  };
  const cores = (bloco) => Object.fromEntries([...bloco.matchAll(/'?([a-z0-9-]+)'?: '(#[0-9a-f]{6})'/gi)].map((m) => [m[1], m[2]]));
  const r = {};
  for (const id of Object.keys(PASTAS)) {
    const i = s.indexOf('\n  ' + id + ': {');
    if (i < 0) continue;
    const tema = lerBloco(i);
    const v = cores(lerBloco(i + tema.indexOf('v: {')));
    const alt = cores(lerBloco(i + tema.indexOf('alt: {')));
    r[id] = { v, alt };
  }
  return r;
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mistura = (a, b, k) => '#' + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * k).toString(16).padStart(2, '0')).join('');

/* ---------- ACASO COM SEMENTE ---------- */

function semente(n) {
  let a = n >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ruidoCircular(r, periodo, oitavas) {
  const camadas = Array.from({ length: oitavas }, (_, o) => {
    const n = 4 * 2 ** o;
    return { n, v: Array.from({ length: n }, () => r() * 2 - 1), a: 0.5 ** o };
  });
  const soma = camadas.reduce((s, c) => s + c.a, 0);
  return (x) => {
    let s = 0;
    for (const c of camadas) {
      const u = ((x / periodo) % 1 + 1) % 1 * c.n;
      const i = Math.floor(u);
      const f = u - i;
      const k = f * f * (3 - 2 * f);
      s += c.a * (c.v[i % c.n] * (1 - k) + c.v[(i + 1) % c.n] * k);
    }
    return s / soma;
  };
}

const f1 = (x) => Math.round(x * 10) / 10;

/* ---------- MOLDURA ---------- */

const CANTOS = {
  losango: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.3'/><path d='M8 3.5L12.5 8L8 12.5L3.5 8Z' fill='${b}'/><path d='M8 5.6L10.4 8L8 10.4L5.6 8Z' fill='${a}'/>`,
  espinho: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.2'/><path d='M3 3L15 15' stroke='${b}' stroke-width='1'/><path d='M8 8L11 5.5M10.5 10.5L13 7.5M8 8L5.5 11M10.5 10.5L7.5 13' stroke='${b}' stroke-width='.7'/>`,
  ramo: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.2'/><path d='M3 3C9 6 12 10 13 17' stroke='${b}' stroke-width='.8'/><path d='M7.5 5.6C10 4 13 4.4 14.5 6C12.5 7.6 9.8 7.6 7.5 5.6Z' fill='${b}'/><path d='M11 10C13.6 9.2 16 10.2 17 12C14.8 13 12.4 12.4 11 10Z' fill='${b}'/>`,
  espiral: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.2'/><path d='M9 9m-4 0a4 4 0 1 1 8 0a3 3 0 1 1-6 0a2 2 0 1 1 4 0a1 1 0 1 1-2 0' stroke='${b}' stroke-width='.8'/>`,
  chanfro: (a, b) => `<path d='M30 3H12L3 12V30' stroke='${a}' stroke-width='1.2'/><path d='M15 6H26M6 15V26' stroke='${b}' stroke-width='.8'/><path d='M7 3L3 7' stroke='${b}' stroke-width='1.4'/>`,
  placa: (a, b) => `<path d='M30 3H9L3 9V30' stroke='${a}' stroke-width='1.500'/><path d='M4.500 21V10L10 4.500H21L17 8.500H12L8.500 12V17Z' fill='${b}' opacity='.45'/><circle cx='11' cy='11' r='2.300' fill='${b}'/><path d='M9.600 11.800L12.400 10.200' stroke='${a}' stroke-width='.8'/>`,
  filete: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M30 6.5H6.5V30' stroke='${a}' stroke-width='.6' opacity='.7'/><path d='M3 3C6 9 9 12 15 13' stroke='${b}' stroke-width='.7'/><circle cx='9.5' cy='9.5' r='1.3' fill='${b}'/>`,
  cravo: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.4'/><circle cx='9' cy='9' r='2.4' fill='${b}'/><circle cx='8.4' cy='8.4' r='.9' fill='${a}'/>`,
  rebite: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.4'/><path d='M30 6H6V30' stroke='${a}' stroke-width='.6' opacity='.6'/><circle cx='11' cy='11' r='2' fill='${b}'/><circle cx='22' cy='11' r='1.3' fill='${b}'/><circle cx='11' cy='22' r='1.3' fill='${b}'/>`,
  estrela: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M9.5 3.5L10.6 8.4L15.5 9.5L10.6 10.6L9.5 15.5L8.4 10.6L3.5 9.5L8.4 8.4Z' fill='${b}'/>`,
  degrau: (a, b) => `<path d='M30 3H10V6H6V10H3V30' stroke='${a}' stroke-width='1.2'/><path d='M30 7H14V10H10V14H7V30' stroke='${b}' stroke-width='.6' opacity='.7'/>`,
  cantoneira: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='.9'/><path d='M1.5 1.5H17L1.5 17Z' fill='${b}' opacity='.55'/>`,
  olho: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><circle cx='9.5' cy='9.5' r='3' stroke='${b}' stroke-width='.8'/><circle cx='9.5' cy='9.5' r='1' fill='${b}'/>`,
  celula: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><circle cx='9.5' cy='9.5' r='2.8' stroke='${b}' stroke-width='.8'/><circle cx='9.5' cy='9.5' r='.9' fill='${a}'/><circle cx='15.6' cy='7' r='1.5' stroke='${b}' stroke-width='.7'/><circle cx='7' cy='15.6' r='1' fill='${b}'/>`,
  ancora: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.2'/><g transform='rotate(-45 11 11)'><path d='M11 6V17.500M8.500 9H13.500M6.500 13.500C7 16.500 9 17.800 11 17.800S15 16.500 15.500 13.500' stroke='${b}' stroke-width='1.1'/><circle cx='11' cy='4.600' r='1.400' stroke='${b}' stroke-width='.9'/></g>`,
  terminal: (a, b) => `<path d='M30 3H16M3 16V30' stroke='${a}' stroke-width='1.1'/><path d='M3 12V3H12' stroke='${b}' stroke-width='2'/><path d='M8 8L11 10.500L8 13M13 13H17' stroke='${b}' stroke-width='1'/>`,
  femur: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1'/><path d='M8 8L16 16' stroke='${b}' stroke-width='2.200'/><path d='M8.600 5.400a1.900 1.900 0 0 0-1.400 1.800a1.900 1.900 0 0 0-1.800 1.400a1.900 1.900 0 1 0 2.800 1.600M15.400 18.600a1.900 1.900 0 0 0 1.400-1.800a1.900 1.900 0 0 0 1.800-1.400a1.900 1.900 0 1 0-2.800-1.600' stroke='${b}' stroke-width='1.200'/>`,
  azevinho: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.2'/><path d='M8 8C10 5 13 7 14 5C16 7 19 5 21 7C18 9 17 11 14 10C12 12 9 11 8 8ZM8 8C5 10 7 13 5 14C7 16 5 19 7 21C9 18 11 17 10 14C12 12 11 9 8 8Z' stroke='${a}' stroke-width='.8'/><circle cx='7' cy='7' r='2' fill='${b}'/><circle cx='11' cy='6' r='1.500' fill='${b}'/><circle cx='6' cy='11' r='1.500' fill='${b}'/>`,
  teia: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M3 3L21 21M3 3L25 12M3 3L12 25' stroke='${b}' stroke-width='.6'/><path d='M10 3Q9.500 5 9.300 5.600Q8.500 7.500 7.600 7.600Q7.500 8.500 5.600 9.300Q5 9.500 3 10M17 3Q16 7 15.600 8.200Q13 11.500 12.600 12.600Q11.500 13 8.200 15.600Q7 16 3 17M24 3Q23 9 21.900 10.700Q18 15 17.700 17.700Q15 18 10.700 21.900Q9 23 3 24' stroke='${b}' stroke-width='.6'/>`,
  fogos: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M10 4.500V7.500M10 12.500V15.500M4.500 10H7.500M12.500 10H15.500M6.100 6.100L8.200 8.200M11.800 11.800L13.900 13.900M13.900 6.100L11.800 8.200M8.200 11.800L6.100 13.900' stroke='${b}' stroke-width='.9'/><circle cx='10' cy='10' r='.9' fill='${a}'/><circle cx='18.500' cy='7' r='.7' fill='${b}'/><circle cx='7' cy='18.500' r='.7' fill='${b}'/>`,
  flor: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M3 22C7 21 10 18 10 14M22 3C21 7 18 10 14 10' stroke='${a}' stroke-width='.7'/><path d='M9 9m0-1.200a2.200 2.200 0 1 1 2.100 1.500a2.200 2.200 0 1 1-.9 2.700a2.200 2.200 0 1 1-3.500 .1a2.200 2.200 0 1 1 .2-3.100a2.200 2.200 0 1 1 2.100-1.200' stroke='${b}' stroke-width='.8'/><circle cx='9.300' cy='9.600' r='1.300' fill='${b}'/>`,
  runa: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M10 4L16 10L10 16L4 10Z' stroke='${b}' stroke-width='.8'/><path d='M10 7V13M8 9L12 11' stroke='${b}' stroke-width='.7'/>`,
};

const ESTILO_MOLDURA = {
  dragao: ['losango', false], ouro: ['losango', true], sangue: ['espinho', false], floresta: ['ramo', false],
  abismo: ['espiral', false], cinza: ['placa', false], neon: ['chanfro', false], pergaminho: ['filete', true],
  taverna: ['cravo', false], vapor: ['rebite', true], luar: ['estrela', false], noir: ['degrau', false],
  dossie: ['cantoneira', false], veu: ['olho', false], maldicao: ['runa', false], alien: ['celula', false],
  pirata: ['ancora', true], hacker: ['terminal', false], esqueleto: ['femur', false], natal: ['azevinho', true],
  halloween: ['teia', false], anonovo: ['fogos', true], pascoa: ['flor', false],
};

function moldura(id, p) {
  const [canto, duplo] = ESTILO_MOLDURA[id];
  const borda = mistura(p.line2, p.gold, 0.45);
  const destaque = id === 'neon' ? p.gold2 : p.gold;
  const segundo = ['sangue', 'neon', 'maldicao', 'veu', 'abismo', 'floresta', 'dossie', 'alien', 'natal', 'halloween', 'anonovo', 'pascoa'].includes(id) ? p.blood2 : mistura(p.gold, p.fg, 0.2);
  const c = CANTOS[canto](destaque, segundo);
  const aresta = `<path d='M0 3H30' stroke='${borda}' stroke-width='1.1'/>` + (duplo ? `<path d='M0 6.5H30' stroke='${borda}' stroke-width='.6' opacity='.7'/>` : '');
  const g = (t, conteudo) => `<g transform='${t}'>${conteudo}</g>`;
  const corpo = [
    g('', c), g('translate(90 0) scale(-1 1)', c), g('translate(0 90) scale(1 -1)', c), g('translate(90 90) scale(-1 -1)', c),
    g('translate(30 0)', aresta), g('translate(30 90) scale(1 -1)', aresta),
    g('translate(0 30) rotate(90) scale(1 -1)', aresta), g('translate(90 30) rotate(90)', aresta),
  ].join('');
  return `<svg xmlns='http://www.w3.org/2000/svg' width='90' height='90' viewBox='0 0 90 90' fill='none' stroke-linecap='round' stroke-linejoin='round'>${corpo}</svg>`;
}

/* ---------- FRISO DO TOPO ---------- */

const FRISOS = {
  pontos: `<path d='M0 1.5H40' stroke='black' stroke-width='.9'/><path d='M20 0L22 1.5L20 3L18 1.5Z' fill='black'/>`,
  linha: `<path d='M0 1.5H40' stroke='black' stroke-width='1'/>`,
  tique: `<path d='M0 1.5H40' stroke='black' stroke-width='.8'/><path d='M0 1.5V4.5M20 1.5V3' stroke='black' stroke-width='.8'/>`,
  solda: `<path d='M0 1.200H40' stroke='black' stroke-width='.7'/><path d='${Array.from({ length: 10 }, (_, i) => `M${i * 4 + 0.6} 3.400q1.400-2.200 2.800 0`).join('')}' stroke='black' stroke-width='.9'/>`,
  traco: `<path d='M2 1.5H18M22 1.5H38' stroke='black' stroke-width='1'/>`,
  esporo: `<path d='M0 1.5H16M24 1.5H40' stroke='black' stroke-width='.8'/><circle cx='20' cy='1.5' r='1.4' fill='none' stroke='black' stroke-width='.7'/><circle cx='20' cy='1.5' r='.5' fill='black'/>`,
  duplo: `<path d='M0 1H40' stroke='black' stroke-width='.8'/><path d='M0 3.5H40' stroke='black' stroke-width='.5'/>`,
  corda: `<path d='M0 3C3.300 3 6.700 .8 10 .8S16.700 3 20 3 26.700 .8 30 .8 36.700 3 40 3M0 .8C3.300 .8 6.700 3 10 3S16.700 .8 20 .8 26.700 3 30 3 36.700 .8 40 .8' stroke='black' stroke-width='.8'/>`,
  bits: `<path d='M0 1.500H6M8 1.500H10M12 1.500H20M23 1.500H25M27 1.500H29M31 1.500H40' stroke='black' stroke-width='1.400'/>`,
  ossinho: `<path d='M0 1.500H12M28 1.500H40' stroke='black' stroke-width='.8'/><path d='M15 1.800H25' stroke='black' stroke-width='1.200'/><path d='M14.500 .8a1 1 0 1 0 0 2M25.500 .8a1 1 0 1 1 0 2' stroke='black' stroke-width='.9'/>`,
  luzinhas: `<path d='M0 1Q10 3.500 20 1T40 1' stroke='black' stroke-width='.6'/><circle cx='10' cy='3.600' r='1.500' fill='black'/><circle cx='30' cy='1.600' r='1.500' fill='black'/>`,
  dente: `<path d='M0 1H40' stroke='black' stroke-width='.9'/><path d='M5 1L7 4.500L9 1M31 1L33 4.500L35 1' fill='black'/>`,
  onda: `<path d='M0 2C3.300 2 3.300 .8 6.700 .8S10 3.200 13.300 3.200 16.700 .8 20 .8 23.300 3.200 26.700 3.200 30 .8 33.300 .8 36.700 2 40 2' stroke='black' stroke-width='.9'/>`,
};
const FRISO_DO_TEMA = {
  dragao: 'pontos', ouro: 'pontos', taverna: 'pontos', floresta: 'pontos', pergaminho: 'duplo', vapor: 'tique',
  sangue: 'linha', maldicao: 'linha', veu: 'linha', abismo: 'linha', luar: 'linha', noir: 'duplo',
  dossie: 'traco', cinza: 'solda', neon: 'traco', alien: 'esporo',
  pirata: 'corda', hacker: 'bits', esqueleto: 'ossinho', natal: 'luzinhas', halloween: 'dente', anonovo: 'pontos', pascoa: 'onda',
};
const friso = (id) => `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='8' viewBox='0 0 40 8' fill='none'>${FRISOS[FRISO_DO_TEMA[id]]}</svg>`;

/* ---------- SILHUETAS ---------- */

const L = 1200;
const H = 200;

function crista(r, base, amp, oitavas, passo = 4, forma = (v) => v) {
  const n = ruidoCircular(r, L, oitavas);
  const pts = [];
  for (let x = 0; x <= L; x += passo) pts.push([x, base - forma(n(x)) * amp]);
  return pts;
}
const contorno = (pts) => `M0 ${H}` + pts.map(([x, y]) => `L${f1(x)} ${f1(y)}`).join('') + `L${L} ${H}Z`;
const emX = (pts, x) => {
  const i = Math.min(pts.length - 2, Math.max(0, Math.floor(x / (pts[1][0] - pts[0][0]))));
  const [x0, y0] = pts[i];
  const [x1, y1] = pts[i + 1];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
};
const repete = (x, larg, fn) => [fn(x), x + larg > L ? fn(x - L) : '', x < larg ? fn(x + L) : ''].join('');

function pinheiro(x, chao, alt, larg, r) {
  const n = 5 + Math.floor(r() * 3);
  let d = `M${f1(x)} ${f1(chao - alt)}`;
  const dir = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const y = chao - alt + alt * t * 0.92;
    const w = larg * (0.18 + 0.82 * t) * (0.85 + r() * 0.3);
    dir.push([x + w, y], [x + w * 0.42, y - alt * 0.035]);
  }
  for (const [px, py] of dir) d += `L${f1(px)} ${f1(py)}`;
  d += `L${f1(x + larg * 0.08)} ${f1(chao)}L${f1(x - larg * 0.08)} ${f1(chao)}`;
  for (const [px, py] of dir.reverse()) d += `L${f1(2 * x - px)} ${f1(py)}`;
  return d + 'Z';
}

function galhos(x, y, ang, comp, esp, nivel, r, out) {
  const x2 = x + Math.sin(ang) * comp;
  const y2 = y - Math.cos(ang) * comp;
  const cx = (x + x2) / 2 + (r() - 0.5) * comp * 0.3;
  const cy = (y + y2) / 2;
  out.push(`<path d='M${f1(x)} ${f1(y)}Q${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)}' stroke-width='${f1(Math.max(0.6, esp))}'/>`);
  if (nivel <= 0) return;
  const filhos = 2 + (r() < 0.35 ? 1 : 0);
  for (let i = 0; i < filhos; i++) galhos(x2, y2, ang + (r() - 0.5) * 1.3, comp * (0.62 + r() * 0.15), esp * 0.62, nivel - 1, r, out);
}

function predio(x, chao, larg, alt, r, estilo) {
  let d = `M${f1(x)} ${chao}V${f1(chao - alt)}`;
  if (estilo === 'torre' && r() < 0.5) {
    const s = larg * 0.18;
    d += `H${f1(x + s)}V${f1(chao - alt - alt * 0.12)}H${f1(x + larg - s)}V${f1(chao - alt)}`;
  }
  if (estilo === 'gotico') d += `L${f1(x + larg / 2)} ${f1(chao - alt - larg * (0.8 + r() * 0.8))}`;
  if (estilo === 'telhado') {
    d += `L${f1(x + larg / 2)} ${f1(chao - alt - larg * 0.45)}`;
  }
  d += `L${f1(x + larg)} ${f1(chao - alt)}V${chao}Z`;
  let extra = '';
  if ((estilo === 'torre' || estilo === 'cyber') && r() < 0.45) {
    const ax = x + larg * (0.3 + r() * 0.4);
    extra += `M${f1(ax)} ${f1(chao - alt)}V${f1(chao - alt - 12 - r() * 26)}H${f1(ax + 1.4)}V${f1(chao - alt)}Z`;
  }
  if (estilo === 'telhado' && r() < 0.6) {
    const cx = x + larg * (0.15 + r() * 0.2);
    extra += `M${f1(cx)} ${f1(chao - alt - larg * 0.1)}V${f1(chao - alt - larg * 0.5)}H${f1(cx + 5)}V${f1(chao - alt - larg * 0.18)}Z`;
  }
  if (estilo === 'fabrica') {
    const cx = x + larg * (0.2 + r() * 0.5);
    extra += `M${f1(cx)} ${f1(chao - alt)}V${f1(chao - alt - 30 - r() * 50)}H${f1(cx + 7)}V${f1(chao - alt)}Z`;
  }
  return d + extra;
}

function cidade(r, estilo, base, altMin, altMax, largMin, largMax) {
  let d = '';
  let x = 0;
  while (x < L) {
    const larg = largMin + r() * (largMax - largMin);
    const w = Math.min(larg, L - x);
    if (w < 8) break;
    const alt = altMin + r() ** 1.6 * (altMax - altMin);
    d += predio(x, base, w, alt, r, estilo);
    x += w + (r() < 0.2 ? r() * 6 : 0);
  }
  return d;
}

const CENAS = {
  dragao(r) {
    const longe = crista(r, 120, 60, 6, 4, (v) => 1 - Math.abs(v) * 1.6);
    const perto = crista(r, 165, 40, 5, 4, (v) => v);
    return `<path d='${contorno(longe)}' opacity='.55'/><path d='${contorno(perto)}'/>`;
  },
  sangue(r) {
    const chao = 168;
    return `<path d='${contorno(crista(r, 150, 22, 5))}' opacity='.45'/><path d='${cidade(r, 'gotico', chao, 10, 70, 18, 46)}M0 ${H}V${chao}H${L}V${H}Z'/>`;
  },
  floresta(r) {
    const chao = crista(r, 182, 14, 4);
    const fundo = crista(r, 150, 26, 5);
    let arv = '';
    let longe = '';
    for (let x = 4; x < L; x += 9 + r() * 14) longe += repete(x, 30, (px) => pinheiro(px, emX(fundo, ((px % L) + L) % L) + 6, 34 + r() * 30, 9 + r() * 6, r));
    for (let x = 6; x < L; x += 14 + r() * 22) arv += repete(x, 40, (px) => pinheiro(px, emX(chao, ((px % L) + L) % L) + 4, 60 + r() * 70, 14 + r() * 10, r));
    return `<path d='${longe}${contorno(fundo)}' opacity='.5'/><path d='${arv}${contorno(chao)}'/>`;
  },
  abismo(r) {
    const leito = crista(r, 178, 16, 5);
    let algas = '';
    for (let x = 10; x < L; x += 18 + r() * 40) {
      const alt = 40 + r() * 90;
      const y0 = emX(leito, x) + 4;
      const fase = r() * 6;
      let d = `M${f1(x)} ${f1(y0)}`;
      const volta = [];
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        const dx = Math.sin(t * 5 + fase) * 6 * t;
        d += `L${f1(x + dx + 2.2 * (1 - t))} ${f1(y0 - alt * t)}`;
        volta.unshift(`L${f1(x + dx - 2.2 * (1 - t))} ${f1(y0 - alt * t)}`);
      }
      algas += d + volta.join('') + 'Z';
    }
    return `<path d='${algas}' opacity='.8'/><path d='${contorno(leito)}'/>`;
  },
  cinza(r) {
    const longe = cidade(r, 'fabrica', H, 26, 80, 50, 130);
    const chao = 184;
    const bigorna = (x, k) => {
      const p = (dx, dy) => `${f1(x + dx * k)} ${f1(chao - dy * k)}`;
      return `M${p(-13, 0)}V${f1(chao - 20 * k)}H${f1(x + 13 * k)}V${chao}ZM${p(-15, 20)}L${p(-8, 24)}L${p(-6, 33)}Q${p(-14, 37)} ${p(-34, 42)}Q${p(-20, 45)} ${p(-14, 45)}H${f1(x + 22 * k)}V${f1(chao - 38 * k)}L${p(8, 34)}L${p(9, 24)}L${p(16, 20)}Z`;
    };
    const fornalha = (x, k) => {
      const p = (dx, dy) => `${f1(x + dx * k)} ${f1(chao - dy * k)}`;
      return `M${p(-44, 0)}L${p(-40, 58)}L${p(-16, 86)}L${p(-14, 150)}H${f1(x + 14 * k)}L${p(16, 86)}L${p(40, 58)}L${p(44, 0)}H${f1(x + 20 * k)}V${f1(chao - 22 * k)}Q${p(18, 42)} ${p(0, 42)}T${p(-20, 22)}V${chao}Z`;
    };
    const guindaste = (x, h, braco) =>
      `M${x} ${chao}V${chao - h}h7v${h}ZM${x - 14} ${chao - h - 6}H${x + braco}v6H${x - 14}ZM${x + 7} ${chao - h + 34}L${x + 46} ${chao - h}h7L${x + 7} ${chao - h + 42}Z`;
    const gancho = (x, topo, h) => {
      let d = '';
      for (let y = topo; y < topo + h; y += 7) d += `M${x} ${y}v5`;
      return `<path d='${d}M${x} ${topo + h}v6a6 6 0 1 1-7 6' fill='none' stroke='black' stroke-width='2.400'/>`;
    };
    const cadinho = (x, y) => `M${x - 22} ${y}H${x + 22}L${x + 16} ${y + 32}Q${x} ${y + 38} ${x - 16} ${y + 32}ZM${x - 20} ${y}L${x} ${y - 24}L${x + 20} ${y}H${x + 16}L${x} ${y - 19}L${x - 16} ${y}Z`;
    return (
      `<path d='${longe}' opacity='.45'/><path d='M0 200V${chao}H1200V200Z${fornalha(150, 1)}${bigorna(330, 1)}${guindaste(470, 128, 170)}${cadinho(600, 104)}${bigorna(760, 0.8)}${fornalha(930, 0.82)}${guindaste(1050, 108, 120)}${bigorna(1020, 0.7)}' fill-rule='evenodd'/>` +
      gancho(600, 56, 21) + gancho(1140, 76, 28)
    );
  },
  neon(r) {
    return `<path d='${cidade(r, 'cyber', H, 40, 150, 16, 50)}' opacity='.5'/><path d='${cidade(r, 'cyber', H, 20, 80, 22, 60)}'/>`;
  },
  pergaminho(r) {
    const longe = crista(r, 140, 30, 4, 6);
    const perto = crista(r, 172, 18, 4, 6);
    const cx = 760;
    const y = emX(longe, cx);
    const castelo = `M${cx} ${f1(y + 4)}V${f1(y - 26)}H${cx + 4}V${f1(y - 30)}H${cx + 7}V${f1(y - 26)}H${cx + 14}V${f1(y - 40)}L${cx + 18} ${f1(y - 50)}L${cx + 22} ${f1(y - 40)}V${f1(y - 26)}H${cx + 30}V${f1(y - 30)}H${cx + 33}V${f1(y - 26)}H${cx + 37}V${f1(y + 4)}Z`;
    return `<path d='${contorno(longe)}${castelo}' opacity='.45'/><path d='${contorno(perto)}'/>`;
  },
  taverna(r) {
    return `<path d='${contorno(crista(r, 140, 24, 4))}' opacity='.4'/><path d='${cidade(r, 'telhado', H, 24, 56, 34, 70)}'/>`;
  },
  ouro(r) {
    const n1 = ruidoCircular(r, L, 3);
    const n2 = ruidoCircular(r, L / 30, 2);
    const pts = [];
    for (let x = 0; x <= L; x += 3) pts.push([x, 165 - (n1(x) * 0.5 + 0.5) * 55 - Math.abs(n2(x)) * 3]);
    return `<path d='${contorno(crista(r, 150, 30, 3))}' opacity='.45'/><path d='${contorno(pts)}'/>`;
  },
  veu(r) {
    const chao = crista(r, 176, 18, 5);
    const out = [];
    for (let x = 30; x < L - 30; x += 90 + r() * 160) galhos(x, emX(chao, x) + 3, (r() - 0.5) * 0.2, 34 + r() * 26, 5, 4, r, out);
    return `<path d='${contorno(crista(r, 140, 30, 5))}' opacity='.4'/><g stroke='black' fill='none' stroke-linecap='round'>${out.join('')}</g><path d='${contorno(chao)}'/>`;
  },
  luar(r) {
    const longe = crista(r, 120, 50, 6, 4, (v) => v + 0.3 * (1 - Math.abs(v)));
    const perto = crista(r, 168, 30, 5);
    return `<path d='${contorno(longe)}' opacity='.45'/><path d='${contorno(perto)}'/>`;
  },
  noir(r) {
    let caixas = '';
    for (let x = 60; x < L; x += 180 + r() * 220) caixas += `M${f1(x)} 120h18v-22l-9-6l-9 6Z`;
    return `<path d='${cidade(r, 'torre', H, 40, 120, 30, 80)}' opacity='.5'/><path d='${cidade(r, 'torre', H, 30, 80, 40, 90)}${caixas}'/>`;
  },
  dossie(r) {
    return `<path d='${cidade(r, 'telhado', H, 20, 50, 30, 60)}' opacity='.45'/><path d='${cidade(r, 'torre', H, 10, 40, 40, 80)}'/>`;
  },
  maldicao(r) {
    const chao = crista(r, 178, 16, 5);
    const out = [];
    for (let x = 20; x < L - 20; x += 50 + r() * 90) galhos(x, emX(chao, x) + 3, (r() - 0.5) * 0.35, 30 + r() * 30, 6, 5, r, out);
    return `<g stroke='black' fill='none' stroke-linecap='round'>${out.join('')}</g><path d='${contorno(chao)}'/>`;
  },
  alien(r) {
    const chao = crista(r, 182, 12, 5);
    const fundo = crista(r, 150, 30, 5);
    let longe = '';
    for (let x = 30; x < L; x += 80 + r() * 130) {
      const w = 22 + r() * 36;
      const alt = 40 + r() * 75;
      const y = emX(fundo, x) + 6;
      longe += `M${f1(x - w * 0.35)} ${f1(y)}C${f1(x - w * 0.62)} ${f1(y - alt * 0.45)} ${f1(x - w * 0.18)} ${f1(y - alt * 0.78)} ${f1(x)} ${f1(y - alt)}C${f1(x + w * 0.18)} ${f1(y - alt * 0.78)} ${f1(x + w * 0.62)} ${f1(y - alt * 0.45)} ${f1(x + w * 0.35)} ${f1(y)}Z`;
    }
    const capsula = (cx, cy, rx, ry) => `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(2 * rx)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-2 * rx)} 0Z`;
    let talos = '';
    for (let x = 12; x < L; x += 22 + r() * 46) {
      const alt = 26 + r() ** 1.4 * 96;
      const dx = (r() - 0.5) * alt * 0.35;
      const e = 1 + alt / 70;
      const rx = 2.4 + r() * 3.6;
      const lado = r() < 0.4 ? (r() < 0.5 ? -1 : 1) : 0;
      const yb = emX(chao, x) + 4;
      talos += repete(x, 40, (px) => {
        const topo = yb - alt;
        const tx = px + dx;
        let d = `M${f1(px - e)} ${f1(yb)}Q${f1(px + dx * 0.15 - e * 0.8)} ${f1(yb - alt * 0.6)} ${f1(tx - 0.5)} ${f1(topo)}L${f1(tx + 0.5)} ${f1(topo)}Q${f1(px + dx * 0.15 + e * 0.8)} ${f1(yb - alt * 0.6)} ${f1(px + e)} ${f1(yb)}Z`;
        d += capsula(tx, topo - rx * 1.1, rx, rx * 1.35);
        if (lado) d += capsula(px + dx * 0.55 + lado * rx * 1.2, yb - alt * 0.55, rx * 0.5, rx * 0.65);
        return d;
      });
    }
    return `<path d='${longe}${contorno(fundo)}' opacity='.5'/><path d='${talos}${contorno(chao)}'/>`;
  },
  vapor(r) {
    return `<path d='${cidade(r, 'fabrica', H, 30, 90, 40, 110)}' opacity='.5'/><path d='${cidade(r, 'fabrica', H, 20, 60, 50, 120)}'/>`;
  },
};

const lapide = (x, y, w, h) => `M${f1(x)} ${f1(y)}V${f1(y - h + w / 2)}a${f1(w / 2)} ${f1(w / 2)} 0 0 1 ${f1(w)} 0V${f1(y)}Z`;
const cruz = (x, y, h) => `M${f1(x)} ${f1(y)}v${f1(-h)}h3v${f1(h)}ZM${f1(x - h * 0.2)} ${f1(y - h * 0.72)}h${f1(h * 0.4 + 3)}v3h${f1(-h * 0.4 - 3)}Z`;
const cerca = (de, ate, y, h, passo) => {
  let d = `M${de} ${f1(y - h * 0.35)}H${ate}v2H${de}ZM${de} ${f1(y - h * 0.75)}H${ate}v2H${de}Z`;
  for (let x = de; x <= ate; x += passo) d += `M${f1(x)} ${f1(y)}V${f1(y - h)}l1.2-4l1.2 4V${f1(y)}Z`;
  return d;
};

Object.assign(CENAS, {
  pirata(r) {
    const longe = crista(r, 158, 10, 4, 6);
    const perto = [];
    for (let x = 0; x <= L; x += 5) perto.push([x, 182 - Math.abs(Math.sin((x / L) * Math.PI * 14)) ** 1.6 * 9]);
    const ilha = 'M860 166Q900 138 950 140T1060 166Z';
    const folha = (x, y, a, c) => {
      const fx = x + Math.cos(a) * c;
      const fy = y + Math.sin(a) * c + c * 0.35;
      return `M${f1(x)} ${f1(y)}Q${f1(x + Math.cos(a) * c * 0.5)} ${f1(y + Math.sin(a) * c * 0.9 - 6)} ${f1(fx)} ${f1(fy)}Q${f1(x + Math.cos(a) * c * 0.45)} ${f1(y + Math.sin(a) * c * 0.6 + 1)} ${f1(x)} ${f1(y)}Z`;
    };
    const palmeira = (x, y, alt, inc) => {
      const tx = x + inc;
      const ty = y - alt;
      let d = `M${x - 2} ${y}Q${f1(x + inc * 0.1)} ${f1(y - alt * 0.6)} ${f1(tx)} ${f1(ty)}L${f1(tx + 2.4)} ${f1(ty)}Q${f1(x + inc * 0.1 + 4)} ${f1(y - alt * 0.6)} ${x + 3} ${y}Z`;
      for (const a of [-2.9, -2.35, -1.7, -1.1, -0.55, 0]) d += folha(tx + 1, ty, a, 24 + r() * 8);
      return d;
    };
    const navio =
      'M296 150L312 172H392Q412 170 420 142L398 150ZM328 150V70h2.500V150ZM358 150V52h2.500V150ZM388 150V80h2.500V150ZM414 146L440 126l1 1.500L416 149ZM318 82Q334 90 318 106Q330 112 344 106Q350 94 344 82Q330 87 318 82ZM314 110Q332 122 314 142Q330 147 346 142Q353 126 346 110Q330 115 314 110ZM347 62Q364 72 347 90Q360 95 375 90Q382 76 375 62Q360 67 347 62ZM344 94Q364 108 344 134Q362 140 378 134Q386 114 378 94Q362 100 344 94ZM379 90Q392 98 379 112Q390 116 400 112Q406 100 400 90Q390 94 379 90ZM377 116Q394 126 377 142Q390 146 403 142Q409 128 403 116Q390 120 377 116Z';
    return `<path d='${contorno(longe)}' opacity='.5'/><path d='${navio}${ilha}${palmeira(930, 144, 66, 16)}${palmeira(958, 144, 50, -14)}' opacity='.75'/><path d='${contorno(perto)}'/>`;
  },
  hacker(r) {
    const bloco = (passo, lado, min, max) => {
      let d = '';
      for (let x = 2; x < L; x += passo) {
        const n = Math.floor(min + r() ** 1.8 * (max - min));
        for (let i = 0; i < n; i++) {
          if (i > n * 0.55 && r() < 0.4) continue;
          const w = r() < 0.25 ? lado * 0.45 : lado;
          d += `M${f1(x)} ${f1(H - (i + 1) * (lado + 2))}h${f1(w)}v${lado}h${f1(-w)}Z`;
        }
      }
      return d;
    };
    return `<path d='${bloco(14, 7, 3, 17)}' opacity='.4'/><path d='${bloco(20, 10, 1, 8)}' opacity='.85'/>`;
  },
  esqueleto(r) {
    const topo = crista(r, 96, 10, 6, 6);
    let nichos = '';
    let costelas = '';
    const n = 10;
    const passo = L / n;
    for (let i = 0; i < n; i++) {
      const cx = passo * (i + 0.5);
      nichos += `M${f1(cx - 36)} ${H}V146Q${f1(cx - 36)} 112 ${f1(cx)} 104Q${f1(cx + 36)} 112 ${f1(cx + 36)} 146V${H}Z`;
      if (i % 2) costelas += lapide(cx - 14, 200, 28, 52) + cruz(cx + 20, 200, 34 + r() * 12);
      else for (let k = 0; k < 9; k++) {
        const x = cx - 28 + (k % 5) * 14 + (k > 4 ? 7 : 0);
        const y = k > 4 ? 182 : 194;
        costelas += `M${f1(x - 6)} ${y}a6 6 0 1 1 12 0v3h-2v4h-8v-4h-2ZM${f1(x - 4)} ${y}a1.600 1.600 0 1 0 3.200 0a1.600 1.600 0 1 0-3.200 0ZM${f1(x + 0.8)} ${y}a1.600 1.600 0 1 0 3.200 0a1.600 1.600 0 1 0-3.200 0Z`;
      }
    }
    return `<path fill-rule='evenodd' d='${contorno(topo)}${nichos}' opacity='.6'/><path fill-rule='evenodd' d='${costelas}'/><path d='M0 196H${L}V${H}H0Z'/>`;
  },
  natal(r) {
    const fundo = crista(r, 150, 18, 3);
    const chao = crista(r, 186, 8, 3);
    let longe = '';
    let arv = '';
    for (let x = 4; x < L; x += 14 + r() * 22) longe += repete(x, 30, (px) => pinheiro(px, emX(fundo, ((px % L) + L) % L) + 6, 30 + r() * 34, 10 + r() * 6, r));
    for (let x = 20; x < L; x += 60 + r() * 70) arv += repete(x, 40, (px) => pinheiro(px, emX(chao, ((px % L) + L) % L) + 4, 60 + r() * 60, 18 + r() * 9, r));
    const casa = (x, w, h) => {
      const y = emX(chao, x) + 6;
      return `M${x} ${f1(y)}V${f1(y - h)}L${x - 7} ${f1(y - h + 2)}L${f1(x + w / 2)} ${f1(y - h - w * 0.52)}L${x + w + 7} ${f1(y - h + 2)}L${x + w} ${f1(y - h)}V${f1(y)}ZM${f1(x + w * 0.7)} ${f1(y - h - 6)}V${f1(y - h - w * 0.5)}h8V${f1(y - h)}ZM${f1(x + w * 0.2)} ${f1(y - h * 0.68)}v9h9v-9ZM${f1(x + w * 0.6)} ${f1(y - h * 0.68)}v9h9v-9Z`;
    };
    return `<path d='${longe}${contorno(fundo)}' opacity='.45'/><path fill-rule='evenodd' d='${casa(210, 62, 34)}${casa(300, 48, 28)}${casa(760, 70, 36)}${casa(862, 50, 28)}'/><path d='${arv}${contorno(chao)}'/>`;
  },
  halloween(r) {
    const chao = crista(r, 184, 12, 4);
    const morro = crista(r, 150, 14, 2).map(([x, y]) => [x, y - 44 * Math.exp(-(((x - 820) / 130) ** 2))]);
    const b = emX(morro, 820) + 6;
    const casa = `M786 ${f1(b)}L782 ${f1(b - 34)}L774 ${f1(b - 33)}L798 ${f1(b - 56)}L802 ${f1(b - 54)}L800 ${f1(b - 78)}L794 ${f1(b - 77)}L812 ${f1(b - 108)}L831 ${f1(b - 78)}L825 ${f1(b - 78)}L826 ${f1(b - 52)}L836 ${f1(b - 60)}L866 ${f1(b - 32)}L858 ${f1(b - 32)}L856 ${f1(b)}ZM806 ${f1(b - 70)}v10h7v-10ZM792 ${f1(b - 28)}v10h8v-10ZM836 ${f1(b - 28)}v10h8v-10ZM812 ${f1(b)}v-17a6 6 0 0 1 12 0v17Z`;
    const out = [];
    for (const x of [60, 330, 610, 1010, 1150]) galhos(x, emX(chao, x) + 4, (r() - 0.5) * 0.4, 32 + r() * 18, 6, 4, r, out);
    let covas = '';
    for (const x of [130, 172, 214, 462, 506, 700, 1070]) covas += r() < 0.65 ? lapide(x, emX(chao, x) + 5, 20, 26 + r() * 10) : cruz(x, emX(chao, x) + 5, 32);
    let aboboras = '';
    for (const x of [256, 276, 548, 742, 930, 952]) {
      const y = emX(chao, x) + 2;
      const k = 7 + r() * 4;
      aboboras += `M${x} ${f1(y - k)}c${f1(k * 0.6)} ${f1(-k * 0.35)} ${f1(k * 1.4)} 0 ${f1(k * 1.4)} ${f1(k * 0.7)}s${f1(-k * 0.7)} ${f1(k)} ${f1(-k * 1.4)} ${f1(k * 0.9)}s${f1(-k * 1.4)} ${f1(-k * 0.2)} ${f1(-k * 1.4)} ${f1(-k * 0.9)}s${f1(k * 0.8)} ${f1(-k * 1.050)} ${f1(k * 1.4)} ${f1(-k * 0.7)}ZM${x - 1} ${f1(y - k)}l1-5h2.500l-1 5Z`;
    }
    return `<path fill-rule='evenodd' d='${contorno(morro)}${casa}' opacity='.55'/><g stroke='black' fill='none' stroke-linecap='round'>${out.join('')}</g><path d='${covas}${aboboras}${cerca(348, 440, 186, 24, 9)}${contorno(chao)}'/>`;
  },
  anonovo(r) {
    const roda = (cx, cy, R) => {
      let d = `<circle cx='${cx}' cy='${cy}' r='${R}' stroke-width='2.200'/><circle cx='${cx}' cy='${cy}' r='${R - 6}' stroke-width='1'/><path d='M${cx} ${cy}L${cx - 26} ${H}M${cx} ${cy}L${cx + 26} ${H}' stroke-width='3'/>`;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        d += `<path d='M${cx} ${cy}L${f1(cx + Math.cos(a) * R)} ${f1(cy + Math.sin(a) * R)}' stroke-width='.7'/><circle cx='${f1(cx + Math.cos(a) * R)}' cy='${f1(cy + Math.sin(a) * R + 3)}' r='2.400' fill='black'/>`;
      }
      return d;
    };
    return `<path d='${cidade(r, 'torre', H, 46, 140, 20, 56)}' opacity='.42'/><path d='${cidade(r, 'cyber', H, 18, 72, 24, 66)}'/><g stroke='black' fill='none'>${roda(430, 118, 58)}</g>`;
  },
  pascoa(r) {
    const longe = crista(r, 138, 26, 2, 6);
    const perto = crista(r, 176, 14, 3, 6);
    let copas = '';
    for (let x = 40; x < L; x += 70 + r() * 90) {
      const y = emX(longe, x) + 4;
      const k = 9 + r() * 9;
      copas += `M${f1(x - 1.500)} ${f1(y)}v${f1(-k * 1.4)}h3v${f1(k * 1.4)}ZM${f1(x - k)} ${f1(y - k * 2)}a${f1(k)} ${f1(k * 1.1)} 0 1 0 ${f1(k * 2)} 0a${f1(k)} ${f1(k * 1.1)} 0 1 0 ${f1(-k * 2)} 0Z`;
    }
    let flores = '';
    for (let x = 8; x < L; x += 13 + r() * 20) {
      const y = emX(perto, x) + 3;
      const h = 12 + r() * 20;
      const k = 3 + r() * 2;
      const dx = (r() - 0.5) * 8;
      flores += `M${f1(x)} ${f1(y)}Q${f1(x + dx * 0.2)} ${f1(y - h * 0.6)} ${f1(x + dx)} ${f1(y - h)}l1 .3Q${f1(x + dx * 0.2 + 1.500)} ${f1(y - h * 0.6)} ${f1(x + 1.500)} ${f1(y)}Z`;
      flores += r() < 0.55
        ? `M${f1(x + dx - k)} ${f1(y - h - k * 1.700)}l${f1(k * 0.5)} ${f1(k * 0.6)}l${f1(k * 0.5)} ${f1(-k * 0.8)}l${f1(k * 0.5)} ${f1(k * 0.8)}l${f1(k * 0.5)} ${f1(-k * 0.6)}q${f1(k * 0.2)} ${f1(k * 2)} ${f1(-k)} ${f1(k * 2)}t${f1(-k)} ${f1(-k * 2)}Z`
        : `M${f1(x + dx - k * 0.7)} ${f1(y - h)}a${f1(k * 0.7)} ${f1(k * 0.7)} 0 1 0 ${f1(k * 1.4)} 0a${f1(k * 0.7)} ${f1(k * 0.7)} 0 1 0 ${f1(-k * 1.4)} 0Z`;
    }
    const grama = Array.from({ length: 200 }, (_, i) => {
      const x = i * 6 + r() * 4;
      const y = emX(perto, x) + 3;
      return `M${f1(x)} ${f1(y)}l${f1((r() - 0.5) * 5 + 1)} ${f1(-5 - r() * 8)}l1.500 ${f1(8 + r() * 4)}Z`;
    }).join('');
    return `<path d='${copas}${contorno(longe)}' opacity='.42'/><path d='${cerca(690, 830, 182, 24, 11)}${flores}${grama}${contorno(perto)}'/>`;
  },
});

const cena = (id, i) => `<svg xmlns='http://www.w3.org/2000/svg' width='${L}' height='${H}' viewBox='0 0 ${L} ${H}'>${CENAS[id](semente(1931 + i * 97))}</svg>`;

/* ---------- GRAVAR ---------- */

const url = (svg) => `url("data:image/svg+xml,${svg.replace(/%/g, '%25').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23').replace(/"/g, "'")}")`;

const P = paletas();
Object.keys(PASTAS).forEach((id, i) => {
  const arq = join(PASTA, PASTAS[id], 'theme.css');
  if (!existsSync(arq)) return;
  const linhas = readFileSync(arq, 'utf8').split('\n');
  let seletor = '';
  for (let k = 0; k < linhas.length; k++) {
    const l = linhas[k];
    if (/^html\[/.test(l)) seletor = l;
    const m = /^(\s*)--mundo-(moldura|faixa|cena): url\(/.exec(l);
    if (!m) continue;
    const [, rec, qual] = m;
    let valor;
    if (qual === 'moldura') valor = moldura(id, seletor.includes('data-esquema') ? P[id].alt : P[id].v);
    else if (qual === 'faixa') valor = friso(id);
    else valor = cena(id, i);
    linhas[k] = `${rec}--mundo-${qual}: ${url(valor)};`;
  }
  writeFileSync(arq, linhas.join('\n'));
  console.log('ok ' + id);
});
