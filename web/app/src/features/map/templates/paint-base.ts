import { type Area, type Casa, hash, TINTA, U } from './plan'

/* ---------- PINTURA ---------- */

type Cor = (hex: string, k?: number) => string
export type Pincel = { ctx: CanvasRenderingContext2D; cor: Cor }
type Rgb = [number, number, number]

function hexRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function corTema(nome: string, padrao: string): Rgb {
  const cv = document.createElement('canvas')
  cv.width = 1
  cv.height = 1
  const c = cv.getContext('2d', { willReadFrequently: true })
  if (!c) return hexRgb(padrao)
  const v = getComputedStyle(document.documentElement).getPropertyValue(nome).trim()
  c.fillStyle = padrao
  if (v) c.fillStyle = v
  c.fillRect(0, 0, 1, 1)
  const d = c.getImageData(0, 0, 1, 1).data
  return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0]
}

export function rgb(c: Rgb): string {
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'
}

export function paleta(): Cor {
  const fundo = corTema('--bg', '#1a1712')
  const cache = new Map<string, string>()
  return (hex, k = 0) => {
    const ch = hex + k
    const ja = cache.get(ch)
    if (ja) return ja
    const c = hexRgb(hex).map((v, i) => {
      const t = k > 0 ? v + (255 - v) * k : v * (1 + k)
      return Math.round(t * (1 - TINTA) + (fundo[i] ?? 0) * TINTA)
    }) as Rgb
    const s = rgb(c)
    cache.set(ch, s)
    return s
  }
}

export type Acaso = (n: number) => number
type CasaPintada = { g: Pincel; X: number; Y: number; T: number; h: Acaso; cx: number; cy: number }

function base(g: Pincel, X: number, Y: number, T: number, cor: string): void {
  g.ctx.fillStyle = cor
  g.ctx.fillRect(X - 0.5, Y - 0.5, T + 1, T + 1)
}

function salpica({ g, X, Y, T, h }: CasaPintada, cor: string, n: number, tam: number, vari: number): void {
  const c = g.ctx
  base(g, X, Y, T, g.cor(cor, (h(0) - 0.5) * 0.05))
  for (let i = 0; i < n; i++) {
    c.fillStyle = g.cor(cor, (h(i * 5 + 1) - 0.5) * vari)
    const s = T * tam * (0.5 + h(i * 5 + 2))
    c.fillRect(X + h(i * 5 + 3) * (T - s), Y + h(i * 5 + 4) * (T - s), s, s)
  }
}

function lajes({ g, X, Y, T, h }: CasaPintada, cor: string, n: number): void {
  const c = g.ctx
  const s = T / n
  base(g, X, Y, T, g.cor(cor, -0.4))
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      c.fillStyle = g.cor(cor, (h(i * n + j + 1) - 0.5) * 0.2)
      c.fillRect(X + i * s + T * 0.015, Y + j * s + T * 0.015, s - T * 0.03, s - T * 0.03)
    }
  }
  if (h(30) < 0.15) {
    c.strokeStyle = g.cor(cor, -0.35)
    c.lineWidth = T * 0.015
    c.beginPath()
    const x0 = X + h(31) * T
    const y0 = Y + h(32) * T
    c.moveTo(x0, y0)
    c.lineTo(x0 + (h(33) - 0.5) * T * 0.5, y0 + (h(34) - 0.5) * T * 0.5)
    c.lineTo(x0 + (h(35) - 0.5) * T * 0.8, y0 + (h(36) - 0.5) * T * 0.8)
    c.stroke()
  }
}

function tabuas({ g, X, Y, T, cx, cy }: CasaPintada, cor: string): void {
  const c = g.ctx
  const n = 4
  const semente = 11
  const s = T / n
  const L = 3
  for (let i = 0; i < n; i++) {
    const row = cy * n + i
    const off = hash(row, 7, semente) * L
    const seg = Math.floor((cx + off) / L)
    c.fillStyle = g.cor(cor, (hash(row, seg, semente + 1) - 0.5) * 0.22)
    c.fillRect(X - 0.5, Y + i * s - 0.5, T + 1, s + 1)
    const b = Math.ceil((cx + off) / L) * L - off
    if (b > cx && b < cx + 1) {
      const jx = X + (b - cx) * T
      c.fillStyle = g.cor(cor, (hash(row, seg + 1, semente + 1) - 0.5) * 0.22)
      c.fillRect(jx, Y + i * s - 0.5, X + T - jx + 0.5, s + 1)
      c.fillStyle = g.cor(cor, -0.45)
      c.fillRect(jx - T * 0.008, Y + i * s, T * 0.016, s)
    }
    c.fillStyle = g.cor(cor, -0.4)
    c.fillRect(X - 0.5, Y + i * s + s - T * 0.012, T + 1, T * 0.024)
    c.fillStyle = g.cor(cor, -0.12)
    c.fillRect(X, Y + i * s + s * 0.4, T, T * 0.008)
  }
}

