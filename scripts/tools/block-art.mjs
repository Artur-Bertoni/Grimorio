import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/* ---------- ONDE ---------- */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PASTA = join(RAIZ, 'web', 'app', 'src', 'immersion', 'themes');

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

const n = (v) => String(Math.round(v * 10) / 10);
const svg = (w, h, corpo) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${corpo}</svg>`;
const url = (s) => `url("data:image/svg+xml,${s.replace(/%/g, '%25').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23').replace(/"/g, "'")}")`;
const borrao = (id, d) => `<filter id='${id}' x='-30%' y='-30%' width='160%' height='160%'><feGaussianBlur stdDeviation='${d}'/></filter>`;

/* ---------- SANGUE: ESCORRIDOS ---------- */

const LARGO = 352;
const ALTURAS = { borda: 16, a: 40, b: 80, c: 136 };
const GRUPOS = ['a', 'c', 'a', 'b', 'a', 'a', 'b', 'c', 'a', 'b', 'a'];
const MEDIDAS = { a: [20, 37, 2.6, 5], b: [46, 76, 3.4, 6.4], c: [96, 132, 4.4, 8] };

function escorridos() {
  const r = semente(2027);
  const entre = (a, b) => a + r() * (b - a);
  const passo = LARGO / GRUPOS.length;
  return GRUPOS.map((g, i) => {
    const [l0, l1, w0, w1] = MEDIDAS[g];
    return { g, x: passo * (i + 0.5) + entre(-8, 8), comp: entre(l0, l1), larg: entre(w0, w1), desvio: entre(-2.4, 2.4) };
  });
}

function gota({ x, comp: L, larg: w, desvio }) {
  const r = w * 0.68;
  const k = w * 0.38;
  const t = w * 0.62;
  const nx = x + desvio;
  const p = [
    `M${n(x - t)} -1`,
    `C${n(x - t)} ${n(L * 0.35)} ${n(nx - k)} ${n(L * 0.5)} ${n(nx - k)} ${n(L - 2.2 * r)}`,
    `C${n(nx - k)} ${n(L - 1.7 * r)} ${n(nx - r)} ${n(L - 1.55 * r)} ${n(nx - r)} ${n(L - 0.9 * r)}`,
    `C${n(nx - r)} ${n(L - 0.35 * r)} ${n(nx - 0.55 * r)} ${n(L)} ${n(nx)} ${n(L)}`,
    `C${n(nx + 0.55 * r)} ${n(L)} ${n(nx + r)} ${n(L - 0.35 * r)} ${n(nx + r)} ${n(L - 0.9 * r)}`,
    `C${n(nx + r)} ${n(L - 1.55 * r)} ${n(nx + k)} ${n(L - 1.7 * r)} ${n(nx + k)} ${n(L - 2.2 * r)}`,
    `C${n(nx + k)} ${n(L * 0.5)} ${n(x + t)} ${n(L * 0.35)} ${n(x + t)} -1Z`,
  ];
  return p.join('');
}

function bordaDoSangue(gotas) {
  const r = semente(77);
  const fases = [r() * 6.3, r() * 6.3, r() * 6.3];
  const y = (x) => {
    const u = (x / LARGO) * Math.PI * 2;
    let v = 3.6 + 1.1 * Math.sin(u + fases[0]) + 0.6 * Math.sin(3 * u + fases[1]) + 0.3 * Math.sin(7 * u + fases[2]);
    for (const g of gotas) {
      const s = g.larg * 0.9 + 2;
      for (const dx of [x - g.x, x - g.x - LARGO, x - g.x + LARGO]) v += (2 + g.larg * 0.6) * Math.exp(-((dx / s) ** 2));
    }
    return v;
  };
  const pts = [];
  for (let x = -4; x <= LARGO + 4; x += 2) pts.push(`L${x} ${n(y(x))}`);
  return { d: `M-4 -4${pts.join('')}L${LARGO + 4} -4Z`, y };
}

