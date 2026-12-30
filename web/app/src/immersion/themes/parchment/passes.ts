import { fita, semente, type Ponto } from '@/immersion/kit/figures'
import { luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- O PAPEL AMASSA ---------- */

type Face = { x: number; y: number; dx: number; dy: number; tom: number }

function facetas(r: () => number, n: number, forca: number): Face[] {
  return Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2
    const d = r() ** 0.7 * 1.15
    const g = r() * Math.PI * 2
    return {
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      dx: Math.cos(g) * forca * 1.6,
      dy: Math.sin(g) * forca * 1.6,
      tom: Math.cos(g - 2.35) * forca,
    }
  })
}

function sombraDe(l: readonly Face[], x: number, y: number, vinco: number): number {
  let d1 = 9
  let d2 = 9
  let f = l[0] as Face
  for (const o of l) {
    const d = (o.x - x) ** 2 + (o.y - y) ** 2
    if (d < d1) {
      d2 = d1
      d1 = d
      f = o
    } else if (d < d2) d2 = d
  }
  const borda = Math.sqrt(d2) - Math.sqrt(d1)
  return f.tom + (x - f.x) * f.dx + (y - f.y) * f.dy + Math.max(0, 1 - borda / 0.018) * vinco
}

function amassado(r: () => number): HTMLCanvasElement {
  const L = 300
  const grandes = facetas(r, 17, 0.3)
  const miudas = facetas(r, 70, 0.17)
  return tela(L, L, (g) => {
    const img = g.createImageData(L, L)
    for (let n = 0; n < L * L; n++) {
      const x = ((n % L) / L) * 2 - 1
      const y = (Math.floor(n / L) / L) * 2 - 1
      const raio = Math.hypot(x, y)
      if (raio >= 1) continue
      const torto = Math.sin(x * 9 + y * 5) * 0.016
      const s = sombraDe(grandes, x + torto, y - torto, 0.3) + sombraDe(miudas, x - torto, y + torto, 0.16) - 0.03
      const a = Math.max(-1, Math.min(1, s)) * Math.min(1, (1 - raio) * 1.9)
      const claro = a > 0
      const cor = claro ? [255, 252, 240, Math.min(255, a * 460)] : [84, 60, 30, Math.min(255, -a * 215)]
      img.data.set(cor, n * 4)
    }
    g.putImageData(img, 0, 0)
  })
}

/* ---------- A PENA QUE ESCREVE SOZINHA ---------- */

function arabesco(l: number): Ponto[] {
  const pts: Ponto[] = []
  for (let i = 0; i <= 260; i++) {
    const u = i / 260
    const onda = Math.sin(u * Math.PI) ** 0.7
    const x = u * l + Math.sin(u * Math.PI * 14) * 34 * onda
    const y = -Math.cos(u * Math.PI * 14) * 36 * onda * (0.55 + 0.45 * Math.sin(u * 9)) + Math.sin(u * Math.PI * 2) * 16
    pts.push([x, y])
  }
  return pts
}

function pena(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(300, 300, (g) => {
    g.translate(22, 278)
    g.rotate(-0.86)
    const v = g.createLinearGradient(60, -34, 60, 30)
    v.addColorStop(0, c.cor(c.claro ? 'fg3' : 'fg2', 0.95))
    v.addColorStop(0.5, c.cor(c.claro ? 'fg2' : 'fg3', 0.95))
    v.addColorStop(1, c.cor(c.claro ? 'fg' : 'line2', 0.95))
    g.fillStyle = v
    g.beginPath()
    g.moveTo(74, 0)
    g.bezierCurveTo(110, -34, 214, -46, 330, -10)
    g.bezierCurveTo(250, 32, 142, 34, 96, 16)
    g.bezierCurveTo(88, 12, 80, 6, 74, 0)
    g.fill()
    g.strokeStyle = c.cor(c.claro ? 'bg' : 'bg2', 0.55)
    g.lineWidth = 0.9
    for (let i = 0; i < 26; i++) {
      const x = 88 + i * 8.6
      g.beginPath()
      g.moveTo(x, -i * 0.3)
      g.quadraticCurveTo(x + 12, -14, x + 30, -25 + Math.abs(i - 13) * 0.8)
      g.moveTo(x, -i * 0.3)
      g.quadraticCurveTo(x + 14, 10, x + 26, 18 - Math.abs(i - 10) * 0.7)
      g.stroke()
    }
    g.fillStyle = c.cor('gold', 1)
    fita(
      g,
      [
        [0, 0],
        [40, 1],
        [120, -1],
        [230, -5],
        [322, -10],
      ],
      (u) => (u < 0.06 ? 0.7 : 2.6 * (1 - u * 0.8)),
    )
    g.fillStyle = c.cor(c.claro ? 'fg' : 'bg', 1)
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(18, -2.6)
    g.lineTo(18, 2.6)
    g.fill()
  })
}

/* ---------- O QUE ACONTECE NO PERGAMINHO ---------- */

type Ponto2 = { x: number; y: number; r: number; em: number; gira: number }

