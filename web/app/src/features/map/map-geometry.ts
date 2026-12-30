import { leNumero, numero as formata } from '@/shared/i18n/format'
import { t as traduz } from '@/shared/i18n/i18n'
import { primeiraLetra } from '@/shared/lib/text'

/* ---------- TIPOS ---------- */

export type Pt = [number, number]
export type Xy = { x: number; y: number }
export type Caixa = { x0: number; y0: number; x1: number; y1: number }
type Trecho = [number, number, number, number]

export type Grade = {
  tipo?: string
  tam?: number
  ox?: number
  oy?: number
  opac?: number
  escala?: number | string
  unidade?: string
  diagonal?: string
}

export type Regras = {
  quem?: string
  limite?: string
  trancadas?: string[]
  trancaTudo?: boolean
  encaixe?: boolean
  fog?: string
  fogMemoria?: boolean
  fogVer?: number
  visaoPadrao?: number
  clima?: string
}

export type Mapa = {
  id: number
  nome: string
  imagem?: string
  largura: number
  altura: number
  grid?: Grade
  regras?: Regras
  ativo?: boolean
  ordem?: number
  seq?: number
  cenaId?: string
}

export type TipoElemento = 'TOKEN' | 'DESENHO' | 'PAREDE' | 'FOG'

export type MarcaToken = { t: string; c: string }

type VarianteToken = { id: string; nome?: string; img: string }

export type DadosElemento = {
  x?: number
  y?: number
  tam?: number
  rot?: number
  nome?: string
  img?: string
  pts?: Pt[]
  forma?: string
  cor?: string
  esp?: number
  preench?: number
  rotulo?: string
  efeito?: string
  kind?: string
  aberta?: boolean
  revela?: boolean
  larg?: number
  ponta?: string
  suave?: boolean
  vida?: number
  vidaMax?: number
  vidaPublica?: boolean
  vidaCampo?: string
  marcas?: MarcaToken[]
  desl?: number
  usado?: number
  visao?: number | null
  visaoFicha?: number
  livre?: boolean
  vinculo?: boolean
  fichaId?: number
  npcId?: string
  elencoId?: string
  vars?: VarianteToken[]
  variante?: string
}

export type Elemento = {
  id: number
  tipo: TipoElemento
  camada?: string
  dono?: number
  visivel?: boolean
  bloqueado?: boolean
  ordem?: number
  dados: DadosElemento
  meu?: boolean
  podeMover?: boolean
  daVez?: boolean
  esperaVez?: boolean
}

export type TilesVista = { lado: number; w: number; h: number; cols: number; lins: number; v: string[] }

export type VistaJogador = {
  modo: string
  cel: number
  cols: number
  lins: number
  paredes?: boolean
  png?: string
  tiles?: TilesVista
}

/* ---------- NUMEROS ---------- */

const ZERO: Pt = [0, 0]

export function pt(l: readonly Pt[], i: number): Pt {
  return l[i] ?? ZERO
}

export const ZOOM_MIN = 0.05
export const ZOOM_MAX = 8
export const VISAO_PADRAO = 6
const MAX_PTS_TRACO = 100

export function num(v: unknown, padrao: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : padrao
}

export function arred(n: number): number {
  return Math.round(n * 10) / 10
}

export function arredPts(pts: readonly Pt[]): Pt[] {
  return pts.map((q) => [arred(q[0]), arred(q[1])])
}

export const fmt = (n: number): string => formata(n)

export function limita(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

/* ---------- GRADE ---------- */

export const GRADE_PADRAO: Grade = { tipo: 'quadrado', tam: 70, ox: 0, oy: 0, opac: 0.35 }

export function ladoDe(g: Grade): number {
  return Math.max(8, Number(g.tam) || 70)
}

export function escalaDe(g: Grade): number {
  const e = leNumero(g.escala)
  return Number.isFinite(e) && e > 0 ? e : 1
}

export function centroHex(i: number, j: number, g: Grade, T: number): Xy {
  const r = T / Math.sqrt(3)
  return { x: num(g.ox, 0) + T / 2 + i * T + ((((j % 2) + 2) % 2) * T) / 2, y: num(g.oy, 0) + r + j * 1.5 * r }
}

function hexIJ(x: number, y: number, g: Grade, T: number): { i: number; j: number } {
  const r = T / Math.sqrt(3)
  const j0 = Math.round((y - num(g.oy, 0) - r) / (1.5 * r))
  let melhor = { i: 0, j: j0 }
  let dist = Infinity
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const desl = ((((j % 2) + 2) % 2) * T) / 2
    const i = Math.round((x - num(g.ox, 0) - T / 2 - desl) / T)
    for (let di = -1; di <= 1; di++) {
      const c = centroHex(i + di, j, g, T)
      const dd = Math.hypot(x - c.x, y - c.y)
      if (dd < dist) {
        dist = dd
        melhor = { i: i + di, j }
      }
    }
  }
  return melhor
}

