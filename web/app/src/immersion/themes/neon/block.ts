import { luz, sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'

/* ---------- O TUBO DA BORDA ACENDE, E UMA CORRENTE CORRE POR ELE ---------- */

type Fio = { x: number; y: number }[]

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const ponto = luz(c, 'gold2', 1, 32)
  let arco: Fio = []
  let vida = 0
  let espera = 1.1
  const volta = 2 * (w + h)

  const naBorda = (d: number): [number, number] => {
    let k = ((d % volta) + volta) % volta
    if (k < w) return [k, 1]
    k -= w
    if (k < h) return [w - 1, k]
    k -= h
    if (k < w) return [w - k, h - 1]
    return [1, h - (k - w)]
  }
  const estala = (): void => {
    const x0 = sorte(0.1, 0.7) * w
    const comp = Math.min(130, w * 0.3)
    arco = Array.from({ length: 13 }, (_, i) => ({
      x: x0 + (comp * i) / 12,
      y: h - 3 - Math.sin((i / 12) * Math.PI) * sorte(2, 11),
    }))
    vida = 1
  }

  return ({ ctx, dt, t, p }) => {
    const liga = Math.min(1, t / 0.9)
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    const tubo = ctx.createLinearGradient(0, 0, w, 0)
    tubo.addColorStop(0, c.cor('blood2', 0.9))
    tubo.addColorStop(1, c.cor('gold2', 0.9))
    ctx.strokeStyle = tubo
    for (const [larg, a] of [
      [9, 0.07],
      [5, 0.13],
      [1.5, 0.75],
    ] as const) {
      ctx.globalAlpha = p * liga * a
      ctx.lineWidth = larg
      ctx.beginPath()
      ctx.moveTo(w * 0.5 * (1 - liga), h - 1.5)
      ctx.lineTo(w - w * 0.5 * (1 - liga), h - 1.5)
      ctx.stroke()
    }
    const d = t * 120
    for (let i = 0; i < 16; i++) {
      const [x, y] = naBorda(d - i * 6)
      const s = 6 * (1 - i / 18)
      ctx.globalAlpha = p * (1 - i / 16) * 0.55
      ctx.drawImage(ponto, x - s, y - s, s * 2, s * 2)
    }
    espera -= dt
    if (espera <= 0) {
      estala()
      espera = sorte(1.6, 3.4)
    }
    if (vida <= 0) return
    vida -= dt * 2.6
    ctx.strokeStyle = c.cor('gold2', 1)
    ctx.lineJoin = 'round'
    for (const [larg, a] of [
      [4, 0.16],
      [1, 0.8],
    ] as const) {
      ctx.lineWidth = larg
      ctx.globalAlpha = p * Math.max(0, vida) * a
      ctx.beginPath()
      for (const o of arco) ctx.lineTo(o.x, o.y)
      ctx.stroke()
    }
  }
}