export function acontece(c: ContextoAmbiente) {
  const folhas = [31, 57, 88].map((n) => amassado(semente(n * 911)))
  const po = nevoa(c, c.claro ? 'gold' : 'fg3')
  const grao = luz(c, 'gold', 0.4, 24)
  const pluma = pena(c)
  const traco = arabesco(520)
  const tinta = c.cor(c.claro ? 'fg' : 'gold', 1)
  let pontos: Ponto2[] = []
  let sopro: { x: number; y: number; r: number; v: number; f: number }[] = []

  return passagem(
    c,
    {
      dura: 8,
      comeca(w, h) {
        const lado = sorte() < 0.5 ? 0 : 1
        pontos = [0, 1, 2].map((i) => ({
          x: w * (((lado + i) % 2 ? 0.72 : 0.12) + sorte(0, 0.16)),
          y: h * sorte(0.24, 0.8),
          r: Math.max(150, Math.min(330, w * sorte(0.12, 0.19))),
          em: i * 0.16,
          gira: sorte(0, 6),
        }))
      },
      som: [0, 0.16, 0.32].map((em) => ({
        em: em + 0.005,
        vol: 0.08,
        faz: (s, k) => {
          for (let i = 0; i < 5; i++)
            s.chiado(i * 0.05, 0.05 + k * 0.03, 0.5 - i * 0.08, 2600 + k * 1800, 'bandpass', 1.2)
        },
      })),
      desenha({ ctx, p }) {
        for (const [i, o] of pontos.entries()) {
          const u = p - o.em
          if (u <= 0) continue
          const aperta = entre(u, 0, 0.05)
          const solta = entre(u, 0.12, 0.42)
          const marca = entre(u, 0.62, 0.3)
          const face = folhas[i % folhas.length] as HTMLCanvasElement
          const e = o.r * (1.12 - aperta * 0.12 + solta * 0.05)
          ctx.save()
          ctx.translate(o.x, o.y)
          ctx.rotate(o.gira)
          ctx.globalAlpha = aperta * (0.34 * marca + 0.66 * (1 - solta)) * (c.claro ? 1 : 0.3)
          ctx.drawImage(face, -e, -e, e * 2, e * 2)
          ctx.restore()
        }
      },
    },
    {
      dura: 14,
      comeca() {
        sopro = Array.from({ length: 34 }, (_, i) => ({
          x: sorte(-0.13, 0.13),
          y: sorte(-0.09, 0.09),
          r: sorte(0.05, 0.12),
          v: sorte(0.85, 1.15),
          f: i < 14 ? 0 : sorte(1, 6),
        }))
      },
      som: { em: 0.03, vol: 0.07, faz: (s) => s.chiado(0, 2.6, 0.4, 500, 'bandpass', 0.8) },
      desenha({ ctx, w, h, t, p, lado, sorteio }) {
        const f = ida(p, 0.14, 0.72)
        const alto = h * (0.3 + sorteio * 0.42)
        for (const s of sopro) {
          const anda = (p * 1.15 - 0.08) * s.v
          const abre = 1 + p * 1.7
          const x = w * (lado > 0 ? anda : 1 - anda) + s.x * w * abre
          const y = alto + s.y * h * abre + Math.sin(t * 0.8 + s.f * 3) * 14
          if (s.f === 0) {
            const l = s.r * w * abre
            ctx.globalAlpha = f * (c.claro ? 0.13 : 0.08)
            ctx.drawImage(po, x - l, y - l * 0.6, l * 2, l * 1.2)
          } else {
            const l = 3 + s.f
            ctx.globalAlpha = f * (0.4 + 0.4 * Math.sin(t * 3 + s.f * 7))
            ctx.drawImage(grao, x - l / 2, y - l / 2, l, l)
          }
        }
      },
    },
    {
      dura: 15,
      som: [0.06, 0.2, 0.36, 0.5].map((em) => ({
        em,
        vol: 0.05,
        faz: (s, k) => s.chiado(0, 0.7 + k * 0.4, 0.4, 3600, 'highpass'),
      })),
      desenha({ ctx, w, h, t, p, sorteio }) {
        const k = Math.max(0.5, Math.min(1, w / 1500))
        const x0 = w * (sorteio < 0.5 ? 0.06 : 0.6)
        const y0 = h * (0.72 + (sorteio % 0.5) * 0.3)
        const feito = Math.floor(entre(p, 0.05, 0.6) * (traco.length - 1))
        const some = entre(p, 1, 0.78)
        ctx.translate(x0, y0)
        ctx.scale(k, k)
        ctx.strokeStyle = tinta
        ctx.lineCap = 'round'
        for (let i = 1; i <= feito; i++) {
          const a = traco[i - 1] as Ponto
          const b = traco[i] as Ponto
          const desce = Math.max(0, b[1] - a[1])
          ctx.globalAlpha = some * (feito - i < 30 ? 0.85 : 0.6)
          ctx.lineWidth = 1.3 + desce * 0.6
          ctx.beginPath()
          ctx.moveTo(a[0], a[1])
          ctx.lineTo(b[0], b[1])
          ctx.stroke()
        }
        const ponta = traco[feito] as Ponto
        const sai = entre(p, 0.62, 0.72)
        ctx.globalAlpha = ida(p, 0.05, 0.62, 0.74) * 0.95
        ctx.translate(ponta[0] + sai * 60, ponta[1] - sai * 90 - (1 - entre(p, 0, 0.05)) * 50)
        ctx.rotate(Math.sin(t * 5) * 0.03)
        ctx.drawImage(pluma, -22, -278)
      },
    },
  )
}
