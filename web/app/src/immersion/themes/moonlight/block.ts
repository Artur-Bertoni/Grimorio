import { luz, nevoa, sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'

/* ---------- LUAR PELO CANTO, CAPIM NO PE E VAGA-LUMES ---------- */

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const lua = nevoa(c, 'gold2')
  const lume = luz(c, 'warn', 1, 40)
  const alto = Math.min(30, h * 0.2)
  const capim = Array.from({ length: Math.round(w / 5) }, () => {
    const x = Math.random() // NOSONAR
    const beira = Math.abs(x - 0.5) * 2
    return {
      x: x * w,
      a: alto * (0.25 + 0.75 * beira) * sorte(0.55, 1),
      d: sorte(-6, 6),
      f: sorte(0, 6),
      l: sorte(0.8, 1.6),
    }
  })
  const vivos = Array.from({ length: w > 420 ? 6 : 4 }, () => ({
    x: sorte(0.08, 0.92),
    y: sorte(0.35, 0.9),
    f: sorte(0, 20),
  }))

  return ({ ctx, t, p }) => {
    const raio = Math.min(300, Math.max(w * 0.5, h))
    ctx.globalAlpha = p * (c.claro ? 0.3 : 0.2)
    ctx.drawImage(lua, w - raio * 0.9, -raio * 0.9, raio * 1.7, raio * 1.7)
    const cresce = 1 - (1 - Math.min(1, t / 1.5)) ** 3
    ctx.globalAlpha = p * 0.75
    ctx.fillStyle = c.cor('blood', 0.6)
    ctx.beginPath()
    for (const o of capim) {
      const a = o.a * cresce
      const v = o.d + Math.sin(t * 0.9 + o.f + o.x * 0.01) * 2.4
      ctx.moveTo(o.x - o.l, h)
      ctx.quadraticCurveTo(o.x + v * 0.2, h - a * 0.6, o.x + v, h - a)
      ctx.quadraticCurveTo(o.x + v * 0.3 + o.l, h - a * 0.55, o.x + o.l, h)
    }
    ctx.fill()
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (const o of vivos) {
      const x = o.x * w + Math.sin(t * 0.33 + o.f) * 22 + Math.sin(t * 0.8 + o.f * 2) * 6
      const y = o.y * h + Math.cos(t * 0.41 + o.f) * 9
      const pisca = Math.max(0, Math.sin(t * 0.95 + o.f)) ** 2
      ctx.globalAlpha = p * pisca * 0.85
      ctx.drawImage(lume, x - 7, y - 7, 14, 14)
    }
  }
}
