import { nevoa, sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'

/* ---------- LUZ DE VELA NO CANTO E UM DEDO DE CERVEJA NO PE ---------- */

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const vela = nevoa(c, 'warn')
  const espuma = c.claro ? 'bg' : 'fg'
  const bolhas = Array.from({ length: Math.round(Math.min(26, w / 18)) }, () => ({
    x: Math.random(), // NOSONAR
    y: Math.random(), // NOSONAR
    s: sorte(0.6, 1.5),
    v: sorte(0.12, 0.3),
  }))
  const flocos = Array.from({ length: Math.round(w / 2.6) }, (_, i) => ({
    x: i * 2.6 + sorte(-2, 2),
    y: sorte(-1.6, 1.4),
    s: sorte(0.8, 2.3),
    f: sorte(0, 6),
  }))
  const dedo = Math.min(9, h * 0.08)

  return ({ ctx, dt, t, p }) => {
    const nivel = dedo * (1 - (1 - Math.min(1, t / 1.6)) ** 3)
    const topo = h - nivel
    const treme = 0.84 + 0.1 * Math.sin(t * 1.7) + 0.06 * Math.sin(t * 4.3 + 1)
    const raio = Math.min(260, Math.max(w * 0.5, h))
    ctx.globalAlpha = p * treme * (c.claro ? 0.26 : 0.34)
    ctx.drawImage(vela, w - raio * 0.82, -raio * 0.86, raio * 1.6, raio * 1.6)

    const cerveja = ctx.createLinearGradient(0, topo, 0, h)
    cerveja.addColorStop(0, c.cor('warn', 0.42))
    cerveja.addColorStop(1, c.cor('gold', 0.6))
    ctx.globalAlpha = p
    ctx.fillStyle = cerveja
    ctx.fillRect(0, topo, w, nivel)
    ctx.strokeStyle = c.cor(espuma, 0.5)
    ctx.lineWidth = 0.7
    ctx.beginPath()
    for (const o of bolhas) {
      o.y = (o.y + o.v * dt) % 1
      const y = h - o.y * nivel
      ctx.moveTo(o.x * w + o.s, y)
      ctx.arc(o.x * w, y, o.s, 0, 6.283)
    }
    ctx.stroke()
    ctx.fillStyle = c.cor(espuma, 0.7)
    ctx.globalAlpha = p * 0.6
    ctx.beginPath()
    for (const o of flocos) {
      const y = topo + o.y + Math.sin(t * 0.9 + o.f) * 0.4
      ctx.moveTo(o.x + o.s, y)
      ctx.arc(o.x, y, o.s, 0, 6.283)
    }
    ctx.fill()
  }
}
