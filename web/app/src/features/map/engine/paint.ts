import { t as traduz } from '@/shared/i18n/i18n'
import type { Graphics, Text } from 'pixi.js'
import {
  pt,
  caixaDe,
  centroHex,
  distTexto,
  distTrilha,
  distCasas,
  escalaDe,
  fmt,
  formaAberta,
  formaDaArea,
  ladoDe,
  livreTrecho,
  num,
  poligonosDoTraco,
  ptsRetangulo,
  trechosDe,
  verticesHex,
  type Caixa,
  type Elemento,
  type Grade,
  type Pt,
} from '@/features/map/map-geometry'
import { type Medida } from '@/features/map/map-options'
import { ehSel, gm, MP, trancadoPorSi } from '@/features/map/map-state'
import { corDoDesenho, type Cor, type Paleta } from './colors'

export type OpcoesTexto = { px: number; cor: Cor; fonte: string; peso?: string; alfa?: number }

export type Pincel = {
  g: Graphics
  z: number
  p: Paleta
  texto: (chave: string, s: string, o: OpcoesTexto) => Text
}

/* ---------- PRIMITIVAS ---------- */

export function caminho(g: Graphics, pts: readonly Pt[], fecha: boolean): Graphics {
  if (!pts.length) return g
  g.moveTo(pt(pts, 0)[0], pt(pts, 0)[1])
  for (let i = 1; i < pts.length; i++) g.lineTo(pt(pts, i)[0], pt(pts, i)[1])
  if (fecha) g.closePath()
  return g
}

export function tracejado(g: Graphics, pts: readonly Pt[], traco: number, vao: number, fecha = false): Graphics {
  const l: readonly Pt[] = fecha && pts.length > 2 ? [...pts, pt(pts, 0)] : pts
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = pt(l, i - 1)
    const [bx, by] = pt(l, i)
    const comp = Math.hypot(bx - ax, by - ay)
    if (comp < 1e-6) continue
    const ux = (bx - ax) / comp
    const uy = (by - ay) / comp
    for (let s = 0; s < comp; s += traco + vao) {
      const e = Math.min(comp, s + traco)
      g.moveTo(ax + ux * s, ay + uy * s).lineTo(ax + ux * e, ay + uy * e)
    }
  }
  return g
}

export function circuloPts(x: number, y: number, r: number, n = 48): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < n; i++)
    out.push([x + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2)])
  return out
}

function retPts(x: number, y: number, w: number, h: number): Pt[] {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]
}

export function rotulo(
  k: Pincel,
  chave: string,
  t: string,
  x: number,
  y: number,
  o: { cor?: Cor; fundo?: Cor; px?: number; topo?: boolean } = {},
): void {
  if (!t) return
  const { g, z, p } = k
  const px = o.px ?? 12
  const tx = k.texto(chave, t, { px, cor: o.cor ?? p.texto, fonte: p.fonte, peso: '600' })
  const pad = 4 / z
  const w = tx.width
  const h = tx.height
  const y0 = o.topo ? y : y - h / 2 - pad
  g.rect(x - w / 2 - pad, y0, w + pad * 2, h + pad * 2).fill({ color: (o.fundo ?? p.fundo).n, alpha: 0.92 })
  tx.anchor.set(0.5, 0)
  tx.position.set(x, y0 + pad)
}

export function cadeado(k: Pincel, x: number, y: number): void {
  const { g, z, p } = k
  const u = 1 / z
  g.rect(x, y, 14 * u, 14 * u).fill({ color: p.fundo.n })
  g.rect(x + 3 * u, y + 7 * u, 8 * u, 5 * u).fill({ color: p.texto.n })
  g.moveTo(x + 4.5 * u, y + 6 * u)
    .arc(x + 7 * u, y + 6 * u, 2.5 * u, Math.PI, 0)
    .stroke({ width: 1.5 * u, color: p.texto.n })
}

