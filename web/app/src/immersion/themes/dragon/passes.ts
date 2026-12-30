import { nevoa, luz, sorte } from '@/immersion/kit/paint'
import { ida, passagem, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { sobrevoo } from './shadow'

/* ---------- UM SOPRO DE FOGO AO LONGE ---------- */

type Bafo = { x: number; y: number; vx: number; vy: number; v: number; s: number }

function sopro(c: ContextoAmbiente): Passagem {
  const tons = [nevoa(c, 'gold2'), nevoa(c, 'warn'), nevoa(c, 'blood2'), nevoa(c, 'blood')]
  let l: Bafo[] = []
  let sobra = 0
  return {
    dura: 6.5,
    som: { em: 0.08, vol: 0.07, faz: (s) => s.chiado(0, 2.6, 0.5, 420, 'lowpass') },
    comeca() {
      l = []
      sobra = 0
    },
    desenha({ ctx, w, h, t, dt, p, lado, sorteio }) {
      const boca = lado > 0 ? -w * 0.03 : w * 1.03
      const alto = h * (0.5 + sorteio * 0.16)
      const forca = ida(p, 0.12, 0.52, 0.66)
      sobra += dt * 64 * forca
      while (sobra > 1) {
        sobra--
        const v = w * sorte(0.32, 0.5)
        l.push({
          x: boca,
          y: alto,
          vx: v * lado,
          vy: Math.sin(t * 1.7) * h * 0.05 + sorte(-1, 1) * h * 0.055,
          v: 1,
          s: sorte(0.8, 1.25),
        })
      }
      ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
      for (const o of l) {
        o.v -= dt * 0.72
        o.vx *= 1 - dt * 0.85
        o.vy -= h * 0.05 * dt
        o.x += o.vx * dt
        o.y += o.vy * dt
        if (o.v <= 0) continue
        const idade = 1 - o.v
        const s = h * (0.035 + idade * 0.24) * o.s
        const img = tons[Math.min(3, Math.floor(idade * 4.6))] as HTMLCanvasElement
        ctx.globalAlpha = Math.min(1, idade * 9) * o.v * (c.claro ? 0.12 : 0.15)
        ctx.drawImage(img, o.x - s, o.y - s * 0.8, s * 2, s * 1.6)
      }
      l = l.filter((o) => o.v > 0)
    },
  }
}

/* ---------- CINZA QUENTE CAINDO DO TETO ---------- */

function cinzaria(c: ContextoAmbiente): Passagem {
  const brasa = luz(c, 'warn', 1, 24)
  const flocos = Array.from({ length: 110 }, (_, i) => ({
    x: sorte(-0.1, 1.1),
    em: sorte(0, 0.62),
    v: sorte(0.3, 0.5),
    s: sorte(0.8, 2.3),
    f: sorte(0, 6),
    quente: i % 5 === 0,
  }))
  return {
    dura: 13,
    desenha({ ctx, w, h, t, p, lado }) {
      ctx.fillStyle = c.cor('fg3', 1)
      for (const o of flocos) {
        const q = (p - o.em) / (0.38 * (1.3 - o.v))
        if (q <= 0 || q >= 1) continue
        const x = o.x * w + (q * w * 0.09 + Math.sin(t * 0.9 + o.f) * 16) * lado
        const y = q * h * 1.03
        const some = Math.min(1, q * 8, (1 - q) * 4)
        if (o.quente) {
          const s = o.s * 2.6
          ctx.globalAlpha = some * (0.5 + 0.4 * Math.sin(t * 2.4 + o.f))
          ctx.drawImage(brasa, x - s, y - s, s * 2, s * 2)
          continue
        }
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(t * 0.8 + o.f)
        ctx.globalAlpha = some * 0.5
        ctx.fillRect(-o.s, -o.s * 0.45, o.s * 2, o.s * 0.9)
        ctx.restore()
      }
    },
  }
}

export const covil = (c: ContextoAmbiente) => passagem(c, sobrevoo(c), sopro(c), cinzaria(c))
