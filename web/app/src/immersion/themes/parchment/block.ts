import { sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'

/* ---------- UMA PENA INVISIVEL FAZ UM ARABESCO NO PE ---------- */

type Passo = { x: number; y: number; l: number }

function volta(largura: number, alto: number): Passo[] {
  const l: Passo[] = []
  const n = 260
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const laco = Math.sin(u * Math.PI)
    const x = u * largura + Math.sin(u * 25) * alto * 0.85 * laco
    const y = -Math.cos(u * 25) * alto * 0.42 * laco - Math.sin(u * 6.283) * alto * 0.14
    const antes = l.at(-1)
    const desce = antes ? Math.max(0, y - antes.y) : 0
    l.push({ x, y, l: 0.5 + Math.min(1.9, desce * 1.5) })
  }
  return l
}

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const alto = Math.min(24, h * 0.18)
  const larg = Math.min(240, w * 0.5)
  const traco = volta(larg, alto)
  const x0 = w - larg - 16
  const y0 = h - alto * 0.72 - 5
  const pingos = Array.from({ length: 5 }, () => ({ u: sorte(0.1, 0.95), d: sorte(6, 13), s: sorte(0.6, 1.5) }))

  return ({ ctx, t, p }) => {
    const feito = 1 - (1 - Math.min(1, t / 3.4)) ** 2
    const ate = Math.floor(feito * (traco.length - 1))
    ctx.strokeStyle = c.cor('blood-dim', 1)
    ctx.fillStyle = c.cor('blood-dim', 1)
    ctx.lineCap = 'round'
    ctx.globalAlpha = p
    for (let i = 1; i <= ate; i++) {
      const a = traco[i - 1] as Passo
      const b = traco[i] as Passo
      ctx.lineWidth = b.l
      ctx.beginPath()
      ctx.moveTo(x0 + a.x, y0 + a.y)
      ctx.lineTo(x0 + b.x, y0 + b.y)
      ctx.stroke()
    }
    for (const o of pingos) {
      if (feito < o.u) continue
      const b = traco[Math.floor(o.u * (traco.length - 1))] as Passo
      const abre = Math.min(1, (feito - o.u) * 9)
      ctx.globalAlpha = p * 0.7
      ctx.beginPath()
      ctx.arc(x0 + b.x + o.d * 0.4, y0 + b.y + o.d * 0.5, o.s * abre, 0, 6.283)
      ctx.fill()
    }
    if (feito < 1) {
      const b = traco[ate] as Passo
      ctx.globalAlpha = p * 0.8
      ctx.beginPath()
      ctx.arc(x0 + b.x, y0 + b.y, 1.7, 0, 6.283)
      ctx.fill()
    }
  }
}
