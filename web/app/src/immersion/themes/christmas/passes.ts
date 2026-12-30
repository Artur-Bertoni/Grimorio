import { anda, CERVO, cruza, semente, vulto } from '@/immersion/kit/figures'
import { luz, nevoa } from '@/immersion/kit/paint'
import { ida, passagem, type Cruzando, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { cristaDoFundo } from './scene'
import { treno } from './sleigh'

/* ---------- RENAS NA CRISTA DA NEVE ---------- */

const MANADA = [
  { atras: 0, k: 1, fase: 0 },
  { atras: 168, k: 0.86, fase: 2.1 },
  { atras: 292, k: 0.62, fase: 4 },
] as const

function renas(c: ContextoAmbiente): Passagem {
  const corpo = vulto(c, { halo: 'ok', fio: 'fg', forca: 0.16 })
  const po = luz(c, 'fg', 0.6, 32)
  function desenha(q: Cruzando): void {
    const { ctx, w, h, t, lado } = q
    const k = Math.max(0.42, Math.min(0.78, h / 1250))
    const alfa = ida(q.p, 0.05, 0.95) * 0.96
    const x0 = cruza(q, 620 * k)
    for (const [i, m] of MANADA.entries()) {
      const x = x0 - lado * m.atras * k
      if (x < -120 || x > w + 120) continue
      const y = cristaDoFundo(x, h) + 5
      const para = i === 0 && Math.sin(t * 0.5) > 0.86 ? 0.2 : 0
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      corpo(ctx, { x, y, k: k * m.k, lado, alfa, halo: 0 }, () => anda(ctx, CERVO, t * 3.1 + m.fase, para))
      if (c.claro) continue
      for (let j = 0; j < 4; j++) {
        const f = (t * 1.1 + j * 0.25 + m.fase) % 1
        ctx.globalAlpha = alfa * (1 - f) * 0.4
        const s = (6 + f * 20) * k
        ctx.drawImage(po, x - lado * (30 + f * 26) * k * m.k - s / 2, y - f * 9 * k - s / 2, s, s)
      }
    }
  }
  return { dura: 26, desenha }
}

/* ---------- RAJADA DE NEVE ---------- */

function rajada(c: ContextoAmbiente): Passagem {
  const r = semente(2512)
  const flocos = Array.from({ length: 150 }, () => ({
    x: r(),
    y: r(),
    v: 0.6 + r() * 1.1,
    s: 0.5 + r() * r() * 2.2,
    f: r() * 6,
  }))
  const lencol = nevoa(c, c.claro ? 'bg3' : 'fg')
  const cor = c.cor(c.claro ? 'fg3' : 'fg', 1)
  return {
    dura: 11,
    som: {
      em: 0.08,
      vol: 0.1,
      faz: (s) => {
        s.chiado(0, 3.4, 0.4, 480, 'bandpass', 1.4)
        s.chiado(1.6, 4, 0.5, 700, 'bandpass', 1.8)
        s.chiado(4, 3.4, 0.3, 420, 'bandpass', 1.4)
      },
    },
    desenha({ ctx, w, h, t, p, lado }) {
      const f = ida(p, 0.3, 0.68)
      ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
      for (let i = 0; i < 5; i++) {
        const u = (p * (2.1 + i * 0.22) + i * 0.23) % 1.3
        const x = lado > 0 ? (u - 0.2) * w * 1.3 : w - (u - 0.2) * w * 1.3
        ctx.globalAlpha = f * (c.claro ? 0.4 : 0.085)
        ctx.drawImage(lencol, x - w * 0.36, h * (0.36 + i * 0.12) - h * 0.11, w * 0.72, h * 0.22)
      }
      ctx.strokeStyle = cor
      ctx.lineCap = 'round'
      const anda2 = p * 11
      for (const o of flocos) {
        const u = (o.x + anda2 * o.v * 0.42) % 1
        const x = lado > 0 ? u * (w + 80) - 40 : w + 40 - u * (w + 80)
        const y = ((o.y + anda2 * 0.05 * o.v) % 1) * h + Math.sin(t * 2 + o.f) * 12
        const l = (10 + o.s * 13) * o.v * f
        ctx.globalAlpha = f * (0.16 + o.s * 0.2)
        ctx.lineWidth = o.s
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - lado * l, y - l * 0.16 - Math.cos(t * 2 + o.f) * 2)
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
    },
  }
}

export const noite = (c: ContextoAmbiente) => passagem(c, treno(c), renas(c), rajada(c))