function sangue() {
  const gotas = escorridos();
  const borda = bordaDoSangue(gotas);
  const todas = gotas.map(gota).join('');
  const saida = {};
  const fora = (id, h, extra) =>
    `<mask id='${id}'><rect width='${LARGO}' height='${h}' fill='#fff'/><path d='${extra}' fill='#000'/></mask>`;

  const hB = ALTURAS.borda;
  saida['sg-escorre-borda'] = svg(
    LARGO,
    hB,
    `<defs>${borrao('b', 1.1)}${fora('f', hB, borda.d + todas)}</defs><g mask='url(#f)'><g filter='url(#b)' opacity='.4' transform='translate(0 1.6)'><path d='${borda.d}'/></g></g><path d='${borda.d}'/>`,
  );
  let realce = '';
  for (let x = 0; x <= LARGO; x += 2) realce += `${x ? 'L' : 'M'}${x} ${n(Math.min(1.6, borda.y(x) * 0.4))}`;
  saida['sg-escorre-borda-luz'] = svg(
    LARGO,
    hB,
    `<defs>${borrao('b', 1.1)}${borrao('s', 0.5)}${fora('f', hB, borda.d + todas)}<clipPath id='c'><path d='${borda.d}'/></clipPath></defs><g mask='url(#f)'><g filter='url(#b)' transform='translate(0 1.6)'><path d='${borda.d}'/></g></g><g clip-path='url(#c)'><path d='${borda.d}' fill='none' stroke='#000' stroke-opacity='.4' stroke-width='2'/><path d='${realce}' fill='none' stroke='#fff' stroke-opacity='.28' stroke-width='.9' filter='url(#s)'/></g>`,
  );

  for (const g of ['a', 'b', 'c']) {
    const h = ALTURAS[g];
    const doGrupo = gotas.filter((x) => x.g === g);
    const d = doGrupo.map(gota).join('');
    saida['sg-escorre-' + g] = svg(
      LARGO,
      h,
      `<defs>${borrao('b', 1.1)}${fora('f', h, d)}</defs><g mask='url(#f)'><g filter='url(#b)' opacity='.4' transform='translate(1 1.6)'><path d='${d}'/></g></g><path d='${d}'/>`,
    );
    let luz = '';
    for (const x of doGrupo) {
      const r = x.larg * 0.68;
      const k = x.larg * 0.42;
      const nx = x.x + x.desvio;
      const L = x.comp;
      luz += `<path d='M${n(x.x + k * 0.55)} 0Q${n(nx + k * 0.6)} ${n(L * 0.5)} ${n(nx + k * 0.5)} ${n(L - 2 * r)}' stroke='#000' stroke-opacity='.3' stroke-width='${n(k * 0.9)}' fill='none' filter='url(#s)'/>`;
      luz += `<path d='M${n(x.x - k * 0.45)} 3Q${n(nx - k * 0.5)} ${n(L * 0.5)} ${n(nx - k * 0.4)} ${n(L - 2.4 * r)}' stroke='#fff' stroke-opacity='.42' stroke-width='${n(Math.max(0.7, k * 0.42))}' stroke-linecap='round' fill='none' filter='url(#s)'/>`;
      luz += `<ellipse cx='${n(nx - 0.32 * r)}' cy='${n(L - 1.05 * r)}' rx='${n(0.26 * r)}' ry='${n(0.38 * r)}' fill='#fff' fill-opacity='.7' filter='url(#s)'/>`;
    }
    saida['sg-escorre-' + g + '-luz'] = svg(
      LARGO,
      h,
      `<defs>${borrao('b', 1.1)}${borrao('s', 0.45)}${fora('f', h, d)}${fora('r', h, borda.d)}<clipPath id='c'><path d='${d}'/></clipPath></defs><g mask='url(#f)'><g filter='url(#b)' transform='translate(1 1.6)'><path d='${d}'/></g></g><g mask='url(#r)'><g clip-path='url(#c)'><path d='${d}' fill='none' stroke='#000' stroke-opacity='.45' stroke-width='2.2'/>${luz}</g></g>`,
    );
  }
  return saida;
}

