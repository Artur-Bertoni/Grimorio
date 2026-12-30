import { cruza, fita, semente, vulto, type Ponto } from '@/immersion/kit/figures'
import { luz } from '@/immersion/kit/paint'
import { ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { devoradora } from './devourer'

/* ---------- ALGAS NO PE DA TELA ---------- */

type Alga = { x: number; l: number; larg: number; fase: number; tom: number }

function algas(c: ContextoAmbiente) {
  let l: Alga[] = []
  let medida = 0
  const tons = [c.cor(c.claro ? 'fg3' : 'bg', 1), c.cor('blood-dim', 1), c.cor(c.claro ? 'fg3' : 'bg3', 1)]
  return (w: number, h: number, t: number): void => {
    if (Math.round(w) !== medida) {
      medida = Math.round(w)
      const r = semente(515)
      const n = w < 700 ? 12 : 30
      l = Array.from({ length: n }, (_, i) => {
        const lado = i % 2
        const u = r() ** 1.5 * 0.24
        return {
          x: lado ? 1 - u : u,
          l: (0.16 + r() * 0.28) * (1 - u * 2),
          larg: 5 + r() * 8,
          fase: r() * 6,
          tom: i % 3,
        }
      })
    }
    const { ctx } = c
    for (const a of l) {
      const pts: Ponto[] = []
      const alt = a.l * h
      for (let i = 0; i <= 14; i++) {
        const u = i / 14
        pts.push([
          a.x * w + Math.sin(t * 0.55 + a.fase - u * 2.6) * 30 * u + Math.sin(t * 0.21 + a.fase) * 16 * u,
          h + 12 - alt * u,
        ])
      }
      ctx.fillStyle = tons[a.tom] as string
      ctx.globalAlpha = c.claro ? 0.22 : 0.88
      fita(ctx, pts, (u) => a.larg * (1 - u) ** 0.6 * (0.72 + 0.28 * Math.sin(u * 26 + a.fase)))
    }
    ctx.globalAlpha = 1
  }
}

/* ---------- O TUBARAO VISTO DE BAIXO ---------- */

function tubarao(g: CanvasRenderingContext2D, t: number): void {
  const eixo = (u: number): Ponto => [0.5 - u, Math.sin(t * 2.3 - u * 4.2) * 0.062 * u ** 1.5]
  const pts: Ponto[] = Array.from({ length: 27 }, (_, i) => eixo(i / 26))
  fita(g, pts, (u) => {
    if (u < 0.36) return 0.085 * Math.sin((u / 0.36) * Math.PI * 0.5) ** 0.62
    return 0.085 * (1 - (u - 0.36) / 0.68) ** 1.25 + 0.004
  })
  for (const s of [1, -1]) {
    g.beginPath()
    g.moveTo(0.21, 0.055 * s)
    g.bezierCurveTo(0.15, 0.16 * s, 0.05, 0.25 * s, -0.045, 0.29 * s)
    g.bezierCurveTo(-0.01, 0.21 * s, 0.03, 0.12 * s, 0.045, 0.058 * s)
    g.fill()
    const [bx, by] = eixo(0.66)
    g.beginPath()
    g.moveTo(bx + 0.03, by + 0.025 * s)
    g.quadraticCurveTo(bx - 0.02, by + 0.085 * s, bx - 0.065, by + 0.1 * s)
    g.quadraticCurveTo(bx - 0.045, by + 0.05 * s, bx - 0.035, by + 0.014 * s)
    g.fill()
  }
  const [cx, cy] = eixo(0.98)
  const vira = Math.sin(t * 2.3 - 4.6) * 0.5
  g.save()
  g.translate(cx, cy)
  g.rotate(vira * 0.5)
  g.beginPath()
  g.moveTo(0.045, 0)
  g.quadraticCurveTo(-0.03, 0.02, -0.115, 0.05 + vira * 0.03)
  g.quadraticCurveTo(-0.05, 0, -0.105, -0.03 + vira * 0.03)
  g.quadraticCurveTo(-0.02, -0.018, 0.045, 0)
  g.fill()
  g.restore()
}

/* ---------- O LEVIATA ---------- */

function leviata(c: ContextoAmbiente) {
  const luzinha = luz(c, 'gold2', 1, 48)
  return (g: CanvasRenderingContext2D, t: number, alfa: number, so: 'corpo' | 'luz'): void => {
    const pts: Ponto[] = Array.from({ length: 56 }, (_, i) => {
      const u = i / 55
      return [0.5 - u * 1.05, Math.sin(t * 1.15 - u * 8.5) * (0.02 + 0.085 * u) + Math.sin(t * 0.4 + u * 3) * 0.02]
    })
    if (so === 'corpo') {
      fita(g, pts, (u) => (u < 0.06 ? 0.018 + u * 0.36 : 0.042 * (1 - u) ** 0.7 + 0.002))
      g.beginPath()
      for (let i = 5; i < 52; i++) {
        const [x, y] = pts[i] as Ponto
        const s = 0.07 * (1 - i / 56) ** 0.6 * (0.8 + 0.2 * Math.sin(t * 3 - i))
        g.moveTo(x + 0.012, y - 0.02)
        g.lineTo(x - 0.022, y - s)
        g.lineTo(x - 0.014, y - 0.01)
      }
      g.fill()
      const [hx, hy] = pts[0] as Ponto
      g.save()
      g.translate(hx, hy)
      g.scale(0.0019, 0.0019)
      g.fill(MANDIBULA)
      g.restore()
      return
    }
    for (let i = 4; i < 54; i += 2) {
      const [x, y] = pts[i] as Ponto
      const s = 0.03 * (1 - i / 70)
      g.globalAlpha = alfa * (0.35 + 0.65 * Math.max(0, Math.sin(t * 2.6 - i * 0.34)))
      g.drawImage(luzinha, x - s / 2, y - s / 2 + 0.006, s, s)
    }
    const [hx, hy] = pts[0] as Ponto
    g.globalAlpha = alfa
    g.drawImage(luzinha, hx + 0.004, hy - 0.034, 0.036, 0.036)
  }
}

const MANDIBULA = new Path2D(
  'M-24 14C-26-10-12-24 10-24 34-22 56-12 72 0L60 2 54 10 48 2 42 10 36 2 30 10 24 3 18 6 26 13 32 8 37 14 43 9 48 16C40 24 20 28 2 26-10 26-20 22-24 14ZM-8-22C-20-36-36-44-54-46-42-34-34-24-26-8ZM-16 18C-28 28-42 34-58 34-46 24-38 16-28 6Z',
)

/* ---------- O QUE PASSA NO FUNDO DO MAR ---------- */

export function passam(c: ContextoAmbiente) {
  const contraLuz = vulto(c, { halo: 'blood2', fio: 'blood2', forca: 0.26 })
  const breu = vulto(c, { halo: 'blood', fio: 'blood', forca: 0.2 })
  const serpe = leviata(c)
  const planta = algas(c)
  const junto = c.claro ? 'source-over' : 'lighter'
  const grave = (em: number, f: number, vol = 0.12) => ({
    em,
    vol,
    faz: (s: { nota: (f: number, i: number, d: number, v: number, t?: OscillatorType, ate?: number) => void }) =>
      s.nota(f, 0, 4.2, 0.6, 'sine', f * 0.62),
  })

  const passa = passagem(
    c,
    {
      dura: 17,
      som: grave(0.2, 74),
      desenha(q) {
        const { ctx, w, h, t, p, lado, sorteio } = q
        const T = Math.max(420, Math.min(1250, Math.min(w * 0.62, h * 1.15)))
        const x = cruza(q, T)
        const y = h * (0.3 + sorteio * 0.26) + Math.sin(p * Math.PI) * h * 0.07 * (sorteio > 0.5 ? -1 : 1)
        contraLuz(
          ctx,
          {
            x,
            y,
            k: T,
            lado,
            alfa: ida(p, 0.1, 0.9),
            halo: T * 0.72,
            sobe: 0,
            gira: Math.cos(p * Math.PI) * 0.1 * lado,
          },
          () => tubarao(ctx, t),
        )
      },
    },
    {
      dura: 22,
      som: [grave(0.1, 52), grave(0.5, 98, 0.08)],
      desenha(q) {
        const { ctx, w, h, t, p, lado, sorteio } = q
        const T = Math.max(520, Math.min(1500, w * 0.84))
        const x = cruza(q, T * 1.1)
        const y = h * (0.52 + sorteio * 0.16)
        const f = ida(p, 0.08, 0.92)
        breu(ctx, { x, y, k: T, lado, alfa: f * 0.94, halo: T * 0.52, sobe: 0 }, () => serpe(ctx, t, f, 'corpo'))
        ctx.globalCompositeOperation = junto
        ctx.translate(x, y)
        ctx.scale(T * lado, T)
        serpe(ctx, t, f, 'luz')
      },
    },
    devoradora(c, [
      grave(0.08, 46),
      grave(0.3, 41),
      grave(0.5, 38, 0.14),
      grave(0.68, 33, 0.16),
      { em: 0.72, vol: 0.09, faz: (s) => s.chiado(0, 2.4, 0.5, 240, 'lowpass') },
    ]),
  )
  return (dt: number, w: number, h: number, t: number): void => {
    passa(dt, w, h, t)
    c.ctx.globalCompositeOperation = 'source-over'
    if (w >= innerWidth * 0.8 && h >= 360) planta(w, h, t)
  }
}