export function verticesHex(c: Xy, T: number): Pt[] {
  const r = T / Math.sqrt(3)
  const out: Pt[] = []
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 180) * (30 + 60 * k)
    out.push([c.x + r * Math.cos(a), c.y + r * Math.sin(a)])
  }
  return out
}

export function encaixa(x: number, y: number, tam: number, g: Grade): Xy {
  const T = ladoDe(g)
  if (g.tipo === 'nenhum') return { x, y }
  if (g.tipo === 'hex') {
    const h = hexIJ(x, y, g, T)
    return centroHex(h.i, h.j, g, T)
  }
  const meia = (Math.max(1, Math.round(tam)) * T) / 2
  const ox = num(g.ox, 0)
  const oy = num(g.oy, 0)
  return { x: ox + Math.round((x - ox - meia) / T) * T + meia, y: oy + Math.round((y - oy - meia) / T) * T + meia }
}

export function encaixaPonto(x: number, y: number, g: Grade): Xy {
  const T = ladoDe(g)
  if (g.tipo === 'nenhum') return { x, y }
  const ox = num(g.ox, 0)
  const oy = num(g.oy, 0)
  if (g.tipo !== 'hex') return { x: ox + Math.round((x - ox) / T) * T, y: oy + Math.round((y - oy) / T) * T }
  const h = hexIJ(x, y, g, T)
  let melhor = { x, y }
  let dist = Infinity
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      for (const [px, py] of verticesHex(centroHex(h.i + di, h.j + dj, g, T), T)) {
        const dd = Math.hypot(x - px, y - py)
        if (dd < dist) {
          dist = dd
          melhor = { x: px, y: py }
        }
      }
    }
  }
  return melhor
}

function axial(h: { i: number; j: number }): { q: number; r: number } {
  return { q: h.i - (h.j - (((h.j % 2) + 2) % 2)) / 2, r: h.j }
}

export function distCasas(x0: number, y0: number, x1: number, y1: number, g: Grade): number {
  const T = ladoDe(g)
  const diag = g.diagonal || '121'
  if (g.tipo === 'hex') {
    if (diag === 'eu') return Math.hypot(x1 - x0, y1 - y0) / T
    const a = axial(hexIJ(x0, y0, g, T))
    const b = axial(hexIJ(x1, y1, g, T))
    const dq = a.q - b.q
    const dr = a.r - b.r
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2
  }
  const dx = Math.abs(x1 - x0) / T
  const dy = Math.abs(y1 - y0) / T
  if (g.tipo === 'nenhum' || diag === 'eu') return Math.hypot(dx, dy)
  const p = Math.round(dx)
  const q = Math.round(dy)
  const maior = Math.max(p, q)
  return diag === '1' ? maior : maior + Math.floor(Math.min(p, q) / 2)
}

export function distTrilha(t: readonly Pt[], g: Grade): number {
  let s = 0
  for (let i = 1; i < t.length; i++) s += distCasas(pt(t, i - 1)[0], pt(t, i - 1)[1], pt(t, i)[0], pt(t, i)[1], g)
  const u = t.at(-1) ?? ZERO
  return Math.max(s, distCasas(pt(t, 0)[0], pt(t, 0)[1], u[0], u[1], g))
}

export function distTexto(casas: number, g: Grade): string {
  const medida = (fmt(casas * escalaDe(g)) + ' ' + String(g.unidade || '')).trim()
  const n = fmt(casas)
  return medida + ' · ' + (n === '1' ? traduz('1 casa') : traduz('{{n}} casas', { n }))
}

/* ---------- FORMAS ---------- */

export function formaAberta(f: string | undefined): boolean {
  return f === 'linha' || f === 'livre'
}

export function ptsRetangulo(p: readonly Pt[]): Pt[] {
  return [
    [pt(p, 0)[0], pt(p, 0)[1]],
    [pt(p, 1)[0], pt(p, 0)[1]],
    [pt(p, 1)[0], pt(p, 1)[1]],
    [pt(p, 0)[0], pt(p, 1)[1]],
  ]
}

function distSeg(px: number, py: number, a: Pt, b: Pt): number {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const l = dx * dx + dy * dy
  const t = l ? limita(((px - a[0]) * dx + (py - a[1]) * dy) / l, 0, 1) : 0
  return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy))
}

