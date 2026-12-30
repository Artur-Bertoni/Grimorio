import { nevoa, sorte, tela } from '@/immersion/kit/paint'
import type { ContextoAmbiente, FabricaBloco } from '@/immersion/types'

/* ---------- RUNAS QUE ACENDEM NA BORDA, COM NEVOA NO PE ---------- */

const TRACOS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [0.3, 0.9],
    [0.3, 0.1],
    [0.72, 0.36],
    [0.3, 0.55],
  ],
  [
    [0.5, 0.92],
    [0.5, 0.08],
    [0.2, 0.34],
    [0.5, 0.08],
    [0.8, 0.34],
  ],
  [
    [0.22, 0.1],
    [0.76, 0.42],
    [0.24, 0.6],
    [0.76, 0.92],
  ],
  [
    [0.28, 0.92],
    [0.28, 0.1],
    [0.74, 0.5],
    [0.74, 0.1],
    [0.74, 0.92],
  ],
  [
    [0.5, 0.1],
    [0.8, 0.5],
    [0.5, 0.9],
    [0.2, 0.5],
    [0.5, 0.1],
  ],
  [
    [0.3, 0.1],
    [0.3, 0.92],
    [0.3, 0.3],
    [0.76, 0.12],
    [0.3, 0.56],
    [0.76, 0.38],
  ],
]

function runa(c: ContextoAmbiente, i: number): HTMLCanvasElement {
  return tela(48, 48, (g) => {
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (const [larg, alfa] of [
      [9, 0.08],
      [5, 0.18],
      [1.9, 1],
    ] as const) {
      g.lineWidth = larg
      g.strokeStyle = c.cor('blood2', alfa)
      g.beginPath()
      for (const [k, [x, y]] of (TRACOS[i] ?? []).entries()) {
        if (k) g.lineTo(10 + x * 28, 8 + y * 32)
        else g.moveTo(10 + x * 28, 8 + y * 32)
      }
      g.stroke()
    }
  })
}

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const sinais = TRACOS.map((_, i) => runa(c, i))
  const bruma = nevoa(c, 'blood2')
  const n = Math.max(5, Math.min(14, Math.round(w / 62)))
  const lugar = Array.from({ length: n }, (_, i) => ({
    x: ((i + 0.5) / n) * w,
    em: sorte(0.1, 2.4),
    f: sorte(0, 6),
    i: Math.floor(sorte(0, 6)),
  }))
  const sopros = Array.from({ length: 5 }, (_, i) => ({ x: i / 5, f: sorte(0, 6), s: sorte(0.7, 1.2) }))

  return ({ ctx, t, p }) => {
    const tam = Math.min(120, h * 0.7)
    for (const o of sopros) {
      const x = ((o.x + t * 0.012) % 1.1) * w
      const s = tam * o.s
      ctx.globalAlpha = p * (0.13 + 0.05 * Math.sin(t * 0.5 + o.f))
      ctx.drawImage(bruma, x - s, h - s * 0.32, s * 2, s * 0.7)
    }
    for (const o of lugar) {
      const acesa = Math.min(1, Math.max(0, t - o.em) / 1.2) * (0.55 + 0.35 * Math.sin(t * 0.7 + o.f))
      if (acesa <= 0) continue
      ctx.globalAlpha = p * Math.min(0.85, acesa)
      ctx.drawImage(sinais[o.i] as HTMLCanvasElement, o.x - 11, h - 25, 22, 22)
    }
  }
}
