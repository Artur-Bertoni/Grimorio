type Traco = (g: CanvasRenderingContext2D, r: number) => void

const TAU = Math.PI * 2

function circulo(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.moveTo(x + r, y)
  g.arc(x, y, r, 0, TAU)
}

function ponto(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.fill()
}

function estrela(g: CanvasRenderingContext2D, n: number, salto: number, r: number, giro = -Math.PI / 2): void {
  for (let i = 0; i <= n; i++) {
    const a = giro + ((i * salto) % n) * (TAU / n)
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) g.moveTo(x, y)
    else g.lineTo(x, y)
  }
}

/* ---------- OS SIGILOS ---------- */

export const SIGILOS: Traco[] = [
  (g, r) => {
    g.beginPath()
    circulo(g, 0, 0, r)
    g.moveTo(-r * 0.7, 0)
    g.quadraticCurveTo(0, -r * 0.62, r * 0.7, 0)
    g.quadraticCurveTo(0, r * 0.62, -r * 0.7, 0)
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4
      g.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      g.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18)
    }
    g.stroke()
    ponto(g, 0, 0, r * 0.1)
  },
  (g, r) => {
    g.beginPath()
    circulo(g, 0, 0, r)
    estrela(g, 7, 3, r * 0.92)
    circulo(g, 0, 0, r * 0.22)
    g.stroke()
  },
  (g, r) => {
    g.beginPath()
    g.arc(0, 0, r * 0.75, Math.PI * 0.25, Math.PI * 1.75)
    g.arc(r * 0.32, 0, r * 0.55, Math.PI * 1.62, Math.PI * 0.38, true)
    g.moveTo(-r, r * 0.95)
    g.lineTo(r, r * 0.95)
    g.stroke()
    for (let i = 0; i < 3; i++) ponto(g, -r * 0.5 + i * r * 0.5, -r * 1.02 + (i === 1 ? -r * 0.12 : 0), r * 0.07)
  },
  (g, r) => {
    g.beginPath()
    circulo(g, 0, 0, r)
    estrela(g, 3, 1, r * 0.8, Math.PI / 2)
    g.moveTo(-r, -r * 0.1)
    g.lineTo(r, -r * 0.1)
    g.stroke()
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * TAU) / 3
      g.beginPath()
      circulo(g, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, r * 0.09)
      g.stroke()
    }
  },
  (g, r) => {
    g.beginPath()
    for (let i = 0; i <= 60; i++) {
      const a = i * 0.21
      const q = r * 0.06 + (r * 0.7 * i) / 60
      if (i === 0) g.moveTo(Math.cos(a) * q, Math.sin(a) * q)
      else g.lineTo(Math.cos(a) * q, Math.sin(a) * q)
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      g.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86)
      g.lineTo(Math.cos(a) * r * (i % 2 ? 1 : 1.12), Math.sin(a) * r * (i % 2 ? 1 : 1.12))
    }
    g.stroke()
  },
  (g, r) => {
    g.beginPath()
    circulo(g, 0, 0, r)
    estrela(g, 4, 1, r, 0)
    g.moveTo(0, -r)
    g.lineTo(0, r)
    g.moveTo(-r * 0.55, 0)
    g.quadraticCurveTo(0, -r * 0.4, r * 0.55, 0)
    g.quadraticCurveTo(0, r * 0.4, -r * 0.55, 0)
    g.stroke()
    ponto(g, 0, 0, r * 0.12)
  },
]

export function desenhaSigilo(g: CanvasRenderingContext2D, i: number, x: number, y: number, r: number): void {
  const t = SIGILOS[i % SIGILOS.length]
  if (!t) return
  g.save()
  g.translate(x, y)
  t(g, r * 0.84)
  g.restore()
}
