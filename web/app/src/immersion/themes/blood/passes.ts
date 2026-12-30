import { fita, semente, type Ponto } from '@/immersion/kit/figures'
import { nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- GOTA PESADA ---------- */

function gota(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(64, 112, (g) => {
    const corpo = new Path2D('M32 2C34 30 56 56 56 78A24 24 0 0 1 8 78C8 56 30 30 32 2Z')
    const v = g.createRadialGradient(25, 72, 3, 32, 76, 34)
    v.addColorStop(0, c.cor('blood2', 1))
    v.addColorStop(0.4, c.cor('blood', 1))
    v.addColorStop(1, c.cor('blood-dim', 1))
    g.fillStyle = v
    g.fill(corpo)
    g.save()
    g.clip(corpo)
    const s = g.createLinearGradient(8, 0, 56, 0)
    s.addColorStop(0, c.cor('bg', 0.55))
    s.addColorStop(0.3, c.cor('bg', 0))
    s.addColorStop(0.75, c.cor('bg', 0))
    s.addColorStop(1, c.cor('bg', 0.62))
    g.fillStyle = s
    g.fillRect(0, 0, 64, 112)
    g.restore()
    g.fillStyle = c.cor('fg', 0.72)
    g.beginPath()
    g.ellipse(22, 70, 3.2, 8, 0.28, 0, 7)
    g.fill()
    g.fillStyle = c.cor('fg', 0.3)
    g.beginPath()
    g.ellipse(43, 88, 2.4, 6, 0.7, 0, 7)
    g.fill()
  })
}

/* ---------- MAO MARCADA NO VIDRO ---------- */

const DEDOS: readonly (readonly [number, number, number, number, number])[] = [
  [-46, 6, -0.86, 13.5, 66],
  [-31, -44, -0.2, 12.5, 82],
  [-7, -52, -0.03, 13, 92],
  [18, -49, 0.12, 12.5, 84],
  [40, -34, 0.32, 10.5, 64],
]

function mao(c: ContextoAmbiente): HTMLCanvasElement {
  const L = 560
  const forma = tela(L, L, (g) => {
    g.scale(2, 2)
    g.translate(140, 168)
    g.fillStyle = c.cor('blood', 1)
    g.fill(
      new Path2D('M-42-34C-28-46 30-50 47-30 54-10 50 20 42 42 32 58 8 62-10 58-34 52-52 30-52 8-52-8-50-24-42-34Z'),
    )
    for (const [x, y, a, r, l] of DEDOS) {
      const p = (u: number): Ponto => [x + Math.sin(a) * l * u + Math.sin(u * 3) * a * 5, y - Math.cos(a) * l * u]
      fita(
        g,
        Array.from({ length: 15 }, (_, i) => p(i / 14)),
        (u) => r * (0.86 + 0.14 * Math.sin(u * 9.4 + 1)) * (u > 0.86 ? Math.sqrt(1 - ((u - 0.86) / 0.15) ** 2) : 1),
      )
    }
  })
  return tela(L, L, (g) => {
    const r = semente(1777)
    const tira = nevoa(c, 'bg', 64)
    g.drawImage(forma, 0, 0)
    g.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 150; i++) {
      const s = 18 + r() * 74
      g.globalAlpha = 0.12 + r() * 0.36
      g.drawImage(tira, r() * L - s / 2, r() * L - s / 2, s, s)
    }
    for (const [x, y, a, , l] of DEDOS) {
      for (const u of [0.05, 0.4, 0.68]) {
        g.globalAlpha = 0.24
        const s = 40
        g.save()
        g.translate(280 + (x + Math.sin(a) * l * u) * 2, 336 + (y - Math.cos(a) * l * u) * 2)
        g.rotate(a)
        g.drawImage(tira, -s, -s * 0.24, s * 2, s * 0.48)
        g.restore()
      }
    }
    g.lineWidth = 1.1
    for (let i = 0; i < 1100; i++) {
      const x = r() * L
      const y = r() * L
      const k = Math.sin(x * 0.02) * 6
      g.globalAlpha = 0.1 + r() * 0.42
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + 7, y + k * 0.5 - 3, x + 13 + r() * 8, y + k)
      g.stroke()
    }
    g.globalAlpha = 0.5
    g.lineWidth = 5
    g.lineCap = 'round'
    for (const d of [
      'M190 330C230 280 300 270 372 290',
      'M196 370C250 330 310 330 380 344',
      'M236 282C210 330 214 390 246 446',
    ])
      g.stroke(new Path2D(d))
    g.globalCompositeOperation = 'source-atop'
    g.globalAlpha = 1
    const v = g.createLinearGradient(0, 40, 0, 480)
    v.addColorStop(0, c.cor('blood2', 0.34))
    v.addColorStop(0.5, c.cor('blood-dim', 0.1))
    v.addColorStop(1, c.cor('blood-dim', 0.75))
    g.fillStyle = v
    g.fillRect(0, 0, L, L)
  })
}