const QUINAS: readonly Casa[] = [
  [0.1, 0.1],
  [0.9, 0.1],
  [0.1, 0.9],
  [0.9, 0.9],
]

const CHAO = {
  pedra: (q: CasaPintada) => lajes(q, '#7a756c', 2),
  laje: (q: CasaPintada) => lajes(q, '#615b53', 2),
  madeira: (q: CasaPintada) => tabuas(q, '#8a5c35'),
  palha: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#a88d52', 6, 0.08, 0.2)
    c.lineWidth = T * 0.015
    for (let i = 0; i < 14; i++) {
      const x = X + h(50 + i) * T
      const y = Y + h(70 + i) * T
      const a = h(90 + i) * Math.PI
      c.strokeStyle = g.cor('#c9ab62', (h(110 + i) - 0.5) * 0.4)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * T * 0.18, y + Math.sin(a) * T * 0.18)
      c.stroke()
    }
  },
  grama: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#557c3b', 14, 0.06, 0.28)
    c.lineWidth = T * 0.018
    for (let i = 0; i < 9; i++) {
      const x = X + h(100 + i) * T
      const y = Y + h(120 + i) * T
      c.strokeStyle = g.cor('#557c3b', h(140 + i) > 0.5 ? 0.25 : -0.28)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (h(160 + i) - 0.5) * T * 0.1, y - T * 0.09)
      c.stroke()
    }
  },
  terra: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#7f6243', 12, 0.05, 0.3)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = g.cor('#8d8378', (h(60 + i) - 0.5) * 0.3)
      c.beginPath()
      c.arc(X + h(70 + i) * T, Y + h(80 + i) * T, T * 0.03, 0, Math.PI * 2)
      c.fill()
    }
  },
  areia: (q: CasaPintada) => salpica(q, '#c2a774', 18, 0.03, 0.2),
  marte: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#8c5a40', 14, 0.05, 0.3)
    if (h(40) < 0.12) {
      c.strokeStyle = g.cor('#8c5a40', -0.3)
      c.lineWidth = T * 0.02
      c.beginPath()
      c.arc(X + h(41) * T, Y + h(42) * T, T * 0.15, 0, Math.PI * 2)
      c.stroke()
    }
  },
  rocha: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#3a3530', 10, 0.12, 0.35)
    if (h(40) < 0.3) {
      c.strokeStyle = g.cor('#3a3530', -0.4)
      c.lineWidth = T * 0.02
      c.beginPath()
      c.moveTo(X + h(41) * T, Y + h(42) * T)
      c.lineTo(X + h(43) * T, Y + h(44) * T)
      c.stroke()
    }
  },
  agua: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    base(g, X, Y, T, g.cor('#2d5b76', (h(0) - 0.5) * 0.06))
    c.strokeStyle = g.cor('#2d5b76', 0.22)
    c.lineWidth = T * 0.02
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.arc(
        X + T * 0.1 + h(i + 1) * T * 0.8,
        Y + T * 0.15 + h(i + 5) * T * 0.8,
        T * 0.1,
        Math.PI * 1.15,
        Math.PI * 1.85,
      )
      c.stroke()
    }
  },
  calcada: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    const n = 3
    const s = T / n
    base(g, X, Y, T, g.cor('#5e5850', -0.1))
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        c.fillStyle = g.cor('#8d867b', (h(i * n + j + 1) - 0.5) * 0.25)
        const d = T * 0.02 + h(i * n + j + 20) * T * 0.02
        c.beginPath()
        c.roundRect(X + i * s + d, Y + j * s + d, s - 2 * d, s - 2 * d, s * 0.3)
        c.fill()
      }
    }
  },
  piso: ({ g, X, Y, T, h, cx, cy }: CasaPintada) => {
    const c = g.ctx
    const s = T / 2
    base(g, X, Y, T, g.cor('#a9a397', -0.15))
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        c.fillStyle = g.cor((i + j + cx + cy) % 2 ? '#c9c3b6' : '#b3ad9f', (h(i * 2 + j + 1) - 0.5) * 0.05)
        c.fillRect(X + i * s + T * 0.01, Y + j * s + T * 0.01, s - T * 0.02, s - T * 0.02)
      }
    }
  },
  azulejo: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    const n = 3
    const s = T / n
    base(g, X, Y, T, g.cor('#9fb0b4'))
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        c.fillStyle = g.cor('#d3dcde', (h(i * n + j + 1) - 0.5) * 0.05)
        c.fillRect(X + i * s + T * 0.01, Y + j * s + T * 0.01, s - T * 0.02, s - T * 0.02)
      }
    }
  },
  carpete: (q: CasaPintada) => salpica(q, '#5e2a2a', 10, 0.04, 0.15),
  metal: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    const s = T / 2
    base(g, X, Y, T, g.cor('#3d444c'))
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        c.fillStyle = g.cor('#5b636c', (h(i * 2 + j + 1) - 0.5) * 0.12)
        c.fillRect(X + i * s + T * 0.012, Y + j * s + T * 0.012, s - T * 0.024, s - T * 0.024)
        c.fillStyle = g.cor('#8a949e')
        for (const [qx, qy] of QUINAS)
          c.fillRect(X + i * s + qx * s - T * 0.01, Y + j * s + qy * s - T * 0.01, T * 0.02, T * 0.02)
      }
    }
  },
  grade: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    base(g, X, Y, T, g.cor('#262b31'))
    c.strokeStyle = g.cor('#4f5861', (h(1) - 0.5) * 0.1)
    c.lineWidth = T * 0.03
    c.beginPath()
    for (let i = 1; i < 8; i++) {
      c.moveTo(X + (i * T) / 8, Y)
      c.lineTo(X + (i * T) / 8, Y + T)
      c.moveTo(X, Y + (i * T) / 8)
      c.lineTo(X + T, Y + (i * T) / 8)
    }
    c.stroke()
  },
  asfalto: (q: CasaPintada) => salpica(q, '#3a3c3f', 16, 0.04, 0.25),
  concreto: (q: CasaPintada) => {
    const { g, X, Y, T, cx, cy } = q
    const c = g.ctx
    salpica(q, '#8f8d88', 8, 0.04, 0.12)
    c.fillStyle = g.cor('#8f8d88', -0.25)
    if (cx % 2 === 0) c.fillRect(X, Y, T * 0.02, T)
    if (cy % 2 === 0) c.fillRect(X, Y, T, T * 0.02)
  },
  espaco: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    base(g, X, Y, T, g.cor('#07080d'))
    for (let i = 0; i < 4; i++) {
      if (h(i + 1) < 0.5) {
        c.fillStyle = g.cor('#e8ecf5', -h(i + 10) * 0.5)
        const s = T * (h(i + 20) < 0.85 ? 0.015 : 0.035)
        c.fillRect(X + h(i + 30) * T, Y + h(i + 40) * T, s, s)
      }
    }
  },
  plantacao: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#6d5233', 8, 0.05, 0.25)
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = g.cor('#5f8f3a', (h(r * 4 + i + 50) - 0.5) * 0.3)
        c.beginPath()
        c.arc(X + ((i + 0.5) * T) / 4, Y + ((r + 0.5) * T) / 2, T * 0.07, 0, Math.PI * 2)
        c.fill()
      }
    }
  },
  degraus: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    base(g, X, Y, T, g.cor('#6e695f', (h(0) - 0.5) * 0.05))
    for (let i = 0; i < 3; i++) {
      c.fillStyle = g.cor('#6e695f', -0.35)
      c.fillRect(X - 0.5, Y + ((i + 1) * T) / 3 - T * 0.03, T + 1, T * 0.03)
      c.fillStyle = g.cor('#6e695f', 0.12)
      c.fillRect(X - 0.5, Y + (i * T) / 3, T + 1, T * 0.02)
    }
  },
}

