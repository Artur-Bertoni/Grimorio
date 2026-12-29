import type { CursorTema } from './types'

/* ---------- AS FORMAS DE SEMPRE, NO MATERIAL DO TEMA ---------- */

export type TintaCursor = { corpo: string; contorno: string; realce: string; enfeite: Enfeite; material: Material }

export type Enfeite =
  | 'folha'
  | 'pena'
  | 'moeda'
  | 'gota'
  | 'alfinete'
  | 'pixel'
  | 'bolhas'
  | 'estrela'
  | 'lua'
  | 'lupa'
  | 'rebite'
  | 'chama'
  | 'joia'
  | 'olho'
  | 'engrenagem'
  | 'esporo'

export type Material =
  | 'sangue'
  | 'seiva'
  | 'aco'
  | 'ouro'
  | 'madeira'
  | 'neon'
  | 'agua'
  | 'luar'
  | 'fumo'
  | 'carimbo'
  | 'gravura'
  | 'escama'
  | 'runa'
  | 'latao'
  | 'veu'
  | 'bio'

type Parada = [number, string, number?]

type Receita = {
  grad: Parada[]
  diagonal?: boolean
  traco?: string
  marcas?: string
  fora?: string
  sombra?: boolean
  brilho?: string
  nucleo?: string
  barra?: string
}

const SETA = 'M2 2 2 19 6.6 14.8 9.8 21.6 13 20.2 9.9 13.6 16 13.6Z'
const MAO =
  'M7.5 4a1.5 1.5 0 0 1 3 0v5.6a1.5 1.5 0 0 1 3 0v.8a1.5 1.5 0 0 1 3 0v.8a1.5 1.5 0 0 1 3 0V16c0 3.3-2.7 6-6 6h-1c-1.8 0-3.4-.8-4.5-2.2l-3.6-4.5c-.6-.7-.5-1.8.2-2.4.7-.6 1.7-.5 2.3.2l.6.8Z'
const DEDOS = 'M10.5 9.6v4.2M13.5 10.4v3.4M16.5 11.2v2.6'
const BARRA = 'M8.5 3.5H10a2 2 0 0 1 2 2 2 2 0 0 1 2-2h1.5M12 5.5v13M8.5 20.5H10a2 2 0 0 0 2-2 2 2 0 0 0 2 2h1.5'

/* ---------- CORES ---------- */

