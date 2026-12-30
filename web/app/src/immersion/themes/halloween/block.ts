import { nevoa, sorte } from '@/immersion/kit/paint'
import type { FabricaBloco } from '@/immersion/types'
import { aranha, teia } from './scene'

/* ---------- A TEIA SE TECE, A NEVOA SOBE E OS MORCEGOS PASSAM ---------- */

function morcego(g: CanvasRenderingContext2D, s: number, bate: number): void {
  const y = -bate * 0.62
  g.beginPath()
  g.moveTo(0, -s * 0.22)
  for (const l of [1, -1]) {
    g.moveTo(0, -s * 0.16)
    g.quadraticCurveTo(l * s * 0.4, (-0.3 + y * 0.6) * s, l * s * 0.62, (-0.36 + y) * s)
    g.quadraticCurveTo(l * s * 0.98, (-0.1 + y) * s, l * s * 1.12, (0.24 + y * 0.8) * s)
    g.quadraticCurveTo(l * s * 0.9, (0.02 + y * 0.6) * s, l * s * 0.72, (0.22 + y * 0.45) * s)
    g.quadraticCurveTo(l * s * 0.54, (0.02 + y * 0.35) * s, l * s * 0.36, (0.24 + y * 0.2) * s)
    g.quadraticCurveTo(l * s * 0.2, s * 0.06, 0, s * 0.3)
  }
  g.fill()
  g.beginPath()
  g.ellipse(0, 0, s * 0.12, s * 0.27, 0, 0, Math.PI * 2)
  g.moveTo(-s * 0.1, -s * 0.18)
  g.lineTo(-s * 0.12, -s * 0.42)
  g.lineTo(0, -s * 0.26)
  g.lineTo(s * 0.12, -s * 0.42)
  g.lineTo(s * 0.1, -s * 0.18)
  g.fill()
}

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const lado = Math.max(74, Math.min(190, h * 0.85, w * 0.36))
  const fios = teia(c, lado, 29)
  const outros = teia(c, lado * 0.62, 5)
  const bruma = nevoa(c, 'blood2')
  const brasa = nevoa(c, 'gold2')
  const n = w > 420 ? 6 : 4
  const bando = Array.from({ length: n }, (_, i) => ({
    em: i * 0.42 + sorte(0, 0.25),
    y: sorte(0.12, 0.72),
    s: sorte(7, 13),
    f: sorte(0, 6),
    v: sorte(0.16, 0.24),
    d: i % 3 ? 1 : -1,
  }))
  const fio = Math.min(h * 0.46, 92)

  return ({ ctx, t, p }) => {
    const tremula = 0.8 + 0.12 * Math.sin(t * 9.1) + 0.08 * Math.sin(t * 5.3 + 1)
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    ctx.globalAlpha = p * tremula * (c.claro ? 0.22 : 0.26)
    ctx.drawImage(brasa, w * 0.5 - w * 0.6, h - h * 0.42, w * 1.2, h * 0.84)
    ctx.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 7; i++) {
      const s = Math.min(w * 0.6, 250)
      const x = (((i * 0.31 + t * (0.018 + i * 0.004)) % 1.3) - 0.15) * w
      ctx.globalAlpha = p * (c.claro ? 0.13 : 0.2)
      ctx.drawImage(bruma, x - s / 2, h - s * 0.17 + Math.sin(t * 0.6 + i) * 4, s, s * 0.32)
    }

    const tece = Math.min(1, t / 1.1)
    const mostra = (img: HTMLCanvasElement, l: number, k: number) => {
      const raio = l * 1.5 * (1 - (1 - k) ** 2)
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, raio, 0, Math.PI / 2)
      ctx.clip()
      ctx.globalAlpha = 0.85
      ctx.drawImage(img, 0, 0, l, l)
      ctx.restore()
    }
    ctx.save()
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
    mostra(fios, lado, tece)
    ctx.restore()
    ctx.save()
    ctx.translate(w, h)
    ctx.scale(-1, -1)
    mostra(outros, lado * 0.62, Math.max(0, Math.min(1, (t - 0.35) / 1)))
    ctx.restore()

    ctx.fillStyle = c.cor(c.claro ? 'fg2' : 'fg3', 1)
    for (const o of bando) {
      const u = ((t - o.em) * o.v) % 1.9
      if (u <= 0 || u >= 1) continue
      const x = o.d > 0 ? -20 + u * (w + 40) : w + 20 - u * (w + 40)
      ctx.save()
      ctx.globalAlpha = 0.42 * Math.min(1, u * 7, (1 - u) * 7)
      ctx.translate(x, h * o.y + Math.sin(u * 9 + o.f) * h * 0.09)
      ctx.rotate(Math.cos(u * 9 + o.f) * 0.2 * o.d)
      morcego(ctx, o.s, Math.sin(t * 15 + o.f))
      ctx.restore()
    }

    const q = Math.max(0, t - 0.5)
    const desce = fio * (1 - Math.exp(-q * 1.7) * Math.cos(q * 3.4)) + Math.sin(t * 0.7) * 5
    const x = w - lado * 0.42
    if (q > 0) {
      ctx.save()
      ctx.globalAlpha = 0.8
      ctx.strokeStyle = c.cor('fg2', 0.6)
      ctx.lineWidth = 0.7
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + Math.sin(t * 1.3) * 3, desce)
      ctx.stroke()
      ctx.translate(x + Math.sin(t * 1.3) * 3, desce + 5)
      ctx.rotate(Math.sin(t * 1.3) * 0.08)
      ctx.fillStyle = c.cor(c.claro ? 'fg' : 'fg2', 1)
      ctx.strokeStyle = ctx.fillStyle
      aranha(ctx, 7.5, t, 0.6)
      ctx.restore()
    }
  }
}
