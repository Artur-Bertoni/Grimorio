import { cruza, semente, type Ponto } from '@/immersion/kit/figures'
import { luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente, TokenCor } from '@/immersion/types'

/* ---------- ARCO ELETRICO ---------- */

const NAVE = new Path2D(
  'M-46-13L-36-12-27-5-15-13H9L25-5 45-1C48 0 48 3 45 4L38 7H29L27 11H15L13 7H-19L-21 11H-33L-35 7H-43L-48 2Z',
)
const CONTORNO = new Path2D('M-46-13L-36-12-27-5-15-13H9L25-5 45-1')
const VIDROS = new Path2D('M8-11.500L21-4.500H-1V-11.500ZM-3-11.500V-4.500H-21L-14-11.500Z')
const FACHO = new Path2D('M46 0L140-11V15L46 3Z')

function arco(a: Ponto, b: Ponto, solto: number): Ponto[] {
  let pts: Ponto[] = [a, b]
  let d = solto
  for (let n = 0; n < 6; n++) {
    const novo: Ponto[] = []
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i] as Ponto
      const [x1, y1] = pts[i + 1] as Ponto
      novo.push([x0, y0], [(x0 + x1) / 2 + sorte(-d, d), (y0 + y1) / 2 + sorte(-d, d)])
    }
    novo.push(pts.at(-1) as Ponto)
    pts = novo
    d *= 0.52
  }
  return pts
}

/* ---------- O TREM ELEVADO ---------- */

function vagao(c: ContextoAmbiente, frente: boolean): HTMLCanvasElement {
  return tela(300, 66, (g) => {
    const corpo = frente
      ? new Path2D('M0 8H196C240 8 276 26 296 50 298 56 294 60 288 60H0Z')
      : new Path2D('M2 8H296Q299 8 299 12V56Q299 60 295 60H2Z')
    const v = g.createLinearGradient(0, 8, 0, 60)
    v.addColorStop(0, c.cor('line2', 1))
    v.addColorStop(0.25, c.cor('bg4', 1))
    v.addColorStop(1, c.cor('bg', 1))
    g.fillStyle = v
    g.fill(corpo)
    g.save()
    g.clip(corpo)
    const r = semente(frente ? 31 : 57)
    for (let i = 0; i < (frente ? 9 : 14); i++) {
      const x = 12 + i * 20.4
      g.fillStyle = c.cor(r() > 0.22 ? 'gold2' : 'bg3', 0.95)
      g.fillRect(x, 20, 15, 15)
      if (r() > 0.45) {
        g.fillStyle = c.cor('bg', 0.85)
        g.beginPath()
        g.arc(x + 5 + r() * 5, 28, 3, 0, 7)
        g.rect(x + 2 + r() * 4, 30, 8, 6)
        g.fill()
      }
    }
    if (frente) {
      g.fillStyle = c.cor('gold2', 0.9)
      g.fill(new Path2D('M206 20H226C246 24 262 34 270 42H206Z'))
    }
    g.fillStyle = c.cor('blood2', 1)
    g.fillRect(0, 44, 300, 2.4)
    g.fillStyle = c.cor('fg', 0.4)
    g.fillRect(0, 9, 300, 1)
    g.restore()
  })
}

