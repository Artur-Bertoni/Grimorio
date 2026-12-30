import { semente } from '@/immersion/kit/figures'
import { nevoa, sorte, tela } from '@/immersion/kit/paint'
import type { FabricaBloco, TokenCor } from '@/immersion/types'
import { asa, borboleta } from './butterfly'
import { capim, flor, ovo } from './scene'

/* ---------- O CAMPO BROTA NO PE DO BLOCO ---------- */

const CORES: readonly TokenCor[] = ['blood2', 'gold', 'warn', 'blood2']

export const bloco: FabricaBloco = (c) => {
  const { w, h } = c
  const r = semente(Math.round(w * 7 + h))
  const k = Math.max(0.72, Math.min(1.15, h / 190))
  const alto = 74
  const tufos = Array.from({ length: Math.ceil(w / 44) + 1 }, (_, i) => {
    const forte = Math.max(0, (i / Math.ceil(w / 44) - 0.45) / 0.55) ** 0.8
    return {
      x: i * 44 + (r() - 0.5) * 16,
      em: r() * 0.5,
      s: k * (0.3 + forte * 0.68 + r() * 0.12),
      f: r() * 6,
      img: tela(96 * c.dpr, alto * c.dpr, (g) => {
        g.scale(c.dpr, c.dpr)
        capim(g, c, r, 48, alto, 26, 66, 30)
        const quantas = forte > 0.45 ? 3 : Number(forte > 0.2)
        for (let j = 0; j < quantas; j++) {
          g.save()
          g.translate(20 + ((j + r() * 0.8) * 56) / quantas, alto)
          flor(
            g,
            c,
            r() < 0.55 ? 'margarida' : 'tulipa',
            9 + r() * 10,
            CORES[Math.floor(r() * 4)] ?? 'gold',
            r() < 0.5 ? -1 : 1,
          )
          g.restore()
        }
        capim(g, c, r, 48, alto, 14, 78, 15)
      }),
    }
  })
  const ninho = w > 260 ? [w - 34 * k, w - 66 * k, w - 104 * k] : [w - 28 * k]
  const asas = [asa(c, 'blood2'), asa(c, 'gold'), asa(c, 'ok')]
  const corpo = c.cor('fg', 0.8)
  const voos = Array.from({ length: w > 420 ? 4 : 3 }, (_, i) => ({
    f: r() * 6,
    i,
    em: 0.25 + i * 0.3,
    y: 0.2 + r() * 0.4,
  }))
  const sol = nevoa(c, 'gold2')
  const folhas = Array.from({ length: Math.round(Math.min(30, w / 20)) }, () => ({
    x: Math.random(), // NOSONAR
    y: sorte(-0.5, 0.9),
    v: sorte(14, 28),
    f: sorte(0, 6),
    s: sorte(3, 5.5),
  }))

  return ({ ctx, dt, t, p }) => {
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    ctx.globalAlpha = p * (c.claro ? 0.3 : 0.17)
    ctx.drawImage(sol, -w * 0.3, -h * 0.75, w * 0.95, h * 1.5)
    ctx.globalCompositeOperation = 'source-over'

    ctx.fillStyle = c.cor('blood2', 1)
    for (const o of folhas) {
      o.y += (dt * o.v) / h
      o.x += (dt * (9 + Math.sin(t + o.f) * 9)) / w
      if (o.y > 1) o.y = sorte(-0.2, -0.02)
      if (o.x > 1.02) o.x -= 1.04
      if (o.y < 0) continue
      ctx.save()
      ctx.globalAlpha = p * (c.claro ? 0.5 : 0.42) * Math.min(1, (1 - o.y) * 5)
      ctx.translate(o.x * w, o.y * h)
      ctx.rotate(o.f + t * 0.9)
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 1.7 + o.f)))
      ctx.beginPath()
      ctx.moveTo(-o.s, 0)
      ctx.quadraticCurveTo(0, -o.s * 0.9, o.s, 0)
      ctx.quadraticCurveTo(0, o.s * 0.9, -o.s, 0)
      ctx.fill()
      ctx.restore()
    }

    const brota = (em: number) => {
      const q = Math.max(0, Math.min(1, (t - em) / 0.75))
      return q <= 0 ? 0 : 1 + 2.1 * (q - 1) ** 3 + 1.1 * (q - 1) ** 2
    }
    for (const [i, x] of ninho.entries()) {
      const l = (i === 1 ? 34 : 42) * k
      const img = ovo(c, i * 2 + 1, l * c.dpr, i * 1.9 + 0.3)
      const q = brota(0.2 + i * 0.16)
      if (!img || !q) continue
      ctx.save()
      ctx.globalAlpha = Math.min(1, q)
      ctx.translate(x, h + 2 - (q > 0 ? 0 : l))
      ctx.rotate(Math.sin(t * 1.6 + i * 2) * 0.035 + (i - 1) * 0.08)
      ctx.drawImage(img, -l / 2, -l * 0.94 * q, l, l)
      ctx.restore()
    }
    for (const o of tufos) {
      const q = brota(o.em)
      if (!q) continue
      ctx.save()
      ctx.globalAlpha = 0.96
      ctx.translate(o.x, h + 1)
      ctx.transform(1, 0, Math.sin(t * 1.3 + o.f) * 0.07, 1, 0, 0)
      ctx.scale(o.s, o.s * q)
      ctx.drawImage(o.img, -48, -alto, 96, alto)
      ctx.restore()
    }

    for (const o of voos) {
      const q = t - o.em
      if (q < 0) continue
      const lugar = (z: number) =>
        [
          w * (0.5 + 0.47 * Math.sin(z * 0.42 + o.f)),
          h * o.y + Math.sin(z * 1.1 + o.f * 2) * h * 0.13 + Math.sin(z * 3.1) * 3,
        ] as const
      const [x, y] = lugar(q)
      const [fx, fy] = lugar(q + 0.05)
      const borda = Math.abs(x / w - 0.5) * 2
      borboleta(
        ctx,
        {
          x,
          y,
          tam: 8 * k + 2,
          ang: Math.atan2(fy - y, fx - x) + Math.PI / 2,
          fase: o.f,
          t,
          alfa: Math.min(1, q * 2) * (0.4 + 0.5 * borda),
        },
        asas[o.i % 3] as HTMLCanvasElement,
        corpo,
      )
    }
  }
}
