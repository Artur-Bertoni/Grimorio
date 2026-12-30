import { fita, semente, vulto, type Ponto } from '@/immersion/kit/figures'
import { luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- OSSO ---------- */

function brilhoDoOsso(
  g: CanvasRenderingContext2D,
  c: ContextoAmbiente,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  const v = g.createLinearGradient(x0, y0, x1, y1)
  v.addColorStop(0, c.cor('bg4', 1))
  v.addColorStop(0.3, c.cor('fg2', 1))
  v.addColorStop(0.45, c.cor('fg', 1))
  v.addColorStop(0.72, c.cor('fg3', 1))
  v.addColorStop(1, c.cor('bg3', 1))
  return v
}

function falange(g: CanvasRenderingContext2D, c: ContextoAmbiente, a: Ponto, b: Ponto, r: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  g.save()
  g.translate(a[0], a[1])
  g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
  g.beginPath()
  g.moveTo(-r * 0.4, -r * 0.8)
  g.bezierCurveTo(r * 0.5, -r * 1.3, r * 1.1, -r * 0.62, l * 0.3, -r * 0.5)
  g.lineTo(l * 0.7, -r * 0.46)
  g.bezierCurveTo(l - r * 1.1, -r * 0.55, l - r * 0.4, -r * 1.05, l, -r * 0.62)
  g.quadraticCurveTo(l + r * 0.42, 0, l, r * 0.62)
  g.bezierCurveTo(l - r * 0.4, r * 1.05, l - r * 1.1, r * 0.55, l * 0.7, r * 0.46)
  g.lineTo(l * 0.3, r * 0.5)
  g.bezierCurveTo(r * 1.1, r * 0.62, r * 0.5, r * 1.3, -r * 0.4, r * 0.8)
  g.quadraticCurveTo(-r * 0.9, 0, -r * 0.4, -r * 0.8)
  g.closePath()
  g.fillStyle = brilhoDoOsso(g, c, 0, -r, 0, r)
  g.fill()
  g.strokeStyle = c.cor('bg', 0.85)
  g.lineWidth = 0.9
  g.stroke()
  g.restore()
}

type Dedo = { x: number; y: number; a: number; l: readonly [number, number, number, number]; r: number }
const DEDOS: readonly Dedo[] = [
  { x: -15, y: -56, a: -0.98, l: [24, 22, 17, 0], r: 5.4 },
  { x: -10, y: -64, a: -0.24, l: [38, 26, 17, 12], r: 5 },
  { x: -2, y: -66, a: -0.04, l: [41, 29, 20, 13], r: 5.2 },
  { x: 6, y: -65, a: 0.16, l: [38, 27, 18, 12], r: 4.9 },
  { x: 13, y: -61, a: 0.38, l: [34, 21, 14, 10], r: 4.3 },
]

function dedo(g: CanvasRenderingContext2D, c: ContextoAmbiente, i: number, t: number, fecha: number): void {
  const d = DEDOS[i] as (typeof DEDOS)[number]
  let p: Ponto = [d.x, d.y]
  let a = d.a
  const dobra = fecha * (0.52 + i * 0.05) + Math.sin(t * 2.6 + i * 0.8) * 0.13
  for (const [k, l] of d.l.entries()) {
    if (!l) continue
    if (k) a += dobra * (d.a < -0.5 ? 0.6 : 1) * (i < 2 ? 1 : -1) * 0.8
    const q: Ponto = [p[0] + Math.sin(a) * l, p[1] - Math.cos(a) * l]
    falange(g, c, p, q, d.r * (1 - k * 0.14))
    p = q
  }
}

function maoDeOsso(g: CanvasRenderingContext2D, c: ContextoAmbiente, t: number, fecha: number): void {
  falange(g, c, [-6, 40], [-9, -48], 7.4)
  falange(g, c, [8, 40], [9, -48], 6)
  g.fillStyle = c.cor('fg3', 1)
  g.strokeStyle = c.cor('bg', 0.85)
  g.lineWidth = 0.9
  for (const [x, y, r] of [
    [-11, -53, 6],
    [-2, -55, 6.4],
    [8, -53, 6],
    [-7, -61, 5],
    [3, -62, 5.2],
    [12, -59, 4.4],
  ] as const) {
    g.fillStyle = brilhoDoOsso(g, c, x - r, y - r, x + r, y + r)
    g.beginPath()
    g.ellipse(x, y, r, r * 0.84, 0.4, 0, 7)
    g.fill()
    g.stroke()
  }
  for (const i of DEDOS.keys()) dedo(g, c, i, t, fecha)
}

type Osso = { x: number; y: number; vx: number; vy: number; a: number; va: number; bx: number; bateu: number }

function tomba(o: Osso, dt: number): void {
  o.vy += 900 * dt
  o.x += o.vx * dt
  o.y += o.vy * dt
  o.a += o.va * dt
  if (o.y > o.bx && o.vy > 0) {
    o.y = o.bx
    o.vy *= o.bateu > 2 ? 0 : -0.38
    o.va *= o.bateu > 2 ? 0 : -0.6
    o.vx *= 0.6
    o.bateu++
  }
}

/* ---------- OSSOS QUE CAEM ---------- */

function ossos(c: ContextoAmbiente): HTMLCanvasElement[] {
  const femur = tela(150, 60, (g) => {
    g.translate(18, 30)
    g.fillStyle = brilhoDoOsso(g, c, 0, -16, 0, 16)
    g.beginPath()
    g.moveTo(6, -6)
    g.bezierCurveTo(-2, -20, -18, -14, -13, -3)
    g.bezierCurveTo(-21, 6, -8, 19, 4, 8)
    g.bezierCurveTo(30, 3, 82, 3, 104, 8)
    g.bezierCurveTo(112, 20, 130, 14, 124, 1)
    g.bezierCurveTo(132, -11, 114, -20, 106, -8)
    g.bezierCurveTo(82, -5, 34, -5, 6, -6)
    g.fill()
    g.strokeStyle = c.cor('bg', 0.8)
    g.stroke()
  })
  const costela = tela(120, 90, (g) => {
    g.fillStyle = brilhoDoOsso(g, c, 0, 0, 40, 90)
    const pts: Ponto[] = Array.from({ length: 15 }, (_, i) => {
      const a = 2.9 + (i / 14) * 2.7
      return [60 + Math.cos(a) * 48, 66 + Math.sin(a) * 50]
    })
    fita(g, pts, (u) => 5.4 - u * 2.6)
    g.strokeStyle = c.cor('bg', 0.7)
    g.lineWidth = 0.8
    g.stroke()
  })
  const vertebra = tela(70, 70, (g) => {
    g.translate(35, 35)
    g.fillStyle = brilhoDoOsso(g, c, -20, -20, 20, 20)
    g.fill(new Path2D('M-14-8C-8-16 8-16 14-8L30-14 28-4 15 3C14 14 6 16 4 28H-4C-6 16-14 14-15 3L-28-4-30-14Z'))
    g.fillStyle = c.cor('bg', 0.9)
    g.beginPath()
    g.ellipse(0, -2, 5, 4, 0, 0, 7)
    g.fill()
  })
  return [femur, costela, vertebra, femur]
}

/* ---------- A PROCISSAO ---------- */

const MANTO = new Path2D(
  'M-4-150C-20-150-30-136-28-118-40-104-46-70-48-34-50-14-54-4-60 2-44 0-34 4-24 0-12 5 2 1 14 4 24 0 34 3 42 0 36-20 34-60 30-92 28-106 22-114 16-118 18-136 10-150-4-150Z',
)
const CAPUZ = new Path2D('M2-142C12-140 16-130 14-120 12-112 4-110-2-114-8-122-8-138 2-142Z')

export function desperta(c: ContextoAmbiente) {
  const lampejo = luz(c, 'gold2', 1, 64)
  const bruma = nevoa(c, 'blood')
  const po = nevoa(c, 'fg3', 64)
  const pecas = ossos(c)
  const contraLuz = vulto(c, { halo: 'blood', fio: 'gold2', forca: 0.42 })
  const cera = c.cor('fg2', 1)
  const rosto = c.cor('fg3', 1)
  let maos: { x: number; k: number; em: number; f: number; vira: 1 | -1 }[] = []
  let caem: {
    x: number
    y: number
    vx: number
    vy: number
    a: number
    va: number
    k: number
    q: number
    em: number
    bateu: number
    bx: number
  }[] = []

  const estalo = (em: number, vol = 0.1) => ({
    em,
    vol,
    faz: (
      s: { chiado: (i: number, d: number, v: number, f: number, t?: BiquadFilterType, q?: number) => void },
      k: number,
    ) => {
      for (let i = 0; i < 4; i++) s.chiado(i * (0.05 + k * 0.05), 0.03, 0.9 - i * 0.14, 1500 + k * 900, 'bandpass', 7)
    },
  })

  return passagem(
    c,
    {
      dura: 14,
      som: [estalo(0.08), estalo(0.2), estalo(0.36, 0.07), estalo(0.6, 0.07), estalo(0.8)],
      comeca(w) {
        const n = Math.max(4, Math.min(11, Math.round(w / 170)))
        const r = semente(sorte(1, 1e6))
        maos = Array.from({ length: n }, (_, i) => ({
          x: (i + 0.2 + r() * 0.6) / n,
          k: 0.7 + r() * 0.62,
          em: r() * 0.16,
          f: r() * 6,
          vira: r() < 0.5 ? 1 : -1,
        }))
      },
      desenha({ ctx, w, h, t, p }) {
        const base = Math.max(0.6, Math.min(1.12, h / 850))
        ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
        ctx.globalAlpha = ida(p, 0.12, 0.85) * 0.4
        ctx.drawImage(bruma, -w * 0.1, h * 0.72, w * 1.2, h * 0.56)
        ctx.globalCompositeOperation = 'source-over'
        for (const m of maos) {
          const sobe = ida(p, 0.03 + m.em + 0.12, 0.74 + m.em * 0.6, 0.94 + m.em * 0.3) * (p > m.em ? 1 : 0)
          if (sobe <= 0) continue
          const k = base * m.k
          const x = m.x * w
          ctx.save()
          ctx.translate(x + Math.sin(t * 13 + m.f) * (1 - sobe) * 3, h + 170 * k * (1 - sobe) + 6)
          ctx.rotate(Math.sin(t * 0.9 + m.f) * 0.13)
          ctx.scale(k * m.vira, k)
          ctx.globalAlpha = c.claro ? 0.75 : 1
          maoDeOsso(ctx, c, t + m.f, 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.15 + m.f)))
          ctx.restore()
          const s = 120 * k
          ctx.globalAlpha = Math.sin(Math.min(1, sobe) * Math.PI) * 0.5
          ctx.drawImage(po, x - s / 2, h - s * 0.4, s, s * 0.6)
        }
      },
    },
    {
      dura: 40,
      som: [0.1, 0.32, 0.54, 0.76].map((em) => ({
        em,
        vol: 0.07,
        faz: (s) => {
          s.nota(196, 0, 4, 0.5, 'sine')
          s.nota(392, 0, 2.6, 0.2, 'sine')
          s.nota(541, 0, 1.6, 0.1, 'sine')
        },
      })),
      desenha({ ctx, w, h, t, p, lado }) {
        const n = 7
        const k = Math.max(0.62, Math.min(1.1, h / 820))
        const vao = 112 * k
        const y = h * 0.955
        for (let i = n - 1; i >= 0; i--) {
          const x0 = -80 + (w + n * vao + 160) * p - i * vao
          const x = lado > 0 ? x0 : w - x0
          if (x < -120 || x > w + 120) continue
          const passo = t * 2.5 + i * 1.3
          const s = k * (i === 0 ? 1.12 : 0.94 + (i % 2) * 0.07)
          const yy = y - Math.abs(Math.sin(passo)) * 3.4
          const pisca = 0.86 + Math.sin(t * 9 + i * 2) * 0.07 + Math.sin(t * 5.3 + i) * 0.07
          const lx = x + lado * 34 * s
          const ly = yy - 104 * s
          ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
          ctx.globalAlpha = pisca * (c.claro ? 0.2 : 0.5)
          ctx.drawImage(lampejo, lx - 96 * s, ly - 96 * s, 192 * s, 192 * s)
          ctx.globalCompositeOperation = 'source-over'
          contraLuz(
            ctx,
            { x, y: yy, k: s, lado, alfa: 1, halo: i % 2 ? 0 : 130 * s, sobe: 70 * s, gira: Math.sin(passo) * 0.022 },
            () => {
              ctx.fill(MANTO)
              fita(
                ctx,
                [
                  [4, -96],
                  [14, -84],
                  [24, -80],
                  [34, -82],
                ],
                (u) => 9 - u * 5.6,
              )
            },
          )
          ctx.save()
          ctx.translate(x, yy)
          ctx.scale(s * lado, s)
          ctx.rotate(Math.sin(passo) * 0.022 * lado)
          const v = ctx.createLinearGradient(-8, 0, 15, 0)
          v.addColorStop(0, c.cor('bg', 1))
          v.addColorStop(1, rosto)
          ctx.fillStyle = v
          ctx.fill(CAPUZ)
          ctx.fillStyle = c.cor('bg', 1)
          ctx.beginPath()
          ctx.ellipse(8, -130, 2.6, 3.4, 0, 0, 7)
          ctx.ellipse(1.5, -129, 2.2, 3.2, 0, 0, 7)
          ctx.fill()
          ctx.fillRect(4, -118, 8, 1.2)
          ctx.fillStyle = cera
          ctx.fillRect(31, -99, 6, 19)
          ctx.restore()
          ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
          ctx.globalAlpha = pisca
          ctx.drawImage(lampejo, lx - 13 * s, ly - 20 * s, 26 * s, 38 * s)
          ctx.globalCompositeOperation = 'source-over'
        }
      },
    },
    {
      dura: 10,
      som: [0.26, 0.34, 0.42, 0.52, 0.62].map((x) => estalo(x, 0.09)),
      comeca(w, h) {
        caem = Array.from({ length: Math.round(Math.min(46, 14 + w / 60)) }, () => ({
          x: sorte(0, w),
          y: -80,
          vx: sorte(-40, 40),
          vy: sorte(0, 120),
          a: sorte(0, 6),
          va: sorte(-3.6, 3.6),
          k: sorte(0.42, 1.05),
          q: Math.floor(sorte(0, 4)),
          em: sorte(0, 0.5),
          bateu: 0,
          bx: h - sorte(8, 46),
        }))
      },
      desenha({ ctx, w, h, dt, p }) {
        for (const o of caem) {
          if (p < o.em) continue
          tomba(o, dt)
          const img = pecas[o.q] as HTMLCanvasElement
          const some = entre(p, 0.98, 0.8)
          ctx.save()
          ctx.translate(o.x, o.y + (1 - some) * 18)
          ctx.rotate(o.a)
          ctx.globalAlpha = some * (c.claro ? 0.8 : 1)
          ctx.drawImage(img, (-img.width / 2) * o.k, (-img.height / 2) * o.k, img.width * o.k, img.height * o.k)
          ctx.restore()
          if (o.bateu && some < 1) {
            const s = 90 * o.k * (1.4 - some * 0.5)
            ctx.globalAlpha = Math.sin(some * Math.PI) * 0.5
            ctx.drawImage(po, o.x - s / 2, o.y - s * 0.4 - (1 - some) * 30, s, s * 0.7)
          }
        }
        if (w && h) ctx.globalAlpha = 1
      },
    },
  )
}