export function cidade(c: ContextoAmbiente) {
  const rosa = nevoa(c, 'blood2')
  const ciano = nevoa(c, 'gold2')
  const ponto = luz(c, 'fg', 0.9, 48)
  const vagoes = [vagao(c, true), vagao(c, false)]
  const junto = c.claro ? 'source-over' : 'lighter'
  const denso = c.claro ? 0.4 : 1
  let piscas: { em: number; v: number }[] = []
  let arcos: { pts: Ponto[]; cor: TokenCor }[] = []
  let refaz = 0
  let fagulhas: { x: number; y: number; vx: number; vy: number; v: number }[] = []
  let naves: { y: number; em: number; v: number; k: number; cor: TokenCor }[] = []

  const estalo = (em: number, vol = 0.09) => ({
    em,
    vol,
    faz: (
      s: {
        chiado: (i: number, d: number, v: number, f: number, t?: BiquadFilterType, q?: number) => void
        nota: (f: number, i: number, d: number, v: number, t?: OscillatorType, ate?: number) => void
      },
      k: number,
    ) => {
      for (let i = 0; i < 5; i++) s.chiado(i * 0.05 + k * 0.02, 0.03, 0.9 - i * 0.12, 3400 + k * 1600, 'bandpass', 4)
      s.nota(100, 0, 0.4, 0.4, 'sawtooth', 96)
    },
  })

  const clarao = (ctx: CanvasRenderingContext2D, w: number, h: number, f: number): void => {
    const r = Math.max(w, h)
    for (const [img, x, y, k, a] of [
      [rosa, 0.06, 0.3, 0.55, 0.75],
      [ciano, 0.96, 0.5, 0.55, 0.7],
      [rosa, 0.62, 1.06, 0.4, 0.6],
      [ciano, 0.22, 1.05, 0.34, 0.55],
      [rosa, 0.8, -0.05, 0.36, 0.45],
    ] as const) {
      ctx.globalAlpha = f * a * denso
      ctx.drawImage(img, x * w - r * k, y * h - r * k, r * k * 2, r * k * 2)
    }
  }
  const tubo = (ctx: CanvasRenderingContext2D, x: number, h: number, cor: TokenCor, liga: number): void => {
    for (const [l, a, q] of [
      [22, 0.1, cor],
      [8, 0.3, cor],
      [2.6, 1, 'fg'],
    ] as const) {
      ctx.strokeStyle = c.cor(q, 1)
      ctx.globalAlpha = liga * a * denso
      ctx.lineWidth = l
      ctx.beginPath()
      ctx.moveTo(x, h * 0.14)
      ctx.lineTo(x, h * 0.96)
      ctx.stroke()
    }
  }
  const faisca = (w: number, h: number, cheio: boolean): void => {
    refaz = sorte(0.05, 0.11)
    arcos = []
    const n = cheio ? Math.round(sorte(1, 3.4)) : 0
    for (let i = 0; i < n; i++) {
      const esq = sorte() < 0.5
      const y = sorte(0.14, 0.86) * h
      const x = (esq ? 0.012 : 0.988) * w
      const l = sorte(0.06, 0.24) * w
      const q: Ponto = [x + (esq ? l : -l), y + sorte(-0.2, 0.28) * h]
      arcos.push({ pts: arco([x, y], q, l * 0.2), cor: esq ? 'blood2' : 'gold2' })
      for (let k = 0; k < 5; k++)
        fagulhas.push({ x: q[0], y: q[1], vx: sorte(-150, 150), vy: sorte(-190, 40), v: sorte(0.4, 1) })
    }
  }
  const raio = (ctx: CanvasRenderingContext2D, a: (typeof arcos)[number], b: number): void => {
    for (const [l, k, cor] of [
      [9, 0.16, a.cor],
      [3, 0.6, a.cor],
      [1.1, 1, 'fg'],
    ] as const) {
      ctx.strokeStyle = c.cor(cor, 1)
      ctx.globalAlpha = k * (0.5 + b * 0.5) * denso
      ctx.lineWidth = l
      ctx.beginPath()
      for (const [x, y] of a.pts) ctx.lineTo(x, y)
      ctx.stroke()
    }
  }
  const chove = (ctx: CanvasRenderingContext2D, dt: number): void => {
    for (const o of fagulhas) {
      o.v -= dt * 1.5
      o.vy += 520 * dt
      o.x += o.vx * dt
      o.y += o.vy * dt
      if (o.v <= 0) continue
      const s = 5 * o.v + 1
      ctx.globalAlpha = o.v * denso
      ctx.drawImage(ponto, o.x - s, o.y - s, s * 2, s * 2)
    }
  }

  return passagem(
    c,
    {
      dura: 9,
      som: [estalo(0.05), estalo(0.2), estalo(0.31, 0.12), estalo(0.48, 0.12), estalo(0.6), estalo(0.78, 0.06)],
      comeca() {
        piscas = [0.04, 0.12, 0.2, 0.31, 0.42, 0.48, 0.6, 0.7, 0.79].map((em) => ({ em, v: sorte(0.55, 1) }))
        fagulhas = []
        refaz = 0
      },
      desenha({ ctx, w, h, t, dt, p }) {
        let b = 0
        for (const o of piscas) if (p > o.em) b = Math.max(b, o.v * Math.exp(-(p - o.em) * 21))
        const cheio = ida(p, 0.32, 0.86)
        const zumbe = cheio * (0.4 + Math.sin(t * 9) * 0.06)
        const f = Math.min(1, zumbe + b * 0.8)
        ctx.globalCompositeOperation = junto
        clarao(ctx, w, h, f)
        ctx.lineCap = 'round'
        for (const [i, [x, cor]] of (
          [
            [0.012, 'blood2'],
            [0.988, 'gold2'],
          ] as const
        ).entries()) {
          const liga = Math.min(1, cheio * 0.55 + b + (Math.sin(t * 23 + i * 2) > 0.7 ? -0.3 : 0))
          if (liga <= 0) continue
          tubo(ctx, x * w, h, cor, liga)
        }
        refaz -= dt
        if (refaz <= 0) {
          faisca(w, h, cheio > 0.3)
        }
        ctx.lineJoin = 'round'
        for (const a of arcos) raio(ctx, a, b)
        chove(ctx, dt)
        if (fagulhas.length > 90) fagulhas = fagulhas.filter((o) => o.v > 0)
      },
    },
    {
      dura: 9,
      som: {
        em: 0.1,
        vol: 0.12,
        faz: (s) => {
          s.chiado(0, 5.6, 0.5, 720, 'bandpass', 0.8)
          s.nota(92, 0, 5, 0.25, 'sawtooth', 138)
        },
      },
      desenha(q) {
        const { ctx, w, h, t, p, lado } = q
        const k = Math.max(0.8, Math.min(1.35, h / 760))
        const y = h * 0.86
        const f = ida(p, 0.08, 0.92)
        ctx.globalAlpha = f * (c.claro ? 0.4 : 0.9)
        ctx.fillStyle = c.cor(c.claro ? 'line2' : 'bg3', 1)
        ctx.fillRect(0, y, w, 4 * k)
        for (let x = (w % 260) / 2; x < w; x += 260) ctx.fillRect(x, y, 9 * k, h - y)
        const l = 300 * k
        const n = 6
        const x = cruza(q, n * l)
        for (let i = 0; i < n; i++) {
          const vx = x - lado * (i - (n - 1) / 2) * l * 1.006
          const img = vagoes[i ? 1 : 0] as HTMLCanvasElement
          ctx.save()
          ctx.translate(vx, y - 60 * k + Math.sin(t * 30 + i) * 0.4)
          ctx.scale(lado * k, k)
          ctx.globalAlpha = c.claro ? 0.8 : 1
          ctx.drawImage(img, -150, 0)
          ctx.globalCompositeOperation = junto
          ctx.globalAlpha = 0.34 * denso
          ctx.drawImage(ciano, -165, -36, 330, 130)
          ctx.globalAlpha = 0.5 * denso
          ctx.drawImage(rosa, -160, 38, 320, 54)
          if (!i) {
            const g = ctx.createLinearGradient(140, 0, 560, 0)
            g.addColorStop(0, c.cor('fg', 0.55 * denso))
            g.addColorStop(1, c.cor('gold2', 0))
            ctx.globalAlpha = 1
            ctx.fillStyle = g
            ctx.beginPath()
            ctx.moveTo(140, 50)
            ctx.lineTo(560, 4)
            ctx.lineTo(560, 92)
            ctx.lineTo(140, 55)
            ctx.fill()
            ctx.drawImage(ponto, 124, 34, 36, 36)
          }
          ctx.restore()
        }
      },
    },
    {
      dura: 14,
      som: [0.06, 0.3, 0.55].map((em) => ({
        em,
        vol: 0.07,
        faz: (s, k) => s.nota(180 + k * 60, 0, 2.2, 0.35, 'sawtooth', 96),
      })),
      comeca() {
        naves = Array.from({ length: 26 }, (_, i) => ({
          y: (i % 3) * 0.075 + sorte(-0.012, 0.012),
          em: sorte(0, 0.72),
          v: sorte(0.13, 0.26),
          k: 0.7 + (i % 3) * 0.36,
          cor: i % 3 === 1 ? 'blood2' : 'gold2',
        }))
      },
      desenha({ ctx, w, h, p, lado }) {
        for (const [i, n] of naves.entries()) {
          const u = (p - n.em) / n.v
          if (u <= 0 || u >= 1) continue
          const s = i % 3 === 1 ? -lado : lado
          const x = s > 0 ? -160 + (w + 320) * u : w + 160 - (w + 320) * u
          const y = h * (0.24 + n.y) + Math.sin(u * 5 + i) * 7
          ctx.save()
          ctx.translate(x, y)
          ctx.scale(s * n.k, n.k)
          const g = ctx.createLinearGradient(-170, 0, 0, 0)
          g.addColorStop(0, c.cor('blood2', 0))
          g.addColorStop(1, c.cor('blood2', 0.55 * denso))
          ctx.globalCompositeOperation = junto
          ctx.fillStyle = g
          ctx.fillRect(-170, 0, 124, 3)
          ctx.globalCompositeOperation = 'source-over'
          ctx.fillStyle = c.cor(c.claro ? 'fg3' : 'bg', 1)
          ctx.fill(NAVE)
          ctx.strokeStyle = c.cor(n.cor, 0.9)
          ctx.lineWidth = 0.9
          ctx.stroke(CONTORNO)
          ctx.fillStyle = c.cor('gold2', 0.7)
          ctx.fill(VIDROS)
          ctx.globalCompositeOperation = junto
          ctx.globalAlpha = denso
          ctx.strokeStyle = c.cor(n.cor, 1)
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(-40, 1.5)
          ctx.lineTo(34, 1.5)
          ctx.stroke()
          const farol = ctx.createLinearGradient(46, 0, 140, 0)
          farol.addColorStop(0, c.cor('fg', 0.34))
          farol.addColorStop(1, c.cor('fg', 0))
          ctx.fillStyle = farol
          ctx.fill(FACHO)
          ctx.drawImage(ponto, 40, -4, 12, 12)
          ctx.drawImage(rosa, -60, -10, 24, 22)
          for (const px of [-27, 21]) {
            ctx.globalAlpha = 0.9 * denso
            ctx.drawImage(ciano, px - 9, 8, 18, 11)
            ctx.globalAlpha = 0.4 * denso
            ctx.drawImage(ciano, px - 5, 9, 10, 30)
          }
          ctx.restore()
        }
        ctx.globalAlpha = entre(p, 0, 0.1)
      },
    },
  )
}
