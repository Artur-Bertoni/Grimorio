import { semente } from '@/immersion/kit/figures'
import { entre, ida, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { cesta, chaoEm, ladoDoCoelho, ovo, poeCesta, poseDoCoelho } from './scene'

/* ---------- O COELHO PASSA COM A CESTINHA ---------- */

type Pouso = { x: number; y: number; l: number; k: number; cai: number; a: number; lado: number }

function pousa(c: ContextoAmbiente, ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, o: Pouso): void {
  const { x: ex, y: ey, l, k, cai, a, lado } = o
  const quica = Math.abs(Math.cos(cai * Math.PI * 2.5)) * (1 - cai) ** 1.6
  ctx.save()
  ctx.globalAlpha = a * (c.claro ? 0.22 : 0.5)
  ctx.fillStyle = c.cor(c.claro ? 'fg' : 'bg', 1)
  ctx.beginPath()
  ctx.ellipse(ex + 3, ey - 2, l * 0.3, l * 0.07, 0, 0, 6.283)
  ctx.fill()
  ctx.globalAlpha = a
  ctx.translate(ex, ey - quica * 44 * k)
  ctx.rotate((1 - cai) * lado * 1.6)
  ctx.drawImage(img, -l / 2, -l * 0.95, l, l)
  ctx.restore()
}

export function passaCoelho(c: ContextoAmbiente): Passagem {
  const vime = cesta(c)
  const DURA = 24
  const N = 19
  const NO_AR = 0.6
  return {
    dura: DURA,
    som: Array.from({ length: 9 }, (_, i) => ({
      em: 0.1 + (i * 2 * 1) / N,
      vol: 0.04,
      faz: (s) => {
        s.nota(150, 0, 0.09, 0.5, 'sine', 90)
        s.chiado(0, 0.07, 0.4, 900, 'lowpass')
      },
    })),
    desenha({ ctx, w, h, t, p, lado, sorteio }) {
      const L = ladoDoCoelho(h)
      const k = L / 236
      const total = w + 420 * k
      const salto = total / N
      const passo = p * N
      const n = Math.floor(passo)
      const fr = passo - n
      const no = Math.min(1, fr / NO_AR)
      const f = no < 1 ? no : 0
      const foto = poseDoCoelho(c, f, L * c.dpr)
      if (!foto) return
      const andou = (n + entre(no, -0.12, 1.12)) * salto
      const x = lado > 0 ? -210 * k + andou : w + 210 * k - andou
      const pe = 30 + sorteio * 10
      const y = chaoEm(x, h) + pe
      for (let i = 3; i < N - 2; i += 4) {
        const nasce = (passo - i - 0.35) / 1
        if (nasce <= 0) continue
        const ex = lado > 0 ? -210 * k + (i + 0.9) * salto : w + 210 * k - (i + 0.9) * salto
        const l = 46 * k
        const img = ovo(c, i, l * c.dpr, i * 1.3)
        if (!img) continue
        pousa(c, ctx, img, {
          x: ex,
          y: chaoEm(ex, h) + pe + 6,
          l,
          k,
          cai: Math.min(1, nasce * 1.6),
          a: entre(p, 1, 0.93),
          lado,
        })
      }
      const ar = Math.sin(Math.PI * f)
      ctx.save()
      ctx.globalAlpha = (c.claro ? 0.26 : 0.55) * (1 - ar * 0.45)
      ctx.fillStyle = c.cor(c.claro ? 'fg' : 'bg', 1)
      ctx.beginPath()
      ctx.ellipse(x + lado * 8 * k, y + 1, 62 * k * (1 - ar * 0.2), 6.5 * k, 0, 0, 6.283)
      ctx.fill()
      ctx.restore()
      ctx.save()
      ctx.translate(x, y - ar * 38 * k)
      ctx.scale(lado, 1)
      ctx.drawImage(foto, -L * 0.5, -L * 0.785, L, L)
      ctx.translate(L * (0.335 + ar * 0.012), -L * (0.292 - Math.cos(Math.PI * f) * ar * 0.07))
      ctx.rotate(Math.cos(Math.PI * (f > 0 ? f : 1)) * 0.2 + Math.sin(t * 5) * 0.03)
      ctx.translate(0, 47 * k)
      poeCesta(ctx, c, vime, 60 * k, c.dpr * 1.6)
      ctx.restore()
    },
  }
}

/* ---------- REVOADA DE BORBOLETAS ---------- */

type Borboleta = (
  ctx: CanvasRenderingContext2D,
  o: { x: number; y: number; tam: number; ang: number; tipo: number; fase: number; t: number; alfa: number },
) => void

export function revoada(desenha: Borboleta): Passagem {
  const r = semente(88)
  const bando = Array.from({ length: 34 }, () => ({
    a: r() * 6.283,
    d: r(),
    f: r() * 6,
    k: 9 + r() * 13,
    tipo: Math.floor(r() * 3),
    at: r() * 0.2,
  }))
  return {
    dura: 17,
    som: {
      em: 0.06,
      vol: 0.04,
      faz: (s) => [784, 988, 1175, 1319, 1568].forEach((f, i) => s.nota(f, i * 0.22, 1.1, 0.35, 'sine')),
    },
    desenha({ ctx, w, h, t, p, lado }) {
      for (const o of bando) {
        const u = entre(p - o.at, 0, 0.8)
        if (u <= 0 || u >= 1) continue
        const lugar = (q: number) => {
          const giro = o.a + q * 9
          const raio = (40 + o.d * h * 0.2) * Math.sin(q * Math.PI)
          const cx = lado > 0 ? -60 + q * (w + 120) : w + 60 - q * (w + 120)
          return [
            cx + Math.cos(giro) * raio * 1.5,
            h * (0.82 - q * 0.62) + Math.sin(giro) * raio + Math.sin(t * 3 + o.f) * 6,
          ] as const
        }
        const [x, y] = lugar(u)
        const [fx, fy] = lugar(u + 0.01)
        desenha(ctx, {
          x,
          y,
          tam: o.k,
          ang: Math.atan2(fy - y, fx - x) + Math.PI / 2,
          tipo: o.tipo,
          fase: o.f,
          t,
          alfa: ida(u, 0.05, 0.92) * 0.9,
        })
      }
    },
  }
}

/* ---------- O VENTO TRAZ AS FLORES ---------- */

export function ventania(c: ContextoAmbiente, petala: HTMLCanvasElement): Passagem {
  const r = semente(52)
  const petalas = Array.from({ length: 120 }, () => ({
    x: r(),
    y: r(),
    v: 0.7 + r() * 0.9,
    s: 7 + r() * r() * 22,
    f: r() * 6,
    g: (r() - 0.5) * 6,
  }))
  return {
    dura: 13,
    som: {
      em: 0.05,
      vol: 0.07,
      faz: (s) => {
        s.chiado(0, 4, 0.35, 620, 'bandpass', 1.2)
        s.chiado(2.4, 4.4, 0.4, 860, 'bandpass', 1.4)
      },
    },
    desenha({ ctx, w, h, t, p, lado }) {
      const anda = p * 3.4
      for (const o of petalas) {
        const u = o.x * 1.2 + anda * o.v - 1.25
        if (u <= -0.06 || u >= 1.06) continue
        const x = lado > 0 ? u * w : w - u * w
        const y = h * (0.05 + o.y * 0.85) + Math.sin(u * 7 + o.f) * h * 0.07
        ctx.save()
        ctx.globalAlpha = ida(p, 0.08, 0.9) * (c.claro ? 0.75 : 0.65)
        ctx.translate(x, y)
        ctx.rotate(t * o.g + o.f)
        ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(t * 3 + o.f)))
        ctx.drawImage(petala, -o.s / 2, -o.s / 2, o.s, o.s)
        ctx.restore()
      }
    },
  }
}