export function dentroPoli(px: number, py: number, q: readonly Pt[]): boolean {
  let dentro = false
  let [jx, jy] = pt(q, q.length - 1)
  for (const [ix, iy] of q) {
    if (iy > py !== jy > py && px < ((jx - ix) * (py - iy)) / (jy - iy) + ix) dentro = !dentro
    jx = ix
    jy = iy
  }
  return dentro
}

export function raioToken(e: Elemento, T: number): number {
  return Math.max(4, (num(e.dados.tam, 1) * T) / 2)
}

function caixaDosPontos(p: readonly Pt[]): Caixa {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  for (const q of p) {
    b.x0 = Math.min(b.x0, q[0])
    b.y0 = Math.min(b.y0, q[1])
    b.x1 = Math.max(b.x1, q[0])
    b.y1 = Math.max(b.y1, q[1])
  }
  return b
}

export function caixaDe(e: Elemento, T: number): Caixa {
  const d = e.dados
  if (e.tipo === 'TOKEN') {
    const R = raioToken(e, T)
    const x = num(d.x, 0)
    const y = num(d.y, 0)
    return { x0: x - R, y0: y - R, x1: x + R, y1: y + R }
  }
  const p = d.pts ?? []
  if (!p.length) return { x0: 0, y0: 0, x1: 0, y1: 0 }
  if (d.forma === 'circulo' && p.length > 1) {
    const r = Math.hypot(pt(p, 1)[0] - pt(p, 0)[0], pt(p, 1)[1] - pt(p, 0)[1])
    return { x0: pt(p, 0)[0] - r, y0: pt(p, 0)[1] - r, x1: pt(p, 0)[0] + r, y1: pt(p, 0)[1] + r }
  }
  const b = caixaDosPontos(p)
  let folga = 0
  if (d.forma === 'marca') folga = 8
  else if (d.forma === 'traco') folga = num(d.larg, 70) / 2
  return { x0: b.x0 - folga, y0: b.y0 - folga, x1: b.x1 + folga, y1: b.y1 + folga }
}

function acertaContorno(wx: number, wy: number, q: readonly Pt[], tol: number, fecha: boolean): boolean {
  const n = fecha ? q.length : q.length - 1
  for (let i = 0; i < n; i++) {
    if (distSeg(wx, wy, pt(q, i), pt(q, (i + 1) % q.length)) <= tol) return true
  }
  return false
}

export function acertaDesenho(e: Elemento, wx: number, wy: number, z: number): boolean {
  const d = e.dados
  const p = d.pts ?? []
  const tol = Math.max(num(d.esp, 3) / 2 + 2, 8 / z)
  const cheio = num(d.preench, 0) > 0
  if (!p.length) return false
  if (d.forma === 'marca') return Math.hypot(wx - pt(p, 0)[0], wy - pt(p, 0)[1]) <= Math.max(10, 12 / z)
  if (p.length < 2) return false
  if (d.forma === 'linha' || d.forma === 'livre') return acertaContorno(wx, wy, p, tol, false)
  if (d.forma === 'circulo') {
    const r = Math.hypot(pt(p, 1)[0] - pt(p, 0)[0], pt(p, 1)[1] - pt(p, 0)[1])
    const dc = Math.hypot(wx - pt(p, 0)[0], wy - pt(p, 0)[1])
    return cheio ? dc <= r + tol : Math.abs(dc - r) <= tol
  }
  const q = d.forma === 'retangulo' ? ptsRetangulo(p) : p
  if (cheio && dentroPoli(wx, wy, q)) return true
  return acertaContorno(wx, wy, q, tol, true)
}

export function acertaParede(e: Elemento, wx: number, wy: number, z: number): boolean {
  return acertaContorno(wx, wy, e.dados.pts ?? [], Math.max(5, 9 / z), false)
}

export function acertaToken(e: Elemento, wx: number, wy: number, T: number): boolean {
  const R = raioToken(e, T)
  return Math.abs(wx - num(e.dados.x, 0)) <= R && Math.abs(wy - num(e.dados.y, 0)) <= R
}

export function afinaTraco(pts: Pt[]): Pt[] {
  if (pts.length <= MAX_PTS_TRACO) return pts
  const out: Pt[] = []
  for (let i = 0; i < MAX_PTS_TRACO; i++) out.push(pt(pts, Math.round((i * (pts.length - 1)) / (MAX_PTS_TRACO - 1))))
  return out
}

/* ---------- PAREDES E VISAO ---------- */

