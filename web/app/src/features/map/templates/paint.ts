import { type Acaso, bola, corTema, paleta, type Pincel, pintorDoChao, rgb, rr } from './paint-base'
import { OBJ } from './paint-objects'
import { type Aresta, arestas, hash, type Planta, U } from './plan'

/* ---------- PAREDES, TOKENS E O MAPA INTEIRO ---------- */

const PAREDE: Record<string, [string, string]> = {
  pedra: ['#4d4842', '#8a837a'],
  madeira: ['#4a3120', '#80593a'],
  metal: ['#353c45', '#9aa6b2'],
  tijolo: ['#6a3626', '#a2604a'],
  concreto: ['#55524d', '#a29f99'],
  rocha: ['#25211d', '#4a443e'],
  cerca: ['#5a3b22', '#8f6a44'],
  amurada: ['#5b3a20', '#94683f'],
}
const PAREDE_PADRAO: [string, string] = ['#4d4842', '#8a837a']

function pintaPorta(g: Pincel, a: Aresta, cor: [string, string]): void {
  const c = g.ctx
  const x0 = a.a[0] * U
  const y0 = a.a[1] * U
  const x1 = a.b[0] * U
  const y1 = a.b[1] * U
  const vert = x0 === x1
  const ehMetal = a.est === 'metal'
  const corP = ehMetal ? '#6f7b88' : '#7b4e2c'
  c.fillStyle = g.cor(cor[0])
  if (vert) {
    c.fillRect(x0 - U * 0.11, y0, U * 0.22, U * 0.08)
    c.fillRect(x0 - U * 0.11, y1 - U * 0.08, U * 0.22, U * 0.08)
    rr(c, [x0 - U * 0.07, y0 + U * 0.08, U * 0.14, U * 0.84], 2, g.cor(corP), g.cor(corP, -0.5), U * 0.02)
  } else {
    c.fillRect(x0, y0 - U * 0.11, U * 0.08, U * 0.22)
    c.fillRect(x1 - U * 0.08, y0 - U * 0.11, U * 0.08, U * 0.22)
    rr(c, [x0 + U * 0.08, y0 - U * 0.07, U * 0.84, U * 0.14], 2, g.cor(corP), g.cor(corP, -0.5), U * 0.02)
  }
  if (!ehMetal) return
  c.fillStyle = g.cor('#e0b341')
  if (vert) c.fillRect(x0 - U * 0.02, y0 + U * 0.1, U * 0.04, U * 0.8)
  else c.fillRect(x0 + U * 0.1, y0 - U * 0.02, U * 0.8, U * 0.04)
}

function traco(c: CanvasRenderingContext2D, a: Aresta, cor: string, lw: number): void {
  c.strokeStyle = cor
  c.lineWidth = lw
  c.beginPath()
  c.moveTo(a.a[0] * U, a.a[1] * U)
  c.lineTo(a.b[0] * U, a.b[1] * U)
  c.stroke()
}

function pintaCerca(g: Pincel, a: Aresta, cor: [string, string]): void {
  const c = g.ctx
  const x0 = a.a[0] * U
  const y0 = a.a[1] * U
  const x1 = a.b[0] * U
  const y1 = a.b[1] * U
  traco(c, a, g.cor(cor[0]), U * 0.05)
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / U))
  c.fillStyle = g.cor(cor[1])
  for (let i = 0; i <= n; i++)
    c.fillRect(x0 + ((x1 - x0) * i) / n - U * 0.06, y0 + ((y1 - y0) * i) / n - U * 0.06, U * 0.12, U * 0.12)
}

function pintaTrecho(g: Pincel, a: Aresta): void {
  const c = g.ctx
  const cor = PAREDE[a.est] ?? PAREDE_PADRAO
  if (a.k === 'porta') pintaPorta(g, a, cor)
  else if (a.est === 'cerca') pintaCerca(g, a, cor)
  else if (a.est === 'amurada') {
    traco(c, a, g.cor(cor[0]), U * 0.16)
    traco(c, a, g.cor(cor[1]), U * 0.06)
  } else if (a.k === 'janela') {
    traco(c, a, g.cor(cor[0]), U * 0.2)
    traco(c, a, g.cor('#a9cfe0'), U * 0.07)
  } else {
    traco(c, a, g.cor(cor[0]), U * 0.22)
    traco(c, a, g.cor(cor[1]), U * 0.05)
  }
}

function pintaParedes(g: Pincel, lista: Aresta[]): void {
  const c = g.ctx
  c.save()
  c.lineCap = 'square'
  c.save()
  c.globalAlpha = 0.3
  c.strokeStyle = '#000'
  c.lineWidth = U * 0.36
  for (const a of lista) {
    if (a.k === 'parede' && a.est !== 'cerca') {
      c.beginPath()
      c.moveTo(a.a[0] * U + U * 0.04, a.a[1] * U + U * 0.05)
      c.lineTo(a.b[0] * U + U * 0.04, a.b[1] * U + U * 0.05)
      c.stroke()
    }
  }
  c.restore()
  for (const a of lista) pintaTrecho(g, a)
  c.restore()
}

function acasoDaCasa(p: Planta, cx: number, cy: number): Acaso {
  const s = p.semente || 1
  return (n) => hash(cx * 31 + n, cy * 17 + n * 7, s)
}

const POR_BAIXO = new Set(['tapete', 'estrado', 'palco', 'trilho', 'faixa', 'zebra'])

function pintaTokens(ctx: CanvasRenderingContext2D, p: Planta): void {
  const ouro = rgb(corTema('--gold', '#c9a04a'))
  const sangue = rgb(corTema('--blood', '#a3302a'))
  for (const t of p.tokens)
    bola(ctx, (t.x + t.tam / 2) * U, (t.y + t.tam / 2) * U, t.tam * U * 0.38, t.npc ? sangue : ouro, '#000', U * 0.06)
}

export function pinta(cv: HTMLCanvasElement, p: Planta, escala: number, comTokens: boolean): void {
  cv.width = Math.max(1, Math.round(p.cols * U * escala))
  cv.height = Math.max(1, Math.round(p.rows * U * escala))
  const ctx = cv.getContext('2d')
  if (!ctx) return
  const g: Pincel = { ctx, cor: paleta() }
  ctx.save()
  ctx.scale(escala, escala)
  for (let y = 0; y < p.rows; y++) {
    for (let x = 0; x < p.cols; x++)
      pintorDoChao(p.mat.get(x, y))({ g, X: x * U, Y: y * U, T: U, h: acasoDaCasa(p, x, y), cx: x, cy: y })
  }
  const ordem = [...p.objs.filter((o) => POR_BAIXO.has(o.t)), ...p.objs.filter((o) => !POR_BAIXO.has(o.t))]
  for (const o of ordem) OBJ[o.t]?.(g, o.x * U, o.y * U, o.w * U, o.h * U, o.o)
  pintaParedes(g, arestas(p))
  if (comTokens) pintaTokens(ctx, p)
  ctx.restore()
}