export function olhoFechado(k: Pincel, x: number, y: number): void {
  const { g, z, p } = k
  const u = 1 / z
  g.rect(x, y, 14 * u, 14 * u).fill({ color: p.fundo.n })
  g.ellipse(x + 7 * u, y + 7 * u, 5 * u, 3 * u).stroke({ width: 1.3 * u, color: p.texto.n })
  g.circle(x + 7 * u, y + 7 * u, 1.3 * u).stroke({ width: 1.3 * u, color: p.texto.n })
  g.moveTo(x + 2.5 * u, y + 11.5 * u)
    .lineTo(x + 11.5 * u, y + 2.5 * u)
    .stroke({ width: 1.3 * u, color: p.texto.n, cap: 'round' })
}

/* ---------- GRADE ---------- */

function gradeHex(g: Graphics, g0: Grade, T: number, vis: Caixa): boolean {
  const r = T / Math.sqrt(3)
  const dy = 1.5 * r
  const oy = num(g0.oy, 0)
  const ox = num(g0.ox, 0)
  const j0 = Math.floor((vis.y0 - oy - 2 * r) / dy)
  const j1 = Math.ceil((vis.y1 - oy) / dy)
  const i0 = Math.floor((vis.x0 - ox - T) / T)
  const i1 = Math.ceil((vis.x1 - ox) / T)
  if ((j1 - j0 + 1) * (i1 - i0 + 1) > 20000) return false
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) caminho(g, verticesHex(centroHex(i, j, g0, T), T), true)
  }
  return true
}

function gradeQuadrada(g: Graphics, g0: Grade, T: number, vis: Caixa): void {
  const ox = num(g0.ox, 0)
  const oy = num(g0.oy, 0)
  for (let x = ox + Math.ceil((vis.x0 - ox) / T) * T; x <= vis.x1; x += T) g.moveTo(x, vis.y0).lineTo(x, vis.y1)
  for (let y = oy + Math.ceil((vis.y0 - oy) / T) * T; y <= vis.y1; y += T) g.moveTo(vis.x0, y).lineTo(vis.x1, y)
}

export function grade(k: Pincel, g0: Grade, tela: Caixa, W: number, H: number): void {
  const T = ladoDe(g0)
  if (g0.tipo === 'nenhum' || T * k.z < 4) return
  const vis = { x0: Math.max(0, tela.x0), y0: Math.max(0, tela.y0), x1: Math.min(W, tela.x1), y1: Math.min(H, tela.y1) }
  if (vis.x1 <= vis.x0 || vis.y1 <= vis.y0) return
  const alfa = Math.min(1, Math.max(0, num(g0.opac, 0.35)))
  if (alfa <= 0) return
  if (g0.tipo === 'hex') {
    if (!gradeHex(k.g, g0, T, vis)) return
  } else gradeQuadrada(k.g, g0, T, vis)
  k.g.stroke({ width: 1 / k.z, color: k.p.grade.n, alpha: alfa })
}

/* ---------- DESENHO ---------- */

function formaDoDesenho(g: Graphics, forma: string | undefined, p: readonly Pt[]): void {
  if (forma === 'linha') {
    g.moveTo(pt(p, 0)[0], pt(p, 0)[1]).lineTo(pt(p, 1)[0], pt(p, 1)[1])
    return
  }
  if (forma === 'circulo') {
    g.circle(pt(p, 0)[0], pt(p, 0)[1], Math.hypot(pt(p, 1)[0] - pt(p, 0)[0], pt(p, 1)[1] - pt(p, 0)[1]))
    return
  }
  if (forma === 'livre') {
    caminho(g, p, false)
    return
  }
  caminho(g, forma === 'retangulo' ? ptsRetangulo(p) : p, true)
}

function selecaoTracejada(k: Pincel, b: Caixa, folga: number): void {
  const { g, z, p } = k
  const f = folga / z
  tracejado(g, retPts(b.x0 - f, b.y0 - f, b.x1 - b.x0 + 2 * f, b.y1 - b.y0 + 2 * f), 6 / z, 4 / z, true)
  g.stroke({ width: 2 / z, color: p.ouro.n })
}