export function trechosDe(els: readonly Elemento[], visao: boolean): Trecho[] {
  const out: Trecho[] = []
  for (const e of els) {
    if (e.tipo !== 'PAREDE') continue
    const d = e.dados
    const k = d.kind || 'parede'
    if ((k === 'porta' && d.aberta) || (visao && k === 'janela')) continue
    const p = d.pts ?? []
    for (let i = 1; i < p.length; i++) out.push([pt(p, i - 1)[0], pt(p, i - 1)[1], pt(p, i)[0], pt(p, i)[1]])
  }
  return out
}

function colineares(s: Trecho, ax: number, ay: number, rx: number, ry: number, comp: number): boolean {
  const qx = s[0] - ax
  const qy = s[1] - ay
  if (Math.abs(qx * ry - qy * rx) > 1e-6 * comp) return false
  const t0 = (qx * rx + qy * ry) / (comp * comp)
  const t1 = ((s[2] - ax) * rx + (s[3] - ay) * ry) / (comp * comp)
  return Math.min(Math.max(t0, t1), 1) - Math.max(Math.min(t0, t1), 0) > 1e-6
}

function cruza(s: Trecho, a: Xy, b: Xy, origem: boolean, destino: boolean): boolean {
  const rx = b.x - a.x
  const ry = b.y - a.y
  const sx = s[2] - s[0]
  const sy = s[3] - s[1]
  const comp = Math.hypot(rx, ry)
  if (comp < 1e-9) return false
  const den = rx * sy - ry * sx
  if (Math.abs(den) < 1e-9 * comp * Math.max(1, Math.hypot(sx, sy))) return colineares(s, a.x, a.y, rx, ry, comp)
  const qx = s[0] - a.x
  const qy = s[1] - a.y
  const t = (qx * sy - qy * sx) / den
  const u = (qx * ry - qy * rx) / den
  const depoisDaOrigem = origem ? t > 1e-6 : t >= -1e-6
  const antesDoDestino = destino ? t < 1 - 1e-6 : t <= 1 + 1e-6
  return depoisDaOrigem && antesDoDestino && u >= -1e-6 && u <= 1 + 1e-6
}

export function livreTrecho(trechos: readonly Trecho[], a: Xy, b: Xy): boolean {
  return !trechos.some((s) => cruza(s, a, b, true, true))
}

function perto(trechos: readonly Trecho[], cx: number, cy: number, R: number): Trecho[] {
  return trechos.filter(
    (s) =>
      Math.max(s[0], s[2]) >= cx - R &&
      Math.min(s[0], s[2]) <= cx + R &&
      Math.max(s[1], s[3]) >= cy - R &&
      Math.min(s[1], s[3]) <= cy + R,
  )
}

function alcanceDoRaio(perto: readonly Trecho[], cx: number, cy: number, a: number, R: number): number {
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  let t = R
  for (const s of perto) {
    const sx = s[2] - s[0]
    const sy = s[3] - s[1]
    const den = dx * sy - dy * sx
    if (Math.abs(den) < 1e-12) continue
    const qx = s[0] - cx
    const qy = s[1] - cy
    const tt = (qx * sy - qy * sx) / den
    const u = (qx * dy - qy * dx) / den
    if (tt >= 0 && u >= 0 && u <= 1 && tt < t) t = tt
  }
  return t
}

export function poligonoVisao(cx: number, cy: number, R: number, trechos: readonly Trecho[]): Pt[] {
  const p = perto(trechos, cx, cy, R)
  const angs: number[] = []
  for (let i = 0; i < 72; i++) angs.push(-Math.PI + (i * Math.PI) / 36)
  for (const s of p) {
    for (const [x, y] of [
      [s[0], s[1]],
      [s[2], s[3]],
    ] as const) {
      const a = Math.atan2(y - cy, x - cx)
      angs.push(a - 0.0001, a, a + 0.0001)
    }
  }
  angs.sort((a, b) => a - b)
  return angs.map((a) => {
    const t = alcanceDoRaio(p, cx, cy, a, R)
    return [cx + Math.cos(a) * t, cy + Math.sin(a) * t]
  })
}

/* ---------- NEVOA ---------- */

function cruzVet(o: Pt, a: Pt, b: Pt): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
}

function metadeDoCasco(p: readonly Pt[]): Pt[] {
  const out: Pt[] = []
  for (const q of p) {
    while (out.length > 1 && cruzVet(out.at(-2) as Pt, out.at(-1) as Pt, q) <= 0) out.pop()
    out.push(q)
  }
  out.pop()
  return out
}

function casco(pts: readonly Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  return [...metadeDoCasco(p), ...metadeDoCasco([...p].reverse())]
}

