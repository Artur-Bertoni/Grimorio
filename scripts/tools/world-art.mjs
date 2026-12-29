import { readFileSync, writeFileSync } from 'node:fs';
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
  filete: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M30 6.5H6.5V30' stroke='${a}' stroke-width='.6' opacity='.7'/><path d='M3 3C6 9 9 12 15 13' stroke='${b}' stroke-width='.7'/><circle cx='9.5' cy='9.5' r='1.3' fill='${b}'/>`,
  cravo: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.4'/><circle cx='9' cy='9' r='2.4' fill='${b}'/><circle cx='8.4' cy='8.4' r='.9' fill='${a}'/>`,
  rebite: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.4'/><path d='M30 6H6V30' stroke='${a}' stroke-width='.6' opacity='.6'/><circle cx='11' cy='11' r='2' fill='${b}'/><circle cx='22' cy='11' r='1.3' fill='${b}'/><circle cx='11' cy='22' r='1.3' fill='${b}'/>`,
  estrela: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M9.5 3.5L10.6 8.4L15.5 9.5L10.6 10.6L9.5 15.5L8.4 10.6L3.5 9.5L8.4 8.4Z' fill='${b}'/>`,
  degrau: (a, b) => `<path d='M30 3H10V6H6V10H3V30' stroke='${a}' stroke-width='1.2'/><path d='M30 7H14V10H10V14H7V30' stroke='${b}' stroke-width='.6' opacity='.7'/>`,
  cantoneira: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='.9'/><path d='M1.5 1.5H17L1.5 17Z' fill='${b}' opacity='.55'/>`,
  olho: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><circle cx='9.5' cy='9.5' r='3' stroke='${b}' stroke-width='.8'/><circle cx='9.5' cy='9.5' r='1' fill='${b}'/>`,
  celula: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><circle cx='9.5' cy='9.5' r='2.8' stroke='${b}' stroke-width='.8'/><circle cx='9.5' cy='9.5' r='.9' fill='${a}'/><circle cx='15.6' cy='7' r='1.5' stroke='${b}' stroke-width='.7'/><circle cx='7' cy='15.6' r='1' fill='${b}'/>`,
  runa: (a, b) => `<path d='M30 3H3V30' stroke='${a}' stroke-width='1.1'/><path d='M10 4L16 10L10 16L4 10Z' stroke='${b}' stroke-width='.8'/><path d='M10 7V13M8 9L12 11' stroke='${b}' stroke-width='.7'/>`,
};

const ESTILO_MOLDURA = {
  dragao: ['losango', false], ouro: ['losango', true], sangue: ['espinho', false], floresta: ['ramo', false],
  abismo: ['espiral', false], cinza: ['chanfro', false], neon: ['chanfro', false], pergaminho: ['filete', true],
  taverna: ['cravo', false], vapor: ['rebite', true], luar: ['estrela', false], noir: ['degrau', false],
  dossie: ['cantoneira', false], veu: ['olho', false], maldicao: ['runa', false], alien: ['celula', false],
};

function moldura(id, p) {
  const [canto, duplo] = ESTILO_MOLDURA[id];
  const borda = mistura(p.line2, p.gold, 0.45);
  const destaque = id === 'neon' ? p.gold2 : p.gold;
  const segundo = ['sangue', 'neon', 'maldicao', 'veu', 'abismo', 'floresta', 'dossie', 'alien'].includes(id) ? p.blood2 : mistura(p.gold, p.fg, 0.2);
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
  traco: `<path d='M2 1.5H18M22 1.5H38' stroke='black' stroke-width='1'/>`,
  esporo: `<path d='M0 1.5H16M24 1.5H40' stroke='black' stroke-width='.8'/><circle cx='20' cy='1.5' r='1.4' fill='none' stroke='black' stroke-width='.7'/><circle cx='20' cy='1.5' r='.5' fill='black'/>`,
  duplo: `<path d='M0 1H40' stroke='black' stroke-width='.8'/><path d='M0 3.5H40' stroke='black' stroke-width='.5'/>`,
};
const FRISO_DO_TEMA = {
  dragao: 'pontos', ouro: 'pontos', taverna: 'pontos', floresta: 'pontos', pergaminho: 'duplo', vapor: 'tique',
  sangue: 'linha', maldicao: 'linha', veu: 'linha', abismo: 'linha', luar: 'linha', noir: 'duplo',
  dossie: 'traco', cinza: 'tique', neon: 'traco', alien: 'esporo',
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
    return `<path d='${cidade(r, 'torre', H, 30, 110, 24, 70)}' opacity='.5'/><path d='${cidade(r, 'torre', H, 14, 60, 30, 90)}'/>`;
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

const cena = (id, i) => `<svg xmlns='http://www.w3.org/2000/svg' width='${L}' height='${H}' viewBox='0 0 ${L} ${H}'>${CENAS[id](semente(1931 + i * 97))}</svg>`;

/* ---------- GRAVAR ---------- */

const url = (svg) => `url("data:image/svg+xml,${svg.replace(/%/g, '%25').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23').replace(/"/g, "'")}")`;

const P = paletas();
Object.keys(PASTAS).forEach((id, i) => {
  const arq = join(PASTA, PASTAS[id], 'theme.css');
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