export function desenho(k: Pincel, e: Elemento, T: number): void {
  const d = e.dados
  const p = d.pts ?? []
  if (!p.length || (d.forma !== 'marca' && p.length < 2)) return
  const { g, z } = k
  const c = corDoDesenho(d.cor, k.p)
  const alfa = e.visivel === false ? 0.5 : 1
  const b = caixaDe(e, T)
  if (d.forma === 'marca') {
    const [x, y] = pt(p, 0)
    caminho(
      g,
      [
        [x, y - 8 / z],
        [x + 7 / z, y],
        [x, y + 8 / z],
        [x - 7 / z, y],
      ],
      true,
    )
      .fill({ color: c.n, alpha: alfa })
      .stroke({ width: 1.5 / z, color: k.p.fundo.n, alpha: alfa })
  } else {
    formaDoDesenho(g, d.forma, p)
    const pre = num(d.preench, 0)
    if (pre > 0 && !formaAberta(d.forma)) g.fill({ color: c.n, alpha: alfa * pre })
    formaDoDesenho(g, d.forma, p)
    g.stroke({ width: Math.max(num(d.esp, 3), 1 / z), color: c.n, alpha: alfa, cap: 'round', join: 'round' })
  }
  const ty = d.forma === 'marca' ? pt(p, 0)[1] + 10 / z : (b.y0 + b.y1) / 2 - 6 / z
  rotulo(k, 'd' + e.id, d.rotulo ?? '', (b.x0 + b.x1) / 2, ty, { topo: d.forma === 'marca' })
  if (ehSel(e.id)) selecaoTracejada(k, b, 3)
  if (gm() && trancadoPorSi(e)) cadeado(k, b.x0 - 3 / z, b.y0 - 3 / z)
}

/* ---------- PAREDE E NEVOA ---------- */

export function parede(k: Pincel, e: Elemento, T: number): void {
  const d = e.dados
  const p = d.pts ?? []
  const tipo = d.kind || 'parede'
  if (!gm() || MP.comoJogador || p.length < 2) return
  const { g, z } = k
  let cor = k.p.ouro
  if (tipo === 'parede') cor = k.p.perigo
  else if (tipo === 'porta' && d.aberta) cor = k.p.ok
  const larg = Math.max(tipo === 'porta' ? 5 : 3, 2 / z)
  if (tipo === 'janela') tracejado(g, p, 2 / z, 5 / z)
  else if (tipo === 'porta' && d.aberta) tracejado(g, p, 8 / z, 6 / z)
  else caminho(g, p, false)
  g.stroke({ width: larg, color: cor.n, cap: 'round', join: 'round' })
  const b = caixaDe(e, T)
  if (ehSel(e.id)) {
    for (const q of p) g.rect(q[0] - 3 / z, q[1] - 3 / z, 6 / z, 6 / z).fill({ color: k.p.ouro.n })
    selecaoTracejada(k, b, 4)
  }
  if (trancadoPorSi(e)) cadeado(k, b.x0 - 4 / z, b.y0 - 4 / z)
}

export function formaDeNevoa(k: Pincel, e: Elemento, T: number, fogLigada: boolean): void {
  const d = e.dados
  const p = d.pts ?? []
  if (!gm() || MP.comoJogador || !fogLigada || p.length < (d.forma === 'traco' ? 1 : 2)) return
  const sel = ehSel(e.id)
  if (d.forma === 'traco' && !sel) return
  const { g, z } = k
  const contorno = (): Pt[] => {
    if (d.forma === 'traco') return p.length === 1 ? [pt(p, 0), [pt(p, 0)[0] + 0.01, pt(p, 0)[1]]] : p
    if (d.forma === 'circulo')
      return circuloPts(pt(p, 0)[0], pt(p, 0)[1], Math.hypot(pt(p, 1)[0] - pt(p, 0)[0], pt(p, 1)[1] - pt(p, 0)[1]))
    return d.forma === 'retangulo' ? ptsRetangulo(p) : p
  }
  const pts = contorno()
  const fecha = d.forma !== 'traco'
  tracejado(g, pts, d.revela ? 10 / z : 3 / z, 5 / z, fecha)
  g.stroke({ width: 1.5 / z, color: (d.revela ? k.p.ok : k.p.perigo).n })
  if (sel) {
    caminho(g, pts, fecha).stroke({ width: 3 / z, color: k.p.ouro.n })
    if (d.forma === 'traco')
      for (const q of poligonosDoTraco(d)) caminho(g, q, true).stroke({ width: 1 / z, color: k.p.ouro.n, alpha: 0.5 })
  }
  if (trancadoPorSi(e)) {
    const b = caixaDe(e, T)
    cadeado(k, b.x0 - 3 / z, b.y0 - 3 / z)
  }
}

