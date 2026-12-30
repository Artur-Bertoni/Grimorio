import { semente, type Ponto } from '@/immersion/kit/figures'
import { assenta, duna, presenca } from '@/immersion/kit/ground'
import { luz, tela, type Quadro } from '@/immersion/kit/paint'
import { retrato, type Escultura } from '@/immersion/kit/sculpt'
import type { ContextoAmbiente, TokenCor } from '@/immersion/types'
import { COELHO, OVO } from './sculpture'

/* ---------- OVOS PINTADOS, CADA UM DE UM JEITO ---------- */

const pinta = (...cores: TokenCor[]): Escultura => ({ ...OVO, cores })
export const OVOS: readonly Escultura[] = [
  OVO,
  pinta('ok', 'blood2', 'gold', 'warn', 'blood'),
  pinta('gold', 'warn', 'blood2', 'ok', 'blood'),
  pinta('warn', 'ok', 'gold', 'blood2', 'blood'),
  pinta('blood2', 'ok', 'warn', 'gold', 'blood'),
]
const INTEIRO = 0.116

export const ovo = (c: ContextoAmbiente, i: number, lado: number, t = i * 1.7 + 0.4) =>
  retrato(c, OVOS[i % OVOS.length] ?? OVO, lado, INTEIRO, t)

/* ---------- O CAMPO ---------- */

const CHAO = { base: 64, onda: 17, f: 0.7 }
const alturaDoChao = (h: number) => Math.max(96, Math.min(180, h * 0.18))
export const chaoEm = (x: number, h: number) => h - alturaDoChao(h) + CHAO.base + duna(x, CHAO.f) * CHAO.onda

type Flor = 'margarida' | 'tulipa'