/* ---------- O QUE ACONTECE ---------- */

type Pingo = { x: number; r: number; onde: number; em: number; y: number; v: number; caiu: number }
type Vaso = { x: number; y: number; x2: number; y2: number; em: number; larg: number }

function vasos(w: number, h: number, r: () => number): Vaso[] {
  const l: Vaso[] = []
  const cresce = (x: number, y: number, a: number, em: number, larg: number, vida: number): void => {
    let px = x
    let py = y
    let ang = a
    for (let i = 0; i < vida && l.length < 1500; i++) {
      ang += (r() - 0.5) * 0.62
      const passo = 9 + r() * 10
      const nx = px + Math.cos(ang) * passo
      const ny = py + Math.sin(ang) * passo
      const k = larg * (1 - (i / vida) * 0.75)
      l.push({ x: px, y: py, x2: nx, y2: ny, em: em + i, larg: k })
      px = nx
      py = ny
      if (r() < 0.17 && larg > 0.7)
        cresce(px, py, ang + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.6), em + i, larg * 0.62, vida * 0.55)
    }
  }
  const alcance = Math.min(w, h * 1.5) / 40
  for (let i = 0; i < 15; i++) {
    const lado = i % 4
    const u = r()
    const [x, y] = ([
      [0, u * h],
      [w, u * h],
      [u * w, 0],
      [u * w, h],
    ][lado] ?? [0, 0]) as [number, number]
    cresce(x, y, Math.atan2(h / 2 - y, w / 2 - x) + (r() - 0.5) * 0.7, r() * 7, 3.6, alcance + r() * 9)
  }
  return l
}