function pontaPts(ponta: string | undefined, r: number): Pt[] {
  return ponta === 'losango'
    ? [
        [r, 0],
        [0, r],
        [-r, 0],
        [0, -r],
      ]
    : [
        [r, r],
        [-r, r],
        [-r, -r],
        [r, -r],
      ]
}

export function poligonosDoTraco(d: DadosElemento): Pt[][] {
  const p = d.pts ?? []
  const base = pontaPts(d.ponta, num(d.larg, 70) / 2)
  const out: Pt[][] = []
  if (p.length === 1) out.push(base.map((q) => [pt(p, 0)[0] + q[0], pt(p, 0)[1] + q[1]]))
  for (let i = 1; i < p.length; i++) {
    const c: Pt[] = []
    for (const q of base)
      c.push([pt(p, i - 1)[0] + q[0], pt(p, i - 1)[1] + q[1]], [pt(p, i)[0] + q[0], pt(p, i)[1] + q[1]])
    out.push(casco(c))
  }
  return out
}

function dentroTraco(d: DadosElemento, x: number, y: number): boolean {
  const p = d.pts ?? []
  if (!p.length) return false
  if (d.ponta === 'quadrado' || d.ponta === 'losango') return poligonosDoTraco(d).some((q) => dentroPoli(x, y, q))
  const r = num(d.larg, 70) / 2
  if (p.length === 1) return Math.hypot(x - pt(p, 0)[0], y - pt(p, 0)[1]) <= r
  for (let i = 1; i < p.length; i++) {
    if (distSeg(x, y, pt(p, i - 1), pt(p, i)) <= r) return true
  }
  return false
}

export function dentroFog(e: Elemento, x: number, y: number): boolean {
  const d = e.dados
  const p = d.pts ?? []
  if (d.forma === 'traco') return dentroTraco(d, x, y)
  if (p.length < 2) return false
  if (d.forma === 'circulo')
    return (
      Math.hypot(x - pt(p, 0)[0], y - pt(p, 0)[1]) <= Math.hypot(pt(p, 1)[0] - pt(p, 0)[0], pt(p, 1)[1] - pt(p, 0)[1])
    )
  if (d.forma === 'retangulo') {
    return (
      x >= Math.min(pt(p, 0)[0], pt(p, 1)[0]) &&
      x <= Math.max(pt(p, 0)[0], pt(p, 1)[0]) &&
      y >= Math.min(pt(p, 0)[1], pt(p, 1)[1]) &&
      y <= Math.max(pt(p, 0)[1], pt(p, 1)[1])
    )
  }
  return dentroPoli(x, y, p)
}

/* ---------- AREAS ---------- */

export type TipoArea = 'cone' | 'circulo' | 'linha'
export type Area = { tipo: TipoArea; a: Xy; b: Xy }
type FormaArea = { k: 'c'; x: number; y: number; r: number; txt: string } | { k: 'p'; pts: Pt[]; txt: string }

export function formaDaArea(a: Area, g: Grade): FormaArea | null {
  const T = ladoDe(g)
  const L = Math.hypot(a.b.x - a.a.x, a.b.y - a.a.y)
  if (L < 1) return null
  const ang = Math.atan2(a.b.y - a.a.y, a.b.x - a.a.x)
  const medida = (px: number) => (fmt((px / T) * escalaDe(g)) + ' ' + String(g.unidade || '')).trim()
  if (a.tipo === 'circulo') return { k: 'c', x: a.a.x, y: a.a.y, r: L, txt: traduz('raio {{n}}', { n: medida(L) }) }
  if (a.tipo === 'cone') {
    const meia = Math.atan(0.5)
    const R = L / Math.cos(meia)
    return {
      k: 'p',
      txt: medida(L),
      pts: [
        [a.a.x, a.a.y],
        [a.a.x + R * Math.cos(ang - meia), a.a.y + R * Math.sin(ang - meia)],
        [a.a.x + R * Math.cos(ang + meia), a.a.y + R * Math.sin(ang + meia)],
      ],
    }
  }
  const nx = (-Math.sin(ang) * T) / 2
  const ny = (Math.cos(ang) * T) / 2
  return {
    k: 'p',
    txt: medida(L),
    pts: [
      [a.a.x + nx, a.a.y + ny],
      [a.b.x + nx, a.b.y + ny],
      [a.b.x - nx, a.b.y - ny],
      [a.a.x - nx, a.a.y - ny],
    ],
  }
}

export function iniciais(n: string | undefined): string {
  return (
    String(n || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => primeiraLetra(p).toUpperCase())
      .join('') || '?'
  )
}