export function flor(
  g: CanvasRenderingContext2D,
  c: ContextoAmbiente,
  tipo: Flor,
  s: number,
  cor: TokenCor,
  dir: number,
): void {
  const clara = c.claro ? 'bg' : 'fg'
  g.strokeStyle = c.cor('ok', 0.95)
  g.lineWidth = Math.max(1, s * 0.1)
  g.beginPath()
  g.moveTo(0, 0)
  g.quadraticCurveTo(dir * s * 0.1, -s * 1.2, dir * s * 0.45, -s * 2.3)
  g.stroke()
  g.fillStyle = c.cor('ok', 0.9)
  g.beginPath()
  g.moveTo(dir * s * 0.04, -s * 0.3)
  g.quadraticCurveTo(-dir * s * 0.75, -s * 0.8, -dir * s * 0.7, -s * 1.7)
  g.quadraticCurveTo(-dir * s * 0.12, -s * 1.1, dir * s * 0.04, -s * 0.3)
  g.fill()
  g.save()
  g.translate(dir * s * 0.45, -s * 2.3)
  g.rotate(dir * 0.2)
  if (tipo === 'tulipa') {
    const v = g.createLinearGradient(-s * 0.5, -s, s * 0.5, 0)
    v.addColorStop(0, c.cor(cor, 0.75))
    v.addColorStop(1, c.cor(cor, 1))
    g.fillStyle = c.cor(cor, 0.7)
    g.beginPath()
    g.moveTo(-s * 0.18, -s * 0.1)
    g.quadraticCurveTo(-s * 0.2, -s * 0.9, 0, -s * 1.16)
    g.quadraticCurveTo(s * 0.2, -s * 0.9, s * 0.18, -s * 0.1)
    g.fill()
    g.fillStyle = v
    for (const l of [-1, 1]) {
      g.beginPath()
      g.moveTo(0, s * 0.12)
      g.bezierCurveTo(l * s * 0.56, s * 0.06, l * s * 0.6, -s * 0.56, l * s * 0.38, -s * 1.06)
      g.bezierCurveTo(l * s * 0.2, -s * 0.72, -l * s * 0.12, -s * 0.5, 0, s * 0.12)
      g.fill()
    }
    g.strokeStyle = c.cor(clara, 0.35)
    g.lineWidth = s * 0.05
    g.beginPath()
    g.moveTo(-s * 0.3, -s * 0.2)
    g.quadraticCurveTo(-s * 0.42, -s * 0.6, -s * 0.34, -s * 0.86)
    g.stroke()
  } else {
    g.scale(1, 0.62)
    for (let i = 0; i < 13; i++) {
      g.save()
      g.rotate((i / 13) * Math.PI * 2)
      const v = g.createLinearGradient(0, 0, s * 0.72, 0)
      v.addColorStop(0, c.cor('fg3', 0.55))
      v.addColorStop(0.4, c.cor(clara, 1))
      v.addColorStop(1, c.cor(clara, 1))
      g.fillStyle = v
      g.beginPath()
      g.ellipse(s * 0.42, 0, s * 0.34, s * 0.12, 0, 0, Math.PI * 2)
      g.fill()
      g.restore()
    }
    const m = g.createRadialGradient(-s * 0.06, -s * 0.08, 0, 0, 0, s * 0.24)
    m.addColorStop(0, c.cor('warn', 0.8))
    m.addColorStop(1, c.cor('warn', 1))
    g.fillStyle = m
    g.beginPath()
    g.arc(0, 0, s * 0.23, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
}

export function capim(
  g: CanvasRenderingContext2D,
  c: ContextoAmbiente,
  r: () => number,
  x: number,
  y: number,
  n: number,
  larg: number,
  l: number,
): void {
  for (let i = 0; i < n; i++) {
    const s = l * (0.45 + r() * 0.65)
    const dx = (r() - 0.5) * larg
    const vira = (r() - 0.5) * s * 0.9 + dx * 0.18
    g.fillStyle = c.cor('ok', 0.35 + r() * 0.6)
    g.beginPath()
    g.moveTo(x + dx - 1.4, y)
    g.quadraticCurveTo(x + dx + vira * 0.15, y - s * 0.6, x + dx + vira, y - s)
    g.quadraticCurveTo(x + dx + vira * 0.35 + 1.4, y - s * 0.5, x + dx + 1.6, y)
    g.fill()
  }
}

function campo(c: ContextoAmbiente, w: number, alto: number): HTMLCanvasElement {
  return tela(w * c.dpr, (alto + 50) * c.dpr, (g) => {
    g.scale(c.dpr, c.dpr)
    g.translate(0, 50)
    const r = semente(404)
    const morro = (base: number, onda: number, f: number, cores: readonly [number, TokenCor, number][]) => {
      const y = (x: number) => base + duna(x, f) * onda
      g.beginPath()
      g.moveTo(-4, alto + 4)
      for (let x = -4; x <= w + 6; x += 6) g.lineTo(x, y(x))
      g.lineTo(w + 6, alto + 4)
      g.closePath()
      g.fillStyle = c.cor(c.claro ? 'bg' : 'bg2', 1)
      g.fill()
      const v = g.createLinearGradient(0, base - onda, 0, alto)
      for (const [u, cor, a] of cores) v.addColorStop(u, c.cor(cor, a))
      g.fillStyle = v
      g.fill()
      return y
    }
    const k = c.claro ? 1 : 0.62
    morro(30, 20, 3.9, [
      [0, 'ok', 0.24 * k],
      [1, 'ok', 0.4 * k],
    ])
    const y = morro(CHAO.base, CHAO.onda, CHAO.f, [
      [0, 'ok', 0.42 * k],
      [0.5, 'ok', 0.62 * k],
      [1, 'ok', 0.8 * k],
    ])
    for (let i = 0; i < w / 5; i++) {
      const x = r() * w
      const u = r()
      const fundo = y(x) + u * u * (alto - CHAO.base)
      capim(g, c, r, x, fundo + 2, 3, 12, 7 + u * 13)
    }
    const cores: TokenCor[] = ['blood2', 'gold', 'warn', 'blood2']
    const flores = Array.from({ length: Math.round(w / 34) }, () => ({ x: r() * w, u: r(), q: r(), d: r() }))
    for (const f of flores.sort((a, b) => a.u - b.u)) {
      g.save()
      g.translate(f.x, y(f.x) + f.u * (alto - CHAO.base) * 0.8 + 6)
      flor(
        g,
        c,
        f.q < 0.56 ? 'margarida' : 'tulipa',
        (5.5 + f.u * 6.5) * (0.85 + f.q * 0.3),
        cores[Math.floor(f.d * 4)] ?? 'gold',
        f.d < 0.5 ? -1 : 1,
      )
      g.restore()
    }
  })
}

function moita(c: ContextoAmbiente, n: number): HTMLCanvasElement {
  return tela(300, 90, (g) => {
    const r = semente(n)
    capim(g, c, r, 150, 88, 46, 250, 52)
    for (const [x, s, tipo, cor] of [
      [52, 13, 'margarida', 'warn'],
      [232, 15, 'tulipa', 'blood2'],
      [262, 11, 'margarida', 'warn'],
    ] as const) {
      g.save()
      g.translate(x, 88)
      flor(g, c, tipo, s, cor, x < 150 ? -1 : 1)
      g.restore()
    }
    capim(g, c, r, 150, 89, 34, 270, 30)
  })
}

/* ---------- A CESTA DE VIME ---------- */

export type Cesta = { atras: HTMLCanvasElement; frente: HTMLCanvasElement }

export function cesta(c: ContextoAmbiente): Cesta {
  const palha = (g: CanvasRenderingContext2D, y0: number, y1: number) => {
    const v = g.createLinearGradient(0, y0, 0, y1)
    v.addColorStop(0, c.cor(c.claro ? 'bg' : 'fg', 0.5))
    v.addColorStop(0.35, c.cor('warn', 0.35))
    v.addColorStop(1, c.cor(c.claro ? 'fg' : 'bg', 0.55))
    return v
  }
  const base = (g: CanvasRenderingContext2D) => {
    g.fillStyle = c.cor('warn', 1)
    g.fill()
    g.fillStyle = c.cor(c.claro ? 'fg' : 'bg', 0.34)
    g.fill()
  }
  const alca = (g: CanvasRenderingContext2D, dy: number) => {
    const pts: Ponto[] = Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI - (i / 24) * Math.PI
      return [120 + Math.cos(a) * 84, 128 - Math.sin(a) * 104 + dy]
    })
    for (const [i, p] of pts.slice(0, -1).entries()) {
      const q = pts[i + 1] as Ponto
      g.save()
      g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
      g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]) + 0.34)
      g.beginPath()
      g.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2)
      base(g)
      g.fillStyle = palha(g, -5, 5)
      g.fill()
      g.restore()
    }
  }
  const borda = (g: CanvasRenderingContext2D, de: number, ate: number) => {
    for (let i = 0; i < 30; i++) {
      const a = de + ((ate - de) * (i + 0.5)) / 30
      g.save()
      g.translate(120 + Math.cos(a) * 92, 130 + Math.sin(a) * 17)
      g.rotate(Math.cos(a) * -0.3 + 0.42)
      g.beginPath()
      g.ellipse(0, 0, 9, 5.4, 0, 0, Math.PI * 2)
      base(g)
      g.fillStyle = palha(g, -5, 5)
      g.fill()
      g.restore()
    }
  }
  const atras = tela(240, 240, (g) => {
    g.beginPath()
    g.ellipse(120, 132, 90, 17, 0, 0, Math.PI * 2)
    base(g)
    g.fillStyle = c.cor(c.claro ? 'fg' : 'bg', 0.5)
    g.fill()
    borda(g, Math.PI, Math.PI * 2)
  })
  const frente = tela(240, 240, (g) => {
    const corpo = new Path2D(
      'M28 132C30 176 40 206 56 218 78 230 162 230 184 218 200 206 210 176 212 132 190 152 50 152 28 132Z',
    )
    g.save()
    g.clip(corpo)
    g.fillStyle = c.cor(c.claro ? 'fg' : 'bg', 1)
    g.globalAlpha = 0.8
    g.fillRect(0, 100, 240, 140)
    g.globalAlpha = 1
    for (let l = 0; l < 10; l++)
      for (let i = -1; i < 14; i++) {
        const u = (i + (l % 2) * 0.5) / 12.5
        const a = Math.PI * (1 - u)
        const larg = 92 - l * l * 0.36
        const x = 120 + Math.cos(a) * larg
        const y = 134 + l * 10.2 + Math.sin(a) * 15
        g.save()
        g.translate(x, y)
        g.rotate(Math.cos(a) * -0.16)
        g.beginPath()
        g.roundRect(-9.6 * Math.max(0.3, Math.sin(a)), -4.9, 19.2 * Math.max(0.3, Math.sin(a)), 9.6, 4.4)
        base(g)
        g.fillStyle = palha(g, -5, 5)
        g.fill()
        g.restore()
      }
    const s = g.createLinearGradient(28, 0, 212, 0)
    s.addColorStop(0, c.cor(c.claro ? 'bg' : 'fg', 0.18))
    s.addColorStop(0.35, c.cor(c.claro ? 'bg' : 'fg', 0.06))
    s.addColorStop(0.62, c.cor(c.claro ? 'fg' : 'bg', 0.05))
    s.addColorStop(1, c.cor(c.claro ? 'fg' : 'bg', 0.5))
    g.fillStyle = s
    g.fillRect(0, 100, 240, 140)
    g.restore()
    borda(g, Math.PI, 0)
    alca(g, 0)
    const laco = (l: number) => {
      const v = g.createLinearGradient(0, -14, l * 34, 14)
      v.addColorStop(0, c.cor('blood', 1))
      v.addColorStop(0.5, c.cor('blood2', 1))
      v.addColorStop(1, c.cor('blood', 1))
      g.fillStyle = v
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(l * 12, -20, l * 36, -20, l * 34, -2)
      g.bezierCurveTo(l * 36, 13, l * 13, 14, 0, 0)
      g.fill()
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(l * 12, 14, l * 13, 34)
      g.lineTo(l * 20, 28)
      g.lineTo(l * 25, 35)
      g.quadraticCurveTo(l * 20, 10, 0, 0)
      g.fill()
    }
    g.translate(120, 26)
    laco(-1)
    laco(1)
    g.fillStyle = c.cor('blood', 1)
    g.beginPath()
    g.ellipse(0, 0, 7, 8, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = c.cor('blood2', 0.9)
    g.beginPath()
    g.ellipse(-1.5, -2, 3.6, 4, 0, 0, Math.PI * 2)
    g.fill()
  })
  return { atras, frente }
}