/* ---------- FLORESTA: RAMOS ---------- */

const RAMO_L = 256;
const RAMO_H = 44;

function folha(x, y, ang, comp, larg) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const pt = (u, v) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
  const forma = `M${pt(0, 0)}C${pt(comp * 0.25, -larg * 0.75)} ${pt(comp * 0.7, -larg * 0.55)} ${pt(comp, 0)}C${pt(comp * 0.7, larg * 0.55)} ${pt(comp * 0.25, larg * 0.75)} ${pt(0, 0)}Z`;
  const nervura = `M${pt(comp * 0.08, 0)}Q${pt(comp * 0.5, -larg * 0.06)} ${pt(comp * 0.9, 0)}`;
  return { forma, nervura };
}

function ramo(seed) {
  const r = semente(seed);
  const entre = (a, b) => a + r() * (b - a);
  const base = RAMO_H - 7;
  const fim = RAMO_L - entre(14, 26);
  const f1 = r() * 6.3;
  const f2 = r() * 6.3;
  const meio = (x) => base - 3.2 * Math.sin((x / RAMO_L) * 5.4 + f1) * (0.4 + 0.6 * (x / fim)) - 1.4 * Math.sin((x / RAMO_L) * 13 + f2);
  const esp = (x) => 0.45 + 2.3 * (1 - x / fim) ** 1.3;
  const cima = [];
  const baixo = [];
  for (let x = 0; x <= fim; x += 4) {
    const y = meio(x);
    const dy = (meio(x + 1) - meio(x - 1)) / 2;
    const nrm = Math.hypot(1, dy);
    const e = esp(x) / 2;
    cima.push([x - (dy / nrm) * -e, y - e / nrm]);
    baixo.push([x + (dy / nrm) * -e, y + e / nrm]);
  }
  const ponta = [fim + 1.5, meio(fim) - 0.6];
  const caule =
    `M-2 ${n(cima[0][1])}` +
    cima.map(([x, y]) => `L${n(x)} ${n(y)}`).join('') +
    `L${n(ponta[0])} ${n(ponta[1])}` +
    baixo
      .reverse()
      .map(([x, y]) => `L${n(x)} ${n(y)}`)
      .join('') +
    `L-2 ${n(baixo[baixo.length - 1][1])}Z`;
  let realce = '';
  for (let x = 0; x <= fim - 8; x += 6) realce += `${x ? 'L' : 'M'}${n(x)} ${n(meio(x) - esp(x) * 0.22)}`;
  const folhas = [];
  let lado = r() < 0.5 ? -1 : 1;
  for (let x = entre(5, 9); x < fim - 4; x += entre(11, 18)) {
    const idade = 1 - x / fim;
    const comp = (5.5 + 10 * idade) * entre(0.85, 1.15);
    const larg = comp * entre(0.36, 0.46);
    const acima = lado < 0;
    const ang = acima ? -entre(0.55, 1.05) : entre(0.25, 0.55);
    const y = meio(x);
    const peciolo = 1.6 + idade * 1.5;
    const px = x + Math.cos(ang) * peciolo;
    const py = y + Math.sin(ang) * peciolo;
    folhas.push({ haste: `M${n(x)} ${n(y)}L${n(px)} ${n(py)}`, ...folha(px, py, ang, acima ? comp : comp * 0.7, acima ? larg : larg * 0.7) });
    if (r() < 0.3 + 0.4 * idade && acima) {
      const a2 = ang + entre(0.5, 0.8);
      folhas.push({ haste: '', ...folha(px, py, a2, comp * 0.62, larg * 0.62) });
    }
    lado = -lado;
  }
  const gavinhas = [];
  for (const x of [fim * entre(0.3, 0.4), fim * entre(0.62, 0.72)]) {
    const y = meio(x);
    let d = `M${n(x)} ${n(y)}`;
    let a = -entre(1.2, 1.5);
    let px = x;
    let py = y;
    let raio = 7;
    for (let i = 0; i < 26; i++) {
      a += 0.32;
      raio *= 0.93;
      px += Math.cos(a) * raio * 0.32;
      py += Math.sin(a) * raio * 0.32;
      d += `L${n(px)} ${n(py)}`;
    }
    gavinhas.push(d);
  }
  return { caule, realce, folhas, gavinhas };
}