export function sangra(c: ContextoAmbiente) {
  const img = gota(c)
  const palma = mao(c)
  const calor = nevoa(c, 'blood')
  const respingo = nevoa(c, 'blood2', 32)
  const junto = c.claro ? 'source-over' : 'lighter'
  const vivo = c.cor('blood2', 0.85)
  let pingos: Pingo[] = []
  let teia: Vaso[] = []
  let fios: { x: number; y: number; v: number; l: number }[] = []

  const tum = (em: number) => ({
    em,
    vol: 0.2,
    faz: (s: { nota: (f: number, i: number, d: number, v: number, t?: OscillatorType, ate?: number) => void }) => {
      s.nota(62, 0, 0.24, 0.9, 'sine', 36)
      s.nota(54, 0.24, 0.3, 0.7, 'sine', 32)
    },
  })

  const pinga = (
    ctx: CanvasRenderingContext2D,
    o: (typeof pingos)[number],
    x: number,
    u: number,
    dt: number,
    f: number,
  ): void => {
    const topo = 58
    const pende = Math.min(1, u / 0.12)
    if (pende < 1) o.y = topo + pende * o.r * 1.6
    else {
      o.v += 1150 * dt
      o.y += o.v * dt
    }
    const estica = 1 + Math.min(0.75, o.v / 1300)
    const l = o.r * (0.5 + pende * 0.5)
    ctx.globalAlpha = f
    if (o.v < 260) {
      ctx.strokeStyle = c.cor('blood', 0.9)
      ctx.lineWidth = Math.max(0.6, l * 0.16 * (1 - o.v / 260))
      ctx.beginPath()
      ctx.moveTo(x, topo - 6)
      ctx.lineTo(x, o.y - l)
      ctx.stroke()
    }
    ctx.drawImage(img, x - l * 0.57, o.y - l * 1.5 * estica, l * 1.14, l * 2 * estica)
  }
  const anel = (
    ctx: CanvasRenderingContext2D,
    o: (typeof pingos)[number],
    x: number,
    poca: number,
    s: number,
    f: number,
  ): void => {
    ctx.strokeStyle = vivo
    for (let k = 0; k < 3; k++) {
      const a = s * 0.75 - k * 0.24
      if (a <= 0 || a >= 1) continue
      ctx.globalAlpha = f * (1 - a) * 0.6
      ctx.lineWidth = 1.8 * (1 - a) + 0.4
      ctx.beginPath()
      ctx.ellipse(x, poca, o.r * (0.5 + a * 4.4), o.r * (0.12 + a * 0.9), 0, 0, 7)
      ctx.stroke()
    }
    for (let k = 0; k < 9 && s < 0.9; k++) {
      const a = -Math.PI / 2 + (k - 4) * 0.27
      const d = s * o.r * (3.1 + (k % 3))
      const q = o.r * 0.16 * (1 - s)
      ctx.globalAlpha = f * (1 - s)
      ctx.drawImage(respingo, x + Math.cos(a) * d - q, poca + Math.sin(a) * d + s * s * o.r * 5.5 - q, q * 2.4, q * 2.4)
    }
  }

  return passagem(
    c,
    {
      dura: 13,
      som: [0.16, 0.27, 0.36, 0.5, 0.63].map((em) => ({
        em,
        vol: 0.1,
        faz: (s, k) => s.nota(820 + k * 300, 0, 0.11, 0.6, 'sine', 330),
      })),
      comeca(w) {
        const n = Math.round(Math.min(26, 9 + w / 95))
        pingos = Array.from({ length: n }, () => ({
          x: sorte(0.02, 0.98),
          r: sorte(0.5, 1) ** 1.6 * 26 + 6,
          onde: sorte(0.014, 0.044),
          em: sorte(0, 0.6),
          y: 0,
          v: 0,
          caiu: -1,
        }))
      },
      desenha({ ctx, w, h, dt, p }) {
        const f = entre(p, 1, 0.92)
        for (const o of pingos) {
          const u = p - o.em
          if (u <= 0) continue
          const x = o.x * w
          const poca = c.ceu ? h * (1 - o.onde) : h + 60
          if (o.caiu < 0) {
            pinga(ctx, o, x, u, dt, f)
            if (o.y > poca) o.caiu = p
          } else if (c.ceu) {
            anel(ctx, o, x, poca, (p - o.caiu) * 13, f)
          }
        }
      },
    },
    {
      dura: 10,
      som: [0.12, 0.27, 0.42, 0.57, 0.72].map(tum),
      comeca(w, h) {
        teia = vasos(w, h, semente(sorte(1, 1e6)))
      },
      desenha({ ctx, w, h, p }) {
        const cresce = entre(p, 0, 0.5) * 58
        const f = ida(p, 0.05, 0.72)
        const s = (((p - 0.12) / 0.15) % 1) * 1.5
        const b = p > 0.12 && p < 0.86 ? Math.exp(-s * 6) + 0.7 * Math.exp(-Math.abs(s - 0.28) * 14) : 0
        ctx.globalCompositeOperation = junto
        for (const [x, y] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ] as const) {
          const r = Math.max(w, h) * 0.42
          ctx.globalAlpha = f * (0.14 + b * 0.42) * (c.claro ? 0.6 : 1)
          ctx.drawImage(calor, x * w - r, y * h - r, r * 2, r * 2)
        }
        ctx.globalCompositeOperation = 'source-over'
        ctx.lineCap = 'round'
        for (const [cor, extra, a] of [
          [c.cor('blood', 1), 2.2, 0.35],
          [vivo, 0, 0.5 + b * 0.5],
        ] as const) {
          ctx.strokeStyle = cor
          ctx.globalAlpha = f * a
          for (let k = 0; k < 4; k++) {
            ctx.lineWidth = (k + 0.7) * (0.9 + b * 0.45) + extra
            ctx.beginPath()
            for (const v of teia) {
              if (v.em > cresce || Math.min(3, Math.floor(v.larg)) !== k) continue
              ctx.moveTo(v.x, v.y)
              ctx.lineTo(v.x2, v.y2)
            }
            ctx.stroke()
          }
        }
      },
    },
    {
      dura: 12,
      som: { em: 0.05, vol: 0.14, faz: (s) => s.chiado(0, 0.16, 0.9, 240, 'lowpass') },
      comeca() {
        fios = Array.from({ length: 8 }, (_, i) => ({
          x: i < 5 ? -40 + i * 19 + sorte(-5, 5) : [-34, -6, 26][i - 5]!,
          y: i < 5 ? 34 + Math.sin(i * 0.8) * 16 : [-78, -104, -92][i - 5]!,
          v: i < 5 ? sorte(0.4, 1) : sorte(0.16, 0.34),
          l: sorte(1.6, 3.6),
        }))
      },
      desenha({ ctx, h, w, p, sorteio, lado }) {
        const T = Math.max(210, Math.min(360, h * 0.4))
        const k = T / 310
        const x = w * (sorteio < 0.5 ? 0.13 + sorteio * 0.2 : 0.67 + (sorteio - 0.5) * 0.3)
        const y = h * 0.44
        const bate = entre(p, 0.03, 0.055)
        const f = bate * entre(p, 1, 0.72)
        ctx.translate(x, y)
        ctx.rotate(lado * 0.16)
        ctx.scale(k * lado * (1.12 - bate * 0.12), k * (1.12 - bate * 0.12))
        ctx.globalAlpha = f
        ctx.drawImage(palma, -140, -168, 280, 280)
        const pinga = entre(p, 0.3, 0.86)
        ctx.strokeStyle = c.cor('blood', 1)
        ctx.fillStyle = c.cor('blood', 1)
        ctx.lineCap = 'round'
        for (const o of fios) {
          const l = pinga * o.v * 190
          ctx.globalAlpha = f * 0.85
          ctx.lineWidth = o.l * 0.8
          ctx.beginPath()
          ctx.moveTo(o.x, o.y)
          ctx.quadraticCurveTo(o.x + 3, o.y + l * 0.5, o.x, o.y + l)
          ctx.stroke()
          ctx.beginPath()
          ctx.ellipse(o.x, o.y + 2 + l, o.l * 0.95, o.l * 1.6, 0, 0, 7)
          ctx.fill()
        }
      },
    },
  )
}
