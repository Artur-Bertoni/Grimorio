import { nevoa, sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'
import { galeao } from './ship'

/* ---------- O MAR ENCHE O PE DO BLOCO, COM NAVIO E GAIVOTAS ---------- */

function gaivota(g: CanvasRenderingContext2D, s: number, b: number): void {
  g.beginPath()
  for (const l of [1, -1]) {
    g.moveTo(0, 0)
    g.quadraticCurveTo(l * s * 0.35, -s * (0.32 + b * 0.3), l * s * 0.62, -s * (0.16 + b * 0.22))
    g.quadraticCurveTo(l * s * 0.92, -s * (0.1 - b * 0.12), l * s * 1.2, s * (0.1 - b * 0.42))
    g.quadraticCurveTo(l * s * 0.8, s * (0.02 - b * 0.16), l * s * 0.58, -s * (0.03 + b * 0.18))
    g.quadraticCurveTo(l * s * 0.3, -s * (0.12 + b * 0.18), 0, s * 0.16)
  }
  g.fill()
}

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const nau = galeao(c)
  const lua = nevoa(c, 'gold2')
  const mar = Math.max(17, Math.min(46, h * 0.24))
  const larg = Math.max(70, Math.min(170, w * 0.32, h * 0.95))
  const altoNau = (larg * 460) / 660
  const aves = Array.from({ length: w > 420 ? 5 : 3 }, (_, i) => ({
    x: 0.5 + i * 0.075 + sorte(-0.02, 0.02),
    y: 0.16 + Math.abs(i - 1.5) * 0.045,
    s: sorte(6, 10),
    f: sorte(0, 6),
  }))
  const gotas = Array.from({ length: 46 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, v: 0, s: 1 }))
  const espuma = c.claro ? 'bg' : 'fg'
  let solta = 0

  return ({ ctx, dt, t, p }) => {
    const enche = 1 - (1 - Math.min(1, t / 1.1)) ** 3
    const y0 = h - mar * enche
    const crista = (x: number, i: number) =>
      y0 +
      i * mar * 0.27 +
      Math.sin(x * (0.017 - i * 0.002) + t * (1.25 + i * 0.35) * (i % 2 ? -1 : 1) + i * 2) * mar * 0.1 +
      Math.sin(x * 0.041 + t * 1.9 + i) * mar * 0.045

    const sol = h * 1.1
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    ctx.globalAlpha = p * (c.claro ? 0.32 : 0.24)
    ctx.drawImage(lua, w * 0.8 - sol, y0 - sol, sol * 2, sol * 2)
    ctx.globalCompositeOperation = 'source-over'

    ctx.fillStyle = c.cor('fg2', 1)
    for (const o of aves) {
      const x = ((o.x + t * 0.035) % 1.15) * w - w * 0.05
      ctx.save()
      ctx.globalAlpha = p * 0.5
      ctx.translate(x, h * o.y + Math.sin(t * 0.9 + o.f) * 5)
      ctx.rotate(-0.12)
      gaivota(ctx, o.s, Math.sin(t * 5 + o.f) * Math.max(0.15, Math.sin(t * 0.7 + o.f)))
      ctx.restore()
    }

    const chega = 1 - (1 - Math.min(1, t / 1.8)) ** 3
    const nx = w + larg * 0.6 - chega * larg * 1.22 - Math.min(t, 40) * 0.8
    const ny = crista(nx, 0)
    const inclina = (crista(nx + 26, 0) - crista(nx - 26, 0)) / 90
    ctx.save()
    ctx.globalAlpha = Math.min(1, t * 1.6) * 0.92
    ctx.translate(nx, ny + mar * 0.16)
    ctx.rotate(inclina + Math.sin(t * 1.3) * 0.03)
    ctx.scale(-1, 1)
    ctx.drawImage(nau, -larg * 0.5, -altoNau * 0.9, larg, altoNau)
    ctx.restore()

    for (let i = 0; i < 4; i++) {
      const v = ctx.createLinearGradient(0, y0 + i * mar * 0.27 - 4, 0, h)
      v.addColorStop(0, c.cor(c.claro ? 'line2' : 'bg4', c.claro ? 0.5 + i * 0.1 : 0.72 + i * 0.07))
      v.addColorStop(1, c.cor(c.claro ? 'line2' : 'bg2', 0.95))
      ctx.globalAlpha = 1
      ctx.fillStyle = v
      ctx.beginPath()
      ctx.moveTo(-6, h + 2)
      for (let x = -6; x <= w + 12; x += 6) ctx.lineTo(x, crista(x, i))
      ctx.lineTo(w + 12, h + 2)
      ctx.fill()
      ctx.strokeStyle = c.cor(espuma, i ? 0.24 : 0.6)
      ctx.lineWidth = i ? 0.8 : 1.3
      ctx.beginPath()
      for (let x = -6; x <= w + 12; x += 6) ctx.lineTo(x, crista(x, i))
      ctx.stroke()
    }

    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    ctx.fillStyle = c.cor('gold2', 1)
    for (let i = 0; i < 26; i++) {
      const x = w * 0.8 + Math.sin(i * 12.9) * (24 + i * 4)
      const brilha = Math.sin(t * 3.4 + i * 2.3)
      if (brilha <= 0) continue
      ctx.globalAlpha = p * brilha * 0.5
      ctx.fillRect(x, y0 + 5 + ((i * 7.3) % Math.max(8, mar - 6)), 4 + (i % 4) * 3, 1)
    }
    ctx.globalCompositeOperation = 'source-over'

    solta -= dt
    if (solta <= 0 && t > 0.6) {
      solta = 0.22
      const proa = nx - larg * 0.4
      for (const o of gotas.filter((g) => g.v <= 0).slice(0, 7)) {
        o.x = proa + sorte(-5, 9)
        o.y = crista(proa, 0) + 2
        o.vx = sorte(-34, 6)
        o.vy = sorte(-58, -20)
        o.v = 1
        o.s = sorte(0.6, 1.7)
      }
    }
    ctx.fillStyle = c.cor(espuma, 1)
    for (const o of gotas) {
      if (o.v <= 0) continue
      o.v -= dt * 1.1
      o.vy += 130 * dt
      o.x += o.vx * dt
      o.y += o.vy * dt
      ctx.globalAlpha = Math.max(0, o.v) * 0.75
      ctx.beginPath()
      ctx.arc(o.x, o.y, o.s, 0, 6.283)
      ctx.fill()
    }
  }
}