function rgb(h: string): number[] {
  const n = Number.parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mistura(a: string, b: string, t: number): string {
  const x = rgb(a)
  const y = rgb(b)
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(v + ((y[i] ?? 0) - v) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

/* ---------- TEXTURAS ---------- */

function linhas(passo: number, d: (v: number) => string, cor: string, largura: number, op: number): string {
  let s = ''
  for (let v = -24; v <= 48; v += passo) s += d(v)
  return `<path d='${s}' fill='none' stroke='${cor}' stroke-width='${largura}' opacity='${op}' stroke-linecap='round'/>`
}

function pontos(lista: number[][], cor: string, op = 1): string {
  return lista.map(([x, y, r]) => `<circle cx='${x}' cy='${y}' r='${r}' fill='${cor}' opacity='${op}'/>`).join('')
}

function escamas(cor: string): string {
  let s = ''
  for (let l = 0, y = 2.6; y < 24; l++, y += 2.3) {
    for (let x = l % 2 ? -1.4 : 0; x < 24; x += 2.8) s += `M${x} ${y}a1.4 1.4 0 0 0 2.8 0`
  }
  return `<path d='${s}' fill='none' stroke='${cor}' stroke-width='.5' opacity='.75'/>`
}

const RUNAS =
  'M4.6 7.6v2.8m0-1.4 1.1-1.4m-1.1 1.4 1.1 1.4M5.3 14.2h1.8m-.9-1v2.6M9 17l.9 1.5.9-1.5M12.2 11.6l1 1.1-1 1.1-1-1.1Z'

const MATERIAIS: Record<Material, (c: string, o: string, a: string) => Receita> = {
  sangue: (c, _o, a) => ({
    grad: [
      [0, c],
      [1, mistura(c, a, 0.3)],
    ],
    marcas:
      `<path d='M0 0H24V5.4c-1.2 0-1.3 2.4-2.5 2.4S20.4 4.6 19 4.6s-1.1 5.6-2.5 5.6S15.4 5.6 14 5.6 12.9 8 11.6 8 10.3 5.4 9 5.4 7.8 12 6.3 12 5 6.2 3.6 6.2 2.3 9.6 0 9.6Z' fill='${a}'/>` +
      `<path d='M6.3 10.4c-.6 1-.9 1.5-.9 2a.9.9 0 0 0 1.8 0c0-.5-.3-1-.9-2Z' fill='${mistura(a, '#ffffff', 0.35)}' opacity='.7'/>`,
  }),
  seiva: (c, o, a) => ({
    grad: [
      [0, mistura(c, '#ffffff', 0.2)],
      [1, mistura(c, a, 0.4)],
    ],
    marcas: `<path d='M2.8 3.2 9.6 18.6M4.6 7.4 7.4 6.4M5.8 10.2l2.6-1.4M3.8 9.6l1.4 1.6M5.2 12.8l1.5 1.8M7.2 14.2l2.6-1.2' fill='none' stroke='${mistura(a, o, 0.25)}' stroke-width='.55' stroke-linecap='round' opacity='.8'/>`,
    fora: `<path d='M1.2 4.4c1.4 1.6-.9 3 .3 4.8s-.9 3.2.3 5' fill='none' stroke='${a}' stroke-width='.9' stroke-linecap='round'/><path d='M1.5 9.2c-.9-.2-1.3-.9-1.2-1.6.8 0 1.3.6 1.2 1.6Z' fill='${a}'/>`,
  }),
  aco: (c, o, a) => ({
    diagonal: true,
    grad: [
      [0, mistura(c, '#ffffff', 0.5)],
      [0.35, mistura(c, o, 0.28)],
      [0.55, c],
      [0.8, mistura(c, o, 0.4)],
      [1, mistura(c, a, 0.3)],
    ],
    marcas: linhas(1.2, (v) => `M0 ${v}H24`, o, 0.25, 0.18),
    nucleo: mistura(c, '#ffffff', 0.6),
  }),
  ouro: (_c, o, a) => ({
    diagonal: true,
    grad: [
      [0, mistura(a, '#ffffff', 0.55)],
      [0.4, a],
      [0.7, mistura(a, o, 0.38)],
      [1, mistura(a, '#ffffff', 0.15)],
    ],
    traco: mistura(o, a, 0.15),
    marcas:
      `<path d='M-2 14 14 -2h3L1 14Z' fill='#ffffff' opacity='.55'/>` +
      `<path d='M6 7.2 6.5 8.7 8 9.2 6.5 9.7 6 11.2 5.5 9.7 4 9.2 5.5 8.7Z' fill='#ffffff'/>`,
    brilho: a,
  }),
  madeira: (c, o, a) => ({
    grad: [
      [0, mistura(c, a, 0.25)],
      [1, mistura(c, a, 0.55)],
    ],
    marcas:
      linhas(2.4, (v) => `M${v} 0q1.6 6 0 12t0 12`, mistura(a, o, 0.55), 0.5, 0.5) +
      `<ellipse cx='6.4' cy='13' rx='1.2' ry='.7' fill='none' stroke='${mistura(a, o, 0.55)}' stroke-width='.5'/>`,
  }),
  neon: (c, o, a) => ({
    grad: [
      [0, mistura(o, a, 0.18)],
      [1, o],
    ],
    traco: a,
    brilho: a,
    nucleo: c,
    marcas: linhas(2, (v) => `M0 ${v}H24`, a, 0.4, 0.35),
    barra: c,
  }),
  agua: (c, o, a) => ({
    grad: [
      [0, mistura(c, '#ffffff', 0.3)],
      [1, mistura(c, a, 0.6)],
    ],
    marcas:
      linhas(4.6, (v) => `M0 ${v}q2-1.2 4 0t4 0 4 0 4 0 4 0 4 0`, '#ffffff', 0.6, 0.6) +
      `<circle cx='5' cy='14' r='.9' fill='none' stroke='${mistura(a, o, 0.3)}' stroke-width='.45'/><circle cx='7.2' cy='17.6' r='.55' fill='none' stroke='${mistura(a, o, 0.3)}' stroke-width='.4'/>`,
    brilho: a,
  }),
  luar: (c, _o, a) => ({
    grad: [
      [0, mistura(c, '#ffffff', 0.5)],
      [1, mistura(c, a, 0.38)],
    ],
    marcas:
      pontos(
        [
          [4.2, 8, 0.45],
          [6.6, 12.2, 0.35],
          [4.4, 15.4, 0.5],
          [12, 13, 0.35],
          [8.4, 18.6, 0.3],
          [14, 16, 0.4],
        ],
        '#ffffff',
      ) + `<path d='M3.4 4.8q3.6 5.6 2 12.6' fill='none' stroke='#ffffff' stroke-width='.6' opacity='.7'/>`,
    brilho: a,
  }),
  fumo: (c, o) => ({
    grad: [
      [0, c],
      [1, mistura(c, o, 0.35)],
    ],
    sombra: true,
    marcas: linhas(3, (v) => `M${v} 24 ${v + 14} 0`, o, 1.2, 0.3),
  }),
  carimbo: (c, o, a) => ({
    grad: [
      [0, mistura(c, a, 0.12)],
      [1, c],
    ],
    marcas:
      `<path d='M0 13.4 24 5.4v3.4L0 16.8Z' fill='${a}'/>` +
      `<path d='M0 15.1 24 7.1' fill='none' stroke='${o}' stroke-width='.5' stroke-dasharray='1.2 .7' opacity='.75'/>`,
  }),
  gravura: (c, o, a) => ({
    grad: [
      [0, mistura(c, a, 0.15)],
      [1, c],
    ],
    marcas:
      linhas(1.5, (v) => `M${v} 24 ${v + 24} 0`, o, 0.35, 0.3) + linhas(3, (v) => `M${v} 0 ${v + 24} 24`, o, 0.3, 0.18),
  }),
  escama: (c, o, a) => ({
    grad: [
      [0, c],
      [0.55, mistura(c, a, 0.45)],
      [1, a],
    ],
    marcas: escamas(mistura(a, o, 0.5)),
    brilho: a,
  }),
  runa: (c, o, a) => ({
    grad: [
      [0, c],
      [1, mistura(c, a, 0.38)],
    ],
    marcas: `<path d='${RUNAS}' fill='none' stroke='${mistura(a, o, 0.35)}' stroke-width='.6' stroke-linecap='round' stroke-linejoin='round'/>`,
    brilho: a,
  }),
  latao: (c, o, a) => ({
    diagonal: true,
    grad: [
      [0, mistura(c, a, 0.3)],
      [0.45, mistura(a, '#ffffff', 0.2)],
      [0.75, mistura(a, o, 0.25)],
      [1, mistura(c, a, 0.55)],
    ],
    marcas:
      `<path d='M0 11.6H24' stroke='${mistura(a, o, 0.5)}' stroke-width='.5' opacity='.8'/>` +
      pontos(
        [
          [4, 6.4, 0.75],
          [4, 16, 0.75],
          [8.4, 13.6, 0.75],
          [14.6, 15.6, 0.75],
        ],
        mistura(a, o, 0.45),
      ) +
      pontos(
        [
          [3.8, 6.2, 0.28],
          [3.8, 15.8, 0.28],
          [8.2, 13.4, 0.28],
          [14.4, 15.4, 0.28],
        ],
        '#ffffff',
        0.8,
      ),
  }),
  veu: (c, o, a) => ({
    grad: [
      [0, c],
      [0.6, mistura(c, a, 0.35), 0.85],
      [1, a, 0.45],
    ],
    brilho: a,
    traco: mistura(o, a, 0.25),
    marcas: pontos(
      [
        [4.6, 9.4, 0.4],
        [6, 15, 0.3],
        [11.6, 14.6, 0.35],
      ],
      '#ffffff',
    ),
  }),
  bio: (c, o, a) => ({
    grad: [
      [0, mistura(c, '#ffffff', 0.15)],
      [0.5, mistura(c, o, 0.35)],
      [1, mistura(o, a, 0.35)],
    ],
    brilho: a,
    traco: mistura(o, a, 0.2),
    marcas:
      `<g fill='none' stroke='${a}' stroke-width='.45' opacity='.7'><circle cx='5' cy='9.5' r='1.8'/><circle cx='7.6' cy='13.4' r='1.4'/><circle cx='4.8' cy='15.6' r='1.1'/><circle cx='10.4' cy='16.4' r='1.2'/><circle cx='12.6' cy='12.8' r='.9'/></g>` +
      `<path d='M3.2 4.4q1.4 3.6.6 8' fill='none' stroke='#ffffff' stroke-width='.7' stroke-linecap='round' opacity='.55'/>`,
  }),
}

/* ---------- ENFEITES ---------- */

function enfeite(e: Enfeite, a: string, o: string): string {
  const c = `fill='${a}' stroke='${o}' stroke-width='.9' stroke-linejoin='round'`
  switch (e) {
    case 'folha':
      return `<path d='M16 22.5c0-4.2 2.3-6.8 6.5-7 0 4.2-2.3 6.8-6.5 7Z' ${c}/><path d='M16.6 21.9 21.6 16.4' stroke='${o}' stroke-width='.6'/>`
    case 'pena':
      return `<path d='M19.5 14.5 22.2 19.4 19.5 23 16.8 19.4Z' ${c}/><path d='M19.5 17.6v3.2' stroke='${o}' stroke-width='.7'/>`
    case 'moeda':
      return `<circle cx='19.5' cy='19' r='3.1' ${c}/><circle cx='19.5' cy='19' r='1.6' fill='none' stroke='${o}' stroke-width='.6'/>`
    case 'gota':
      return `<path d='M19.5 14.4c-1.8 2.6-2.9 4.1-2.9 5.5a2.9 2.9 0 0 0 5.8 0c0-1.4-1.1-2.9-2.9-5.5Z' ${c}/>`
    case 'alfinete':
      return `<path d='M19.5 19.6v3.6' stroke='${o}' stroke-width='1.3' stroke-linecap='round'/><circle cx='19.5' cy='17.6' r='2.5' ${c}/>`
    case 'pixel':
      return `<rect x='17.2' y='16.6' width='4' height='4' ${c}/><rect x='21' y='20.4' width='2.2' height='2.2' ${c}/>`
    case 'bolhas':
      return `<circle cx='19' cy='19.6' r='2.4' fill='none' stroke='${o}' stroke-width='2'/><circle cx='19' cy='19.6' r='2.4' fill='none' stroke='${a}' stroke-width='1'/><circle cx='21.8' cy='15.6' r='1.3' ${c}/>`
    case 'estrela':
      return `<path d='M19.5 14.6 20.5 18 23.9 19 20.5 20 19.5 23.4 18.5 20 15.1 19 18.5 18Z' ${c}/>`
    case 'lua':
      return `<path d='M19.5 14.2a4.2 4.2 0 1 0 2.8 6.8 3.4 3.4 0 1 1-2.8-6.8Z' ${c}/>`
    case 'lupa':
      return `<path d='M20.6 20.1 22.8 22.3' stroke='${o}' stroke-width='2.6' stroke-linecap='round'/><path d='M20.6 20.1 22.8 22.3' stroke='${a}' stroke-width='1.2' stroke-linecap='round'/><circle cx='18.8' cy='18.3' r='2.3' fill='none' stroke='${o}' stroke-width='2.4'/><circle cx='18.8' cy='18.3' r='2.3' fill='none' stroke='${a}' stroke-width='1.1'/>`
    case 'rebite':
      return `<circle cx='19.5' cy='19' r='2.8' ${c}/><circle cx='18.7' cy='18.2' r='.8' fill='${o}' opacity='.5'/>`
    case 'chama':
      return `<path d='M19.5 14c.4 2 2.9 3 2.9 5.7a2.9 2.9 0 0 1-5.8 0c0-1.3.7-2.2 1.3-2.9.1 1 .5 1.5 1 1.6-.2-1.6-.2-3 .6-4.4Z' ${c}/>`
    case 'joia':
      return `<path d='M19.5 15.2 22.6 19 19.5 22.8 16.4 19Z' ${c}/><path d='M16.4 19h6.2M19.5 15.2v7.6' stroke='${o}' stroke-width='.45'/>`
    case 'olho':
      return `<path d='M15.8 19q3.7-3.8 7.4 0-3.7 3.8-7.4 0Z' ${c}/><circle cx='19.5' cy='19' r='1.1' fill='${o}'/>`
    case 'esporo':
      return `<circle cx='19.5' cy='19' r='2.9' fill='none' stroke='${o}' stroke-width='1.8'/><circle cx='19.5' cy='19' r='2.9' fill='none' stroke='${a}' stroke-width='.7'/><circle cx='19.5' cy='19' r='1.5' ${c}/><circle cx='22.6' cy='15.4' r='.9' fill='${a}'/><circle cx='16.6' cy='22.8' r='.6' fill='${a}'/>`
    case 'engrenagem':
      return `<circle cx='19.5' cy='19' r='3.2' fill='none' stroke='${o}' stroke-width='2.4' stroke-dasharray='1.4 1.1'/><circle cx='19.5' cy='19' r='3.2' fill='none' stroke='${a}' stroke-width='1.4' stroke-dasharray='1.4 1.1'/><circle cx='19.5' cy='19' r='2.3' ${c}/><circle cx='19.5' cy='19' r='.8' fill='${o}'/>`
  }
}

/* ---------- MONTAGEM ---------- */

function gradiente(r: Receita): string {
  const fim = r.diagonal ? "x2='22' y2='22'" : "x2='0' y2='22'"
  const paradas = r.grad
    .map(([p, cor, op]) => `<stop offset='${p}' stop-color='${cor}' stop-opacity='${op ?? 1}'/>`)
    .join('')
  return `<linearGradient id='g' gradientUnits='userSpaceOnUse' x1='2' y1='2' ${fim}>${paradas}</linearGradient>`
}

function brilhoDe(d: string, cor: string | undefined): string {
  if (!cor) return ''
  const p = `d='${d}' fill='none' stroke='${cor}' stroke-linejoin='round' stroke-linecap='round'`
  return `<path ${p} stroke-width='4.4' opacity='.2'/><path ${p} stroke-width='2.8' opacity='.42'/>`
}

function forma(d: string, r: Receita, o: string, largura: number): string {
  const traco = r.traco ?? o
  return (
    `<defs>${gradiente(r)}<clipPath id='k'><path d='${d}'/></clipPath></defs>` +
    (r.sombra ? `<path d='${d}' transform='translate(1.4 1.4)' fill='${o}' opacity='.5'/>` : '') +
    brilhoDe(d, r.brilho) +
    `<path d='${d}' fill='url(#g)'/>` +
    (r.marcas ? `<g clip-path='url(#k)'>${r.marcas}</g>` : '') +
    `<path d='${d}' fill='none' stroke='${traco}' stroke-width='${largura}' stroke-linejoin='round'/>` +
    (r.nucleo
      ? `<path d='${d}' fill='none' stroke='${r.nucleo}' stroke-width='.4' stroke-linejoin='round' opacity='.85'/>`
      : '')
  )
}

function url(corpo: string, x: number, y: number, reserva: string): string {
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>" + corpo + '</svg>'
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${reserva}`
}

export function cursorDoTema(t: TintaCursor): CursorTema {
  const { corpo, contorno, realce } = t
  const r = MATERIAIS[t.material](corpo, contorno, realce)
  const traco = r.traco ?? contorno
  const seta =
    forma(SETA, r, contorno, 1.3) +
    `<path d='M4.1 6.6v8.2' stroke='${realce}' stroke-width='1.1' stroke-linecap='round'/>` +
    (r.fora ?? '') +
    enfeite(t.enfeite, realce, contorno)
  const mao =
    forma(MAO, r, contorno, 1.2) +
    `<path d='${DEDOS}' stroke='${traco}' stroke-width='.8' stroke-linecap='round' opacity='.7'/>` +
    `<path d='M9 4.6v3' stroke='${realce}' stroke-width='1.1' stroke-linecap='round'/>`
  const barra =
    `<defs>${gradiente(r)}</defs>` +
    brilhoDe(BARRA, r.brilho) +
    `<path d='${BARRA}' fill='none' stroke='${traco}' stroke-width='3' stroke-linecap='round'/>` +
    `<path d='${BARRA}' fill='none' stroke='${r.barra ?? 'url(#g)'}' stroke-width='1.4' stroke-linecap='round'/>` +
    `<circle cx='12' cy='12' r='.9' fill='${realce}'/>`
  return { base: url(seta, 2, 2, 'auto'), ponteiro: url(mao, 9, 2, 'pointer'), texto: url(barra, 12, 12, 'text') }
}
