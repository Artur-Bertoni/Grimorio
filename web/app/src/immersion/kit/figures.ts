import type { ContextoAmbiente, TokenCor } from '@/immersion/types'
import { nevoa, tela } from './paint'
import type { Cruzando } from './passage'

/* ---------- FITAS: TENTACULO, CAUDA, PERNA, GALHO ---------- */

export type Ponto = readonly [number, number]

export function fita(g: CanvasRenderingContext2D, pts: readonly Ponto[], larg: (u: number) => number): void {
  const n = pts.length - 1
  if (n < 1) return
  const cima: Ponto[] = []
  const baixo: Ponto[] = []
  for (let i = 0; i <= n; i++) {
    const [x, y] = pts[i] as Ponto
    const [ax, ay] = pts[Math.max(0, i - 1)] as Ponto
    const [bx, by] = pts[Math.min(n, i + 1)] as Ponto
    const d = Math.hypot(bx - ax, by - ay) || 1
    const l = larg(i / n)
    cima.push([x - ((by - ay) / d) * l, y + ((bx - ax) / d) * l])
    baixo.unshift([x + ((by - ay) / d) * l, y - ((bx - ax) / d) * l])
  }
  const volta = [...cima, ...baixo]
  g.beginPath()
  const [a0, b0] = volta as [Ponto, Ponto]
  g.moveTo((a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2)
  for (let i = 1; i <= volta.length; i++) {
    const p = volta[i % volta.length] as Ponto
    const q = volta[(i + 1) % volta.length] as Ponto
    g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
  }
  g.closePath()
  g.fill()
}

/* ---------- BICHO DE QUATRO PATAS ---------- */

type Perna = { em: Ponto; coxa: number; canela: number; pe: number; larg: number; atras?: boolean }

export type Bicho = {
  tronco: Path2D
  cabeca: Path2D
  chifres?: Path2D
  pivo: Ponto
  pernas: readonly [Perna, Perna]
  passada: number
  dobra: number
  rabo?: { em: Ponto; l: number; larg: number; ang: number; balanca: number }
}

function perna(g: CanvasRenderingContext2D, p: Perna, b: Bicho, fase: number): void {
  const vai = Math.sin(fase) * b.passada
  const sobe = Math.max(0, Math.cos(fase)) * b.dobra
  const s = p.atras ? 1 : -1
  const a1 = vai + (p.atras ? -0.22 : 0.08) + sobe * 0.35 * -s
  const jx = p.em[0] + Math.sin(a1) * p.coxa
  const jy = p.em[1] + Math.cos(a1) * p.coxa
  const a2 = a1 + (p.atras ? 0.42 : -0.12) * 1 - sobe
  const cx = jx - Math.sin(-a2) * p.canela * 0.98 - (p.atras ? p.canela * 0.12 : 0)
  const cy = jy + Math.cos(a2) * p.canela
  fita(
    g,
    [
      [p.em[0], p.em[1] - p.larg * 0.6],
      [(p.em[0] + jx) / 2, (p.em[1] + jy) / 2],
      [jx, jy],
      [(jx + cx) / 2, (jy + cy) / 2],
      [cx, cy],
      [cx + p.pe, cy + p.pe * 0.18 + sobe * p.pe * 0.6],
    ],
    (u) => p.larg * (u < 0.4 ? 1 - u * 1.65 : Math.max(0.2, 0.34 - (u - 0.4) * 0.14)),
  )
}

export function anda(g: CanvasRenderingContext2D, b: Bicho, fase: number, cabeca = 0, trota = 0): void {
  const pula = Math.abs(Math.sin(fase)) * trota
  g.save()
  g.translate(0, -pula)
  const [tras, frente] = b.pernas
  perna(g, tras, b, fase + Math.PI)
  perna(g, frente, b, fase + Math.PI * 1.5)
  if (b.rabo) {
    const { em, l, larg, ang, balanca } = b.rabo
    const pts: Ponto[] = []
    let x = em[0]
    let y = em[1]
    let a = ang
    for (let i = 0; i <= 8; i++) {
      pts.push([x, y])
      a += Math.sin(fase * 0.5 - i * 0.5) * balanca + 0.03
      x -= Math.cos(a) * (l / 8)
      y += Math.sin(a) * (l / 8)
    }
    fita(g, pts, (u) => larg * Math.sin(Math.min(1, 0.12 + u * 0.95) * Math.PI) ** 0.7)
  }
  g.fill(b.tronco)
  g.save()
  g.translate(b.pivo[0], b.pivo[1])
  g.rotate(cabeca + Math.sin(fase * 2) * 0.03)
  g.translate(-b.pivo[0], -b.pivo[1])
  g.fill(b.cabeca)
  if (b.chifres) g.stroke(b.chifres)
  g.restore()
  perna(g, tras, b, fase)
  perna(g, frente, b, fase + Math.PI * 0.5)
  g.restore()
}

export const CERVO: Bicho = {
  tronco: new Path2D(
    'M-53-79C-54-92-40-98-24-95-6-92 10-92 24-97 38-99 48-89 47-76 46-63 35-56 20-55 4-54-12-61-27-62-38-59-50-58-53-68Z',
  ),
  cabeca: new Path2D(
    'M20-92C33-102 40-116 46-131 45-137 39-142 34-146 42-147 49-144 53-140 57-143 62-143 67-139L80-130C84-127 82-122 78-123L65-122C61-112 57-94 46-76 36-70 24-79 20-92Z',
  ),
  chifres: new Path2D(
    'M55-141C52-156 40-160 42-180M46-162C38-164 33-170 31-178M43-172C48-178 49-184 48-192M58-141C62-156 58-166 66-184M61-158C68-160 73-166 74-174M63-170C58-176 57-182 58-190',
  ),
  pivo: [36, -84],
  pernas: [
    { em: [-42, -70], coxa: 32, canela: 38, pe: 4, larg: 13, atras: true },
    { em: [33, -66], coxa: 30, canela: 34, pe: 4, larg: 9 },
  ],
  passada: 0.36,
  dobra: 0.62,
  rabo: { em: [-51, -86], l: 13, larg: 3.4, ang: 0.9, balanca: 0.03 },
}

export const RAPOSA: Bicho = {
  tronco: new Path2D(
    'M-46-41C-46-52-34-56-18-54 0-52 16-54 30-55 42-54 45-44 42-36 36-27 20-28 4-30-12-34-28-28-40-30Z',
  ),
  cabeca: new Path2D(
    'M24-52C32-58 38-64 44-67L43-79C48-77 51-73 53-69L58-70 60-80C64-76 65-70 64-65L80-55C82-53 80-51 77-51L62-49C56-44 50-36 42-34 32-36 26-42 24-52Z',
  ),
  pivo: [34, -48],
  pernas: [
    { em: [-34, -37], coxa: 17, canela: 19, pe: 5, larg: 8.5, atras: true },
    { em: [31, -36], coxa: 17, canela: 18, pe: 5, larg: 6 },
  ],
  passada: 0.52,
  dobra: 0.8,
  rabo: { em: [-42, -45], l: 56, larg: 9.5, ang: 0.32, balanca: 0.07 },
}

export const LOBO: Bicho = {
  tronco: new Path2D(
    'M-56-62C-57-75-44-80-26-77-6-74 10-78 26-83 42-86 54-74 50-58 46-44 28-42 12-46-8-52-26-46-42-46-52-48-56-54-56-62Z',
  ),
  cabeca: new Path2D(
    'M18-80C28-90 38-96 48-99L46-114C52-111 56-106 58-101L64-102 67-113C71-108 72-101 71-96L92-84C95-81 93-78 89-78L78-77 86-73C84-70 78-69 72-70 66-62 58-54 46-50 32-52 20-64 18-80Z',
  ),
  pivo: [34, -72],
  pernas: [
    { em: [-42, -57], coxa: 27, canela: 29, pe: 6, larg: 12, atras: true },
    { em: [34, -55], coxa: 27, canela: 27, pe: 6, larg: 9 },
  ],
  passada: 0.4,
  dobra: 0.66,
  rabo: { em: [-52, -68], l: 46, larg: 6.5, ang: 0.95, balanca: 0.05 },
}

/* ---------- PASSARO BATENDO ASA ---------- */

export function passaro(g: CanvasRenderingContext2D, bate: number, dedos = 5): void {
  const sobe = Math.sin(bate)
  const dobra = Math.cos(bate) * 0.5
  for (const s of [-1, 1]) {
    const prof = s < 0 ? 0.82 : 1
    const px = -2 + s * 2
    const cx = px - 4
    const cy = -sobe * 21 * prof
    const tx = px - 17 - dobra * 6
    const ty = cy - sobe * 17 * prof + dobra * 13
    g.beginPath()
    g.moveTo(9, -1.5)
    g.quadraticCurveTo(8, cy * 0.55, cx + 5, cy)
    g.quadraticCurveTo(tx + 10, ty - 2, tx, ty)
    for (let i = 1; i <= dedos; i++) {
      const u = i / (dedos + 1)
      const x = tx + (-14 - tx) * u * 0.7 - 2
      const y = ty + (1 - ty) * u
      g.lineTo(x + 3.4, y - 1.6 + sobe)
      g.lineTo(x - 1.6, y + 2.2 - sobe * 2)
    }
    g.quadraticCurveTo(-12, 0, -9, 1.5)
    g.closePath()
    g.fill()
  }
  g.fill(CORPO_DO_PASSARO)
}

const CORPO_DO_PASSARO = new Path2D(
  'M20 0.6L15-1.4C13-3.6 9-3.8 6-2.6 0-2.8-8-2.2-14-0.4L-27 2.2-26 3.6-22 3.4-23 5-14 3.4C-6 4.6 4 4.6 10 2.6L15 1.6Z',
)

/* ---------- ATRAVESSAR A TELA ---------- */

export function cruza(q: Cruzando, tam: number): number {
  const total = q.w + tam * 1.4
  return q.lado > 0 ? -tam * 0.7 + total * q.p : q.w + tam * 0.7 - total * q.p
}

/* ---------- ACASO FIXO ---------- */

export function semente(n: number): () => number {
  let s = Math.max(1, Math.round(n)) % 2147483647
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/* ---------- VULTO CONTRA A LUZ ---------- */

type Luzes = { halo: TokenCor; corpo?: TokenCor; fio: TokenCor; forca?: number }
type Onde = { x: number; y: number; k: number; lado: number; alfa: number; halo: number; sobe?: number; gira?: number }

export function vulto(c: ContextoAmbiente, l: Luzes) {
  const halo = nevoa(c, l.halo)
  const corpo = c.cor(c.claro ? 'fg3' : (l.corpo ?? 'bg'), 1)
  const fio = c.cor(l.fio, 1)
  const forca = l.forca ?? 0.24
  let recorte: HTMLCanvasElement | null = null
  return (g: CanvasRenderingContext2D, o: Onde, desenha: () => void): void => {
    if (!c.claro && o.halo > 0) {
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = o.alfa * forca
      g.drawImage(halo, o.x - o.halo, o.y - (o.sobe ?? 0) - o.halo * 0.72, o.halo * 2, o.halo * 1.44)
      g.globalCompositeOperation = 'source-over'
    }
    const passa = (cor: string, dx: number, dy: number, a: number) => {
      g.save()
      g.translate(o.x + dx, o.y + dy)
      if (o.gira) g.rotate(o.gira)
      g.scale(o.lado * o.k, o.k)
      g.fillStyle = cor
      g.strokeStyle = cor
      g.globalAlpha = a
      desenha()
      g.restore()
    }
    if (!c.claro) passa(fio, 0, -1.3, o.alfa * 0.55)
    if (!c.claro) {
      passa(corpo, 0, 0, o.alfa * 0.96)
      return
    }
    const { width, height } = g.canvas
    if (recorte?.width !== width || recorte.height !== height) recorte = tela(width, height, () => {})
    const r = recorte.getContext('2d')
    if (!r) return
    r.setTransform(1, 0, 0, 1, 0, 0)
    r.clearRect(0, 0, width, height)
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    r.drawImage(g.canvas, 0, 0)
    g.clearRect(0, 0, width, height)
    g.restore()
    passa(corpo, 0, 0, 1)
    g.save()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = o.alfa * 0.4
    g.globalCompositeOperation = 'copy'
    g.drawImage(g.canvas, 0, 0)
    g.globalCompositeOperation = 'destination-over'
    g.globalAlpha = 1
    g.drawImage(recorte, 0, 0)
    g.restore()
  }
}