/* ---------- MEDIDAS ---------- */

function textoDaMedida(a: Medida, g0: Grade): { texto: string; passa: boolean } {
  const casas = a.trilha ? distTrilha(a.trilha, g0) : distCasas(a.x0, a.y0, a.x1, a.y1, g0)
  let texto = distTexto(casas, g0)
  let passa = false
  const d = a.el?.dados
  if (d && !gm() && num(d.desl, 0) > 0) {
    const resta = num(d.desl, 0) - num(d.usado, 0)
    const custo = casas * escalaDe(g0)
    passa = custo > resta + 0.000001
    const u = String(g0.unidade || '')
    texto +=
      ' · ' +
      (passa
        ? traduz('passa {{n}}', { n: fmt(custo - resta) + ' ' + u })
        : traduz('restam {{n}}', { n: fmt(resta - custo) + ' ' + u }))
  }
  if (a.visao && gm()) {
    const t = trechosDe(MP.els, true)
    if (t.length) {
      const ve = livreTrecho(t, { x: a.x0, y: a.y0 }, { x: a.x1, y: a.y1 })
      texto += ' · ' + (ve ? traduz('visão livre') : traduz('visão bloqueada'))
      passa = !ve
    }
  }
  if (a.semCaminho) return { texto: traduz('Sem caminho: há parede'), passa: true }
  if (a.contorno) texto += ' · ' + traduz('contornando a parede')
  return { texto, passa }
}

export function medida(k: Pincel, a: Medida, g0: Grade, chave: string): void {
  const { g, z } = k
  const r = textoDaMedida(a, g0)
  const cor = r.passa ? k.p.perigo : k.p.ouro
  const pts: Pt[] = a.trilha ?? [
    [a.x0, a.y0],
    [a.x1, a.y1],
  ]
  tracejado(g, pts, 8 / z, 5 / z).stroke({ width: 2 / z, color: cor.n })
  for (const q of [
    [a.x0, a.y0],
    [a.x1, a.y1],
  ] as Pt[])
    g.circle(q[0], q[1], 4 / z).fill({ color: cor.n })
  if (a.destino) {
    const s = a.destino
    g.rect(s.x - s.R, s.y - s.R, 2 * s.R, 2 * s.R).stroke({ width: 2 / z, color: cor.n })
  }
  const mx = a.trilha ? a.x1 : (a.x0 + a.x1) / 2
  const my = a.trilha ? a.y1 - 14 / z : (a.y0 + a.y1) / 2
  rotulo(k, chave, r.texto, mx, my)
}

export function area(k: Pincel, g0: Grade): void {
  const a = MP.area
  const f = a && formaDaArea(a, g0)
  if (!a || !f) return
  const { g, z, p } = k
  const pts = f.k === 'c' ? circuloPts(f.x, f.y, f.r, 64) : f.pts
  caminho(g, pts, true).fill({ color: p.ouro.n, alpha: 0.18 })
  tracejado(g, pts, 8 / z, 5 / z, true).stroke({ width: 2 / z, color: p.ouro.n })
  g.circle(a.a.x, a.a.y, 4 / z).fill({ color: p.ouro.n })
  rotulo(k, 'area', f.txt, a.b.x, a.b.y + 8 / z, { topo: true })
}