const NA_CESTA = [
  [70, 150, 74, 2],
  [168, 150, 74, 4],
  [118, 142, 82, 0],
  [94, 158, 68, 3],
  [146, 158, 68, 1],
] as const

export function poeCesta(g: CanvasRenderingContext2D, c: ContextoAmbiente, o: Cesta, larg: number, dpr: number): void {
  const k = larg / 240
  g.drawImage(o.atras, -120 * k, -226 * k, 240 * k, 240 * k)
  for (const [x, y, l, i] of NA_CESTA) {
    const img = ovo(c, i, Math.max(40, l * k * dpr), i * 0.9)
    if (img) g.drawImage(img, (x - 120 - l / 2) * k, (y - 226 - l) * k, l * k, l * k)
  }
  g.drawImage(o.frente, -120 * k, -226 * k, 240 * k, 240 * k)
}

/* ---------- O CAMPO COM OS OVOS ESCONDIDOS ---------- */

type Item = { x: number; pe: number; lado: number; i: number }

export function primavera(c: ContextoAmbiente, meio?: (q: Quadro) => void) {
  const cede = presenca(0.16)
  const pes = assenta(c, {
    sombra: c.claro ? 'fg' : 'bg',
    ar: 'bg4',
    chao: 'ok',
    ceu: c.claro ? 'bg' : 'fg',
    forca: c.claro ? 0.36 : 0.7,
  })
  const vime = cesta(c)
  const moitas = [moita(c, 11), moita(c, 37), moita(c, 71)]
  const quente = luz(c, 'warn', 0.2, 128)
  let medida = ''
  let coelhoPronto = ''
  let solo: HTMLCanvasElement | null = null

  function itens(w: number, h: number): Item[] {
    const largo = w >= 760
    const T = largo ? Math.max(74, Math.min(132, h * 0.145)) : Math.min(76, w * 0.19)
    const l: Item[] = [
      { x: w - T * 2.5, pe: 26, lado: T, i: 1 },
      { x: w - T * 0.44, pe: 44, lado: T * 0.86, i: 3 },
      { x: T * 0.6, pe: 30, lado: T * 1.12, i: 0 },
      { x: T * 1.42, pe: 46, lado: T * 0.84, i: 2 },
    ]
    if (largo) l.push({ x: w * 0.36, pe: 34, lado: T * 0.62, i: 4 }, { x: w * 0.62, pe: 48, lado: T * 0.68, i: 1 })
    return l
  }

  return (q: Quadro): void => {
    const { ctx, w, h, t, dt } = q
    if (w < innerWidth * 0.8 || h < 360) return
    const alto = alturaDoChao(h)
    const m = Math.round(w) + 'x' + Math.round(alto)
    if (m !== medida) {
      medida = m
      solo = campo(c, w, alto)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = c.claro ? 0.9 : 1
    if (solo) ctx.drawImage(solo, 0, h - alto - 50, w, alto + 50)
    ctx.globalAlpha = 1
    const plano = () => {
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w + 12; x += 12) ctx.lineTo(x, chaoEm(x, h) + 1)
      ctx.lineTo(w + 12, h)
      ctx.closePath()
    }
    const tufo = (n: number, x: number, y: number, larg: number, a: number) => {
      const img = moitas[n % 3]
      if (!img) return
      ctx.save()
      ctx.globalAlpha = a
      ctx.translate(x, y)
      ctx.transform(1, 0, Math.sin(t * 0.9 + x) * 0.05, 1, 0, 0)
      ctx.drawImage(img, -larg / 2, -larg * 0.3, larg, larg * 0.3)
      ctx.restore()
    }

    const T = w >= 760 ? Math.max(74, Math.min(132, h * 0.145)) : Math.min(76, w * 0.19)
    const cx = w - T * 1.4
    const cy = chaoEm(cx, h) + 34
    const larg = T * 1.75
    const visto = cede('cesta', { x: cx - larg * 0.45, y: cy - larg, w: larg * 0.9, h: larg * 0.92 }, t, dt)
    ctx.save()
    ctx.globalAlpha = visto * (c.claro ? 0.3 : 0.6)
    ctx.translate(cx + larg * 0.1, cy - larg * 0.03)
    ctx.scale(1, 0.18)
    const s = ctx.createRadialGradient(0, 0, larg * 0.1, 0, 0, larg * 0.62)
    s.addColorStop(0, c.cor(c.claro ? 'fg' : 'bg', 1))
    s.addColorStop(1, c.cor(c.claro ? 'fg' : 'bg', 0))
    ctx.fillStyle = s
    ctx.fillRect(-larg, -larg, larg * 2, larg * 2)
    ctx.restore()
    ctx.save()
    ctx.globalAlpha = visto
    ctx.translate(cx, cy)
    poeCesta(ctx, c, vime, larg, c.dpr)
    ctx.restore()
    tufo(1, cx, cy + 9, larg * 0.92, visto)

    for (const [n, o] of itens(w, h).entries()) {
      const y = chaoEm(o.x, h) + o.pe
      const img = ovo(c, o.i, o.lado * c.dpr)
      if (!img) continue
      const some = cede(
        'o' + n,
        { x: o.x - o.lado * 0.32, y: y - o.lado * 0.9, w: o.lado * 0.64, h: o.lado * 0.8 },
        t,
        dt,
      )
      const no = { x: o.x, y, lado: o.lado, alfa: some, vao: 0.04 }
      pes.sombra(ctx, img, no, plano)
      pes.figura(ctx, img, no)
      if (!c.claro) {
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = some * 0.16
        ctx.drawImage(quente, o.x - o.lado, y - o.lado * 1.4, o.lado * 2, o.lado * 2)
        ctx.globalCompositeOperation = 'source-over'
      }
      tufo(n, o.x, y + 7, o.lado * 1.25, some)
    }
    ctx.globalAlpha = 1
    if (t > 2 && coelhoPronto !== m && preparaCoelho(c, ladoDoCoelho(h) * c.dpr)) coelhoPronto = m
    meio?.(q)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
  }
}

/* ---------- O COELHO ---------- */

const POSES = 12
export const poseDoCoelho = (c: ContextoAmbiente, f: number, lado: number): HTMLCanvasElement | null =>
  retrato(c, COELHO, lado, 0.1 + (Math.round(f * POSES) / POSES) * 0.9)

export const ladoDoCoelho = (h: number): number => 236 * Math.max(0.72, Math.min(1.35, h / 760))

function preparaCoelho(c: ContextoAmbiente, lado: number): boolean {
  for (let i = 0; i <= POSES; i++) if (!poseDoCoelho(c, i / POSES, lado)) return false
  return true
}
