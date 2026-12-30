import { luz, tela } from '@/immersion/kit/paint'
import { entre, type Cruzando, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- O DRAGAO VISTO DE BAIXO ---------- */

const PASSOS = 34

function largura(u: number): number {
  const corpo = Math.exp(-(((u - 0.6) / 0.13) ** 2)) * 0.052
  const rabo = Math.min(1, u / 0.5) ** 1.4 * 0.024
  const pescoco = u > 0.66 ? 0.019 : 0
  const cabeca = Math.exp(-(((u - 0.965) / 0.026) ** 2)) * 0.021
  return Math.max(rabo * (u < 0.62 ? 1 : 0), pescoco) + corpo + cabeca
}

function espinha(u: number, t: number): [number, number] {
  const solta = (1 - u) ** 1.5
  return [
    u - 0.6,
    Math.sin(t * 2.1 - (1 - u) * 5.2) * 0.13 * solta + Math.sin(t * 1.05 + u * 4) * 0.014 * (u > 0.7 ? 1 : 0),
  ]
}

function asa(g: CanvasRenderingContext2D, s: number, bate: number): void {
  const f = (0.8 + 0.2 * Math.cos(bate)) * s
  const vai = -0.05 * Math.sin(bate)
  const pulso: [number, number] = [0.17 + vai, 0.27 * f]
  const dedos: [number, number][] = [
    [0.045 + vai * 2.4, 0.65 * f],
    [-0.11 + vai * 2.1, 0.58 * f],
    [-0.21 + vai * 1.5, 0.43 * f],
    [-0.25 + vai, 0.27 * f],
  ]
  g.beginPath()
  g.moveTo(0.1, 0.02 * s)
  g.quadraticCurveTo(0.1, 0.13 * f, pulso[0], pulso[1])
  const [p0] = dedos as [[number, number]]
  g.quadraticCurveTo(0.17 + vai, 0.5 * f, p0[0], p0[1])
  for (let i = 1; i < dedos.length; i++) {
    const [a, b] = dedos[i - 1] as [number, number]
    const [x, y] = dedos[i] as [number, number]
    g.quadraticCurveTo(
      (a + x) / 2 + (pulso[0] - (a + x) / 2) * 0.34,
      (b + y) / 2 + (pulso[1] - (b + y) / 2) * 0.34,
      x,
      y,
    )
  }
  g.quadraticCurveTo(-0.13, 0.13 * f, -0.17, 0.02 * s)
  g.closePath()
  g.fill()
  for (const [x, y] of dedos) {
    g.beginPath()
    g.moveTo(pulso[0], pulso[1])
    g.quadraticCurveTo((pulso[0] + x) / 2 + 0.02, (pulso[1] + y) / 2 + 0.012 * s, x, y)
    g.stroke()
  }
}

function corpo(g: CanvasRenderingContext2D, t: number): void {
  const cima: [number, number][] = []
  const baixo: [number, number][] = []
  for (let i = 0; i <= PASSOS; i++) {
    const u = i / PASSOS
    const [x, y] = espinha(u, t)
    const [x2, y2] = espinha(Math.min(1, u + 0.02), t)
    const d = Math.hypot(x2 - x, y2 - y) || 1
    const l = largura(u)
    cima.push([x - ((y2 - y) / d) * l, y + ((x2 - x) / d) * l])
    baixo.unshift([x + ((y2 - y) / d) * l, y - ((x2 - x) / d) * l])
  }
  g.beginPath()
  for (const [i, [x, y]] of [...cima, ...baixo].entries()) {
    if (i) g.lineTo(x, y)
    else g.moveTo(x, y)
  }
  g.closePath()
  g.fill()
  const [px, py] = espinha(0, t)
  const [ax, ay] = espinha(0.04, t)
  g.save()
  g.translate(px, py)
  g.rotate(Math.atan2(ay - py, ax - px))
  g.beginPath()
  g.moveTo(0.035, 0)
  g.quadraticCurveTo(0.002, 0.034, -0.055, 0)
  g.quadraticCurveTo(0.002, -0.034, 0.035, 0)
  g.fill()
  g.restore()
  const [hx, hy] = espinha(0.955, t)
  for (const s of [1, -1]) {
    g.beginPath()
    g.moveTo(hx, hy + 0.012 * s)
    g.quadraticCurveTo(hx - 0.03, hy + 0.034 * s, hx - 0.075, hy + 0.03 * s)
    g.stroke()
    g.beginPath()
    g.moveTo(-0.12, 0.03 * s)
    g.quadraticCurveTo(-0.17, 0.09 * s, -0.24, 0.075 * s)
    g.stroke()
  }
}

/* ---------- A SOMBRA QUE PASSA ---------- */

export function sobrevoo(c: ContextoAmbiente): Passagem {
  const L = 420
  const papel = tela(L, L, () => undefined)
  const g = papel.getContext('2d')
  const fogo = luz(c, 'warn', 0, 128)
  const cor = c.cor(c.claro ? 'fg3' : 'bg', 1)
  function desenha({ ctx, w, h, t, p, lado, sorteio }: Cruzando): void {
    if (!g) return
    const bate = t * 3.3 + Math.sin(t * 0.8) * 0.8
    g.clearRect(0, 0, L, L)
    g.save()
    g.translate(L * 0.5, L * 0.5)
    g.scale(L * 0.74, L * 0.74)
    g.fillStyle = cor
    g.strokeStyle = cor
    g.lineWidth = 0.011
    g.lineCap = 'round'
    corpo(g, t)
    asa(g, 1, bate)
    asa(g, -1, bate)
    g.restore()
    const tam = Math.max(300, Math.min(900, Math.min(w, h * 1.5) * 0.66))
    const x = lado > 0 ? -tam * 0.6 + (w + tam * 1.2) * p : w + tam * 0.6 - (w + tam * 1.2) * p
    const y = h * (0.26 + sorteio * 0.26) + Math.sin(p * Math.PI) * h * 0.1 * (sorteio > 0.5 ? -1 : 1)
    const forca = entre(p, 0, 0.12) * entre(p, 1, 0.88)
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    ctx.globalAlpha = forca * (c.claro ? 0.1 : 0.34)
    ctx.drawImage(fogo, x - tam * 0.75, y - tam * 0.6, tam * 1.5, tam * 1.2)
    ctx.globalCompositeOperation = 'source-over'
    ctx.translate(x, y)
    ctx.rotate(Math.cos(p * Math.PI) * 0.16 * (sorteio > 0.5 ? -1 : 1) * lado)
    ctx.scale(lado, 1)
    ctx.globalAlpha = forca * (c.claro ? 0.26 : 0.8)
    ctx.drawImage(papel, -tam / 2, -tam / 2, tam, tam)
    ctx.globalAlpha = forca * (c.claro ? 0.08 : 0.2)
    ctx.drawImage(papel, -tam * 0.515, -tam * 0.515, tam * 1.03, tam * 1.03)
  }
  return { dura: 11, desenha }
}