const POSES = {
  base: { w: RAMO_L, h: RAMO_H, t: '' },
  topo: { w: RAMO_L, h: RAMO_H, t: `matrix(-1 0 0 -1 ${RAMO_L} ${RAMO_H})` },
  esq: { w: RAMO_H, h: RAMO_L, t: `matrix(0 -1 -1 0 ${RAMO_H} ${RAMO_L})` },
  dir: { w: RAMO_H, h: RAMO_L, t: 'matrix(0 1 1 0 0 0)' },
};

function floresta() {
  const saida = {};
  Object.entries(POSES).forEach(([nome, p], i) => {
    const v = ramo(311 + i * 53);
    const tr = p.t ? ` transform='${p.t}'` : '';
    const formas = v.caule + v.folhas.map((f) => f.forma).join('');
    const hastes = v.folhas.map((f) => f.haste).join('');
    const tracos = `<path d='${hastes}' fill='none' stroke='#000' stroke-width='.8' stroke-linecap='round'/>${v.gavinhas.map((g) => `<path d='${g}' fill='none' stroke='#000' stroke-width='.55' stroke-linecap='round'/>`).join('')}`;
    const desenho = `<g${tr}><path d='${formas}'/>${tracos}</g>`;
    const sombra = (op) => `<g mask='url(#f)'><g filter='url(#b)'${op} transform='translate(1.2 1.8)'>${desenho}</g></g>`;
    const defs = `${borrao('b', 1.3)}${borrao('s', 0.35)}<mask id='f'><rect width='${p.w}' height='${p.h}' fill='#fff'/><g fill='#000'${tr}><path d='${formas}'/></g></mask>`;
    saida['fl-ramo-' + nome] = svg(p.w, p.h, `<defs>${defs}</defs>${sombra(" opacity='.45'")}${desenho}`);
    const nervuras = v.folhas.map((f) => f.nervura).join('');
    const luz =
      `<g${tr} clip-path='url(#c)'>` +
      `<path d='${formas}' fill='none' stroke='#000' stroke-opacity='.4' stroke-width='1.3'/>` +
      `<path d='${nervuras}' fill='none' stroke='#fff' stroke-opacity='.4' stroke-width='.45' filter='url(#s)'/>` +
      `<path d='${v.realce}' fill='none' stroke='#fff' stroke-opacity='.3' stroke-width='.6' filter='url(#s)'/>` +
      `</g>`;
    const clip = `<clipPath id='c'><path d='${formas}'/></clipPath>`;
    saida['fl-ramo-' + nome + '-luz'] = svg(p.w, p.h, `<defs>${defs}${clip}</defs>${sombra('')}${luz}`);
  });
  return saida;
}

/* ---------- GRAVAR ---------- */

function grava(pasta, valores) {
  const arq = join(PASTA, pasta, 'theme.css');
  const linhas = readFileSync(arq, 'utf8').split('\n');
  const faltam = new Set(Object.keys(valores));
  for (let k = 0; k < linhas.length; k++) {
    const m = /^(\s*)--([a-z0-9-]+): url\(/.exec(linhas[k]);
    if (!m || !(m[2] in valores)) continue;
    linhas[k] = `${m[1]}--${m[2]}: ${url(valores[m[2]])};`;
    faltam.delete(m[2]);
  }
  writeFileSync(arq, linhas.join('\n'));
  if (faltam.size) console.log('sem linha em ' + pasta + ': ' + [...faltam].join(', '));
  console.log('ok ' + pasta);
}

grava('blood', sangue());
grava('forest', floresta());
