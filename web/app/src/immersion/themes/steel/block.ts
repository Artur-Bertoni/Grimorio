import { luz, nevoa, sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'

/* ---------- O FIO DO BLOCO ESQUENTA COMO FERRO NA FORJA ---------- */

type Fagulha = { x: number; y: number; vx: number; vy: number; v: number; s: number }

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const calor = nevoa(c, 'blood2')
  const ponto = luz(c, 'gold2', 1, 24)
  const fagulhas: Fagulha[] = Array.from({ length: 9 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, v: 0, s: 1 }))
  const alto = Math.min(54, h * 0.4)
  let solta = 0.8

  return ({ ctx, dt, t, p }) => {
    const anda = 1 - (1 - Math.min(1, t / 1.8)) ** 3
    const treme = 0.86 + 0.09 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1)
    const fim = w * anda
    ctx.globalAlpha = p * treme * (c.claro ? 0.3 : 0.42)
    ctx.drawImage(calor, -w * 0.1, h - alto, fim + w * 0.2, alto * 2)
    const barra = ctx.createLinearGradient(0, 0, w, 0)
    barra.addColorStop(0, c.cor('blood', 0.7))
    barra.addColorStop(Math.max(0.01, anda * 0.55), c.cor('blood2', 0.95))
    barra.addColorStop(Math.max(0.02, anda * 0.92), c.cor('gold2', 1))
    barra.addColorStop(Math.max(0.03, anda), c.cor('blood2', anda < 1 ? 0 : 0.9))
    ctx.globalAlpha = p * treme
    ctx.fillStyle = barra
    ctx.fillRect(0, h - 2.5, w, 2.5)
    ctx.globalAlpha = p * 0.35
    ctx.fillRect(0, h - 5, w, 2.5)

    solta -= dt
    if (solta <= 0) {
      const f = fagulhas.find((o) => o.v <= 0)
      if (f)
        Object.assign(f, {
          x: fim * sorte(0.1, 1),
          y: h - 3,
          vx: sorte(-16, 16),
          vy: -sorte(38, 86),
          v: 1,
          s: sorte(2.4, 4),
        })
      solta = sorte(0.25, 0.7)
    }
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (const f of fagulhas) {
      if (f.v <= 0) continue
      f.v -= dt * 0.75
      f.vy += 52 * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      ctx.globalAlpha = Math.max(0, f.v) * p
      ctx.drawImage(ponto, f.x - f.s, f.y - f.s, f.s * 2, f.s * 2)
    }
  }
}
