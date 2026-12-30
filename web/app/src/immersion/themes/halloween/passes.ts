import { cruza, passaro, semente } from '@/immersion/kit/figures'
import { entre, ida, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { chaoEm, type Susto } from './scene'

/* ---------- CORVOS QUE LEVANTAM VOO ---------- */

const grasna = (
  s: { nota: (f: number, i: number, d: number, v: number, t?: OscillatorType, ate?: number) => void },
  k: number,
) => {
  for (let i = 0; i < 3; i++) s.nota(430 - k * 60, i * 0.34, 0.2, 0.4, 'sawtooth', 300 - k * 40)
}

export function revoada(c: ContextoAmbiente, susto: Susto): Passagem {
  const r = semente(613)
  const bando = Array.from({ length: 17 }, () => ({
    atras: r() * 0.34,
    y: r(),
    k: 0.5 + r() * 0.75,
    f: r() * 6,
    v: 8 + r() * 3,
  }))
  const cor = c.cor(c.claro ? 'fg3' : 'bg', 1)
  const fio = c.cor('gold2', 1)
  return {
    dura: 13,
    som: [
      { em: 0.03, vol: 0.05, faz: grasna },
      { em: 0.24, vol: 0.06, faz: grasna },
      { em: 0.47, vol: 0.04, faz: grasna },
    ],
    desenha(q) {
      const { ctx, w, h, t, p, lado } = q
      susto.corvos = p < 0.97 ? 1 : 0
      const k0 = Math.max(0.7, Math.min(1.5, h / 720))
      const solta = (x: number, y: number, k: number, fase: number, a: number, gira: number, dir: number) => {
        for (const [cor2, d, alfa] of [
          [fio, -1.1, c.claro ? 0 : 0.5],
          [cor, 0, 1],
        ] as const) {
          if (!alfa) continue
          ctx.save()
          ctx.globalAlpha = a * alfa
          ctx.translate(x - d * 0.6, y + d)
          ctx.rotate(gira)
          ctx.scale(dir * k, k)
          ctx.fillStyle = cor2
          passaro(ctx, fase)
          ctx.restore()
        }
      }
      if (w >= 760 && p < 0.4) {
        const e = Math.max(0.85, Math.min(1.7, h / 640))
        const x0 = w * 0.2
        const y0 = chaoEm(x0, h) + 6 - 128 * e
        for (const s of [-1, 1]) {
          const u = p / 0.4
          solta(
            x0 + s * (52 * e + u ** 1.3 * w * 0.42),
            y0 - Math.sin(Math.min(1, u * 1.1) * 1.5) * h * 0.5,
            k0 * (0.95 + u * 0.3),
            t * 13 + s,
            entre(u, 1, 0.82),
            -s * 0.4,
            s,
          )
        }
      }
      const x = cruza(q, w * 0.5)
      const a = ida(p, 0.08, 0.93)
      for (const b of bando) {
        const bx = x - lado * b.atras * w * 0.9 + Math.sin(t * 0.9 + b.f) * 26
        const by = h * (0.16 + b.y * 0.34) + Math.sin(t * 1.3 + b.f * 2) * 18 - Math.sin(p * Math.PI) * h * 0.05
        if (bx < -60 || bx > w + 60) continue
        const plana = Math.sin(t * 0.8 + b.f) > 0.55 ? 0.3 : 1
        solta(
          bx,
          by,
          k0 * b.k,
          plana < 1 ? 0.5 + Math.sin(t * 2) * 0.2 : t * b.v + b.f,
          a,
          Math.cos(t * 1.3 + b.f * 2) * 0.14,
          lado,
        )
      }
    },
  }
}

/* ---------- O ESPANTALHO ABRE OS OLHOS ---------- */

export function acordado(susto: Susto): Passagem {
  return {
    dura: 9,
    som: [
      { em: 0.12, vol: 0.07, faz: (s) => s.nota(74, 0, 2.4, 0.5, 'sawtooth', 62) },
      { em: 0.2, vol: 0.05, faz: (s) => s.chiado(0, 2.6, 0.4, 640, 'bandpass', 2.4) },
    ],
    desenha({ p, t }) {
      const pisca = Math.abs(p - 0.42) < 0.012 || Math.abs(p - 0.63) < 0.012 ? 0.05 : 1
      susto.olhos = p > 0.985 ? 0 : ida(p, 0.18, 0.86, 0.98) * pisca * (0.92 + 0.08 * Math.sin(t * 3))
    },
  }
}

/* ---------- A ARANHA DESCE PELO FIO ---------- */

type Desenha = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  t: number,
  mexe: number,
  alfa: number,
) => void

export function descida(c: ContextoAmbiente, doTopo: () => number, desenha: Desenha): Passagem {
  const linha = c.cor(c.claro ? 'fg2' : 'fg', 1)
  return {
    dura: 17,
    som: {
      em: 0.1,
      vol: 0.03,
      faz: (s) => [0, 1, 2, 3, 4].forEach((i) => s.chiado(i * 0.16, 0.02, 0.4, 3600, 'bandpass', 5)),
    },
    desenha({ ctx, w, h, t, p, lado, sorteio }) {
      const x = lado > 0 ? w * (0.86 + sorteio * 0.07) : w * (0.05 + sorteio * 0.06)
      const fundo = h * (0.4 + sorteio * 0.16)
      const degraus = (u: number) => u + Math.sin(u * 26) * 0.018
      const y = doTopo() + 8 + (degraus(entre(p, 0, 0.38)) - entre(p, 0.66, 1)) * fundo
      const oscila = Math.sin(t * 1.1) * 10 * entre(p, 0.05, 0.4) * entre(p, 1, 0.7)
      const mexe = p < 0.38 || p > 0.66 ? 1 : 0.2 + Math.max(0, Math.sin(t * 1.4)) ** 8
      ctx.strokeStyle = linha
      ctx.lineWidth = 0.9
      ctx.globalAlpha = c.claro ? 0.5 : 0.42
      ctx.beginPath()
      ctx.moveTo(x, doTopo())
      ctx.quadraticCurveTo(x, (doTopo() + y) / 2, x + oscila, y)
      ctx.stroke()
      desenha(ctx, x + oscila, y + 6, Math.max(13, h / 46), t, mexe, ida(p, 0.03, 0.97) * (c.claro ? 0.7 : 1))
    },
  }
}
