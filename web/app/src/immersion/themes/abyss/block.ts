import { luz, nevoa, sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'

/* ---------- BOLHAS QUE SOBEM E LUZ VIVA NO FUNDO ---------- */

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const agua = nevoa(c, 'blood2')
  const vivo = luz(c, 'gold2', 0.8, 32)
  const bolhas = Array.from({ length: Math.round(Math.max(8, Math.min(20, w / 32))) }, (_, i) => ({
    x: (i % 2 ? sorte(0.72, 0.98) : sorte(0.02, 0.98)) * w,
    y: sorte(1, 1.9),
    s: sorte(1.2, 4.2),
    v: sorte(13, 28),
    f: sorte(0, 6),
  }))
  const algas = Array.from({ length: 12 }, () => ({
    x: sorte(0, 1),
    y: sorte(0.72, 1),
    f: sorte(0, 6),
    s: sorte(3, 7),
  }))

  return ({ ctx, dt, t, p }) => {
    const alto = Math.min(110, h * 0.7)
    ctx.globalAlpha = p * (0.2 + 0.05 * Math.sin(t * 0.6))
    ctx.drawImage(agua, -w * 0.1, h - alto * 0.55, w * 1.2, alto)
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (const o of algas) {
      const x = o.x * w + Math.sin(t * 0.24 + o.f) * 16
      const y = o.y * h + Math.cos(t * 0.3 + o.f) * 5
      ctx.globalAlpha = p * 0.55 * Math.max(0, Math.sin(t * 0.7 + o.f)) ** 2
      ctx.drawImage(vivo, x - o.s, y - o.s, o.s * 2, o.s * 2)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.lineWidth = 0.8
    for (const o of bolhas) {
      o.y -= (o.v * (0.7 + o.s * 0.12) * dt) / h
      if (o.y < -0.05) o.y = sorte(1.02, 1.5)
      if (o.y > 1) continue
      const x = o.x + Math.sin(t * 1.4 + o.f) * 3.5
      const y = o.y * h
      ctx.globalAlpha = p * 0.6 * Math.min(1, o.y * 3)
      ctx.strokeStyle = c.cor('gold2', 0.8)
      ctx.beginPath()
      ctx.arc(x, y, o.s, 0, 6.283)
      ctx.stroke()
      ctx.fillStyle = c.cor('fg', 0.8)
      ctx.beginPath()
      ctx.arc(x - o.s * 0.35, y - o.s * 0.35, o.s * 0.2, 0, 6.283)
      ctx.fill()
    }
  }
}