export function pintorDoChao(k: string): (q: CasaPintada) => void {
  return Object.hasOwn(CHAO, k) ? CHAO[k as keyof typeof CHAO] : CHAO.terra
}

export function rr(
  c: CanvasRenderingContext2D,
  ret: Area,
  r: number,
  f?: string | null,
  s?: string | null,
  lw = 2,
): void {
  const [x, y, w, h] = ret
  c.beginPath()
  c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
  if (f) {
    c.fillStyle = f
    c.fill()
  }
  if (s) {
    c.strokeStyle = s
    c.lineWidth = lw
    c.stroke()
  }
}

export function bola(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  f?: string | null,
  s?: string | null,
  lw = 2,
): void {
  c.beginPath()
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2)
  if (f) {
    c.fillStyle = f
    c.fill()
  }
  if (s) {
    c.strokeStyle = s
    c.lineWidth = lw
    c.stroke()
  }
}

export function sombra(g: Pincel, f: () => void): void {
  const c = g.ctx
  c.save()
  c.globalAlpha = 0.28
  c.fillStyle = '#000'
  c.translate(U * 0.06, U * 0.08)
  f()
  c.restore()
}

export function fogo(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const gr = c.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, '#fff2b0')
  gr.addColorStop(0.35, '#f5a524')
  gr.addColorStop(0.75, '#c2410c')
  gr.addColorStop(1, 'transparent')
  c.fillStyle = gr
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

export function caixa(g: Pincel, X: number, Y: number, W: number, H: number, d: number): Area {
  const a: Area = [X + d, Y + d, W - 2 * d, H - 2 * d]
  sombra(g, () => g.ctx.fillRect(...a))
  return a
}
