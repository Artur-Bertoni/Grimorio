import { semente, type Ponto } from '@/immersion/kit/figures'
import { nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { SIGILOS } from './sigils'

const TAU = Math.PI * 2

/* ---------- O CEU DO OUTRO LADO ---------- */

function outroCeu(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(420, 720, (g) => {
    const r = semente(4021)
    g.fillStyle = c.cor('bg', 1)
    g.fillRect(0, 0, 420, 720)
    g.globalCompositeOperation = 'lighter'
    for (const [cor, n, a] of [
      ['blood', 11, 0.42],
      ['blood2', 7, 0.3],
      ['gold', 5, 0.2],
    ] as const) {
      const img = nevoa(c, cor)
      for (let i = 0; i < n; i++) {
        const y = r() * 720
        const x = 210 + Math.sin(y * 0.009 + 1) * 90 + (r() - 0.5) * 190
        const s = 120 + r() * 240
        g.globalAlpha = a * (0.5 + r() * 0.6)
        g.drawImage(img, x - s / 2, y - s / 2, s, s)
      }
    }
    g.fillStyle = c.cor(c.claro ? 'bg' : 'fg', 1)
    for (let i = 0; i < 420; i++) {
      const s = r() ** 5 * 1.7 + 0.3
      g.globalAlpha = 0.25 + r() * 0.75
      g.beginPath()
      g.arc(r() * 420, r() * 720, s, 0, TAU)
      g.fill()
    }
    const brilho = nevoa(c, 'fg', 32)
    for (let i = 0; i < 14; i++) {
      const s = 8 + r() * 16
      g.globalAlpha = 0.7
      g.drawImage(brilho, r() * 420 - s / 2, r() * 720 - s / 2, s, s)
    }
  })
}

/* ---------- O CIRCULO DE SIGILOS ---------- */

function aneis(c: ContextoAmbiente): HTMLCanvasElement[] {
  const L = 900
  const pinta = (faz: (g: CanvasRenderingContext2D) => void) =>
    tela(L, L, (g) => {
      g.translate(L / 2, L / 2)
      g.strokeStyle = c.cor('gold2', 1)
      g.fillStyle = c.cor('gold2', 1)
      g.lineCap = 'round'
      g.lineWidth = 2.4
      faz(g)
    })
  const anel = (g: CanvasRenderingContext2D, ...raios: number[]) => {
    for (const r of raios) {
      g.beginPath()
      g.arc(0, 0, r, 0, TAU)
      g.stroke()
    }
  }
  const roda = (g: CanvasRenderingContext2D, n: number, r: number, k: number, de: number) => {
    for (let i = 0; i < n; i++) {
      g.save()
      g.rotate((i * TAU) / n)
      g.translate(0, -r)
      SIGILOS[(de + i) % SIGILOS.length]?.(g, k)
      g.restore()
    }
  }
  return [
    pinta((g) => {
      anel(g, 436, 428, 352)
      for (let i = 0; i < 120; i++) {
        g.beginPath()
        g.rotate(TAU / 120)
        g.moveTo(0, -428)
        g.lineTo(0, i % 5 ? -421 : -412)
        g.stroke()
      }
      roda(g, 12, 386, 21, 0)
    }),
    pinta((g) => {
      anel(g, 336, 330, 226)
      for (let i = 0; i < 2; i++) {
        g.beginPath()
        for (let k = 0; k <= 4; k++) {
          const a = (k * TAU) / 4 + (i * TAU) / 8
          g.lineTo(Math.cos(a) * 330, Math.sin(a) * 330)
        }
        g.stroke()
      }
      roda(g, 8, 272, 15, 3)
    }),
    pinta((g) => {
      anel(g, 212, 206, 92)
      g.beginPath()
      for (let k = 0; k <= 7; k++) {
        const a = (k * 3 * TAU) / 7 - Math.PI / 2
        g.lineTo(Math.cos(a) * 206, Math.sin(a) * 206)
      }
      g.stroke()
      g.lineWidth = 3
      SIGILOS[0]?.(g, 62)
    }),
  ]
}

/* ---------- VULTO ATRAS DO TECIDO ---------- */

function vultoAlto(g: CanvasRenderingContext2D, inclina: number, mao: number): void {
  g.save()
  g.beginPath()
  g.moveTo(2, -246)
  g.bezierCurveTo(-14, -246 + inclina, -20, -226, -20, -206)
  g.bezierCurveTo(-21, -192, -30, -186, -36, -172)
  g.bezierCurveTo(-46, -146, -40, -96, -52, 0)
  g.lineTo(54, 0)
  g.bezierCurveTo(42, -90, 48, -146, 37, -172)
  g.bezierCurveTo(31, -186, 23, -192, 22, -206)
  g.bezierCurveTo(22, -226, 16, -243 + inclina, 2, -246)
  g.fill()
  if (mao > 0) {
    const x = 50
    const y = -150 - mao * 46
    g.beginPath()
    g.moveTo(28, -176)
    g.bezierCurveTo(36, -178, x - 6, y + 34, x - 4, y + 16)
    g.lineTo(x + 7, y + 14)
    g.bezierCurveTo(x + 16, y + 50, x + 22, -104, 40, -86)
    g.closePath()
    g.fill()
    g.lineCap = 'round'
    g.strokeStyle = g.fillStyle
    for (const [i, a] of [-2.25, -1.82, -1.52, -1.24, -0.62].entries()) {
      const l = [21, 27, 29, 26, 17][i] as number
      g.lineWidth = i === 4 ? 3 : 2.5
      g.beginPath()
      g.moveTo(x + 1.5, y + 10)
      g.quadraticCurveTo(
        x + 1.5 + Math.cos(a) * l * 0.55,
        y + 8 + Math.sin(a) * l * 0.5,
        x + 1.5 + Math.cos(a) * l,
        y + 8 + Math.sin(a) * l,
      )
      g.stroke()
    }
    g.beginPath()
    g.ellipse(x + 1.5, y + 8, 7, 8, 0, 0, TAU)
    g.fill()
  }
  g.restore()
}

export function atravessam(c: ContextoAmbiente) {
  const ceu = outroCeu(c)
  const rodas = aneis(c)
  const brilho = nevoa(c, 'blood2')
  const ouro = nevoa(c, 'gold2')
  const junto = c.claro ? 'source-over' : 'lighter'
  const denso = c.claro ? 0.55 : 1
  let borda: { y: number; e: number; d: number }[] = []
  let fiapos: { u: number; s: number; l: number; f: number }[] = []
  let faiscas: { a: number; r: number; v: number; f: number }[] = []
  const pano = tela(200, 113, () => {})
  const pg = pano.getContext('2d')

  const caminho = (g: CanvasRenderingContext2D, abre: number, H: number, larg: number, t: number): void => {
    const ponto = (b: { y: number; e: number; d: number }, s: -1 | 1): Ponto => {
      const perfil = Math.sin(Math.PI * b.y) ** 1.25
      const n = s < 0 ? b.e : b.d
      return [
        s * abre * larg * perfil * (0.72 + n * 0.5) + Math.sin(b.y * 5 + 0.6) * 20 + Math.sin(t * 1.3 + b.y * 9) * 2.4,
        (b.y - 0.5) * H,
      ]
    }
    g.beginPath()
    for (const b of borda) g.lineTo(...ponto(b, 1))
    for (let i = borda.length - 1; i >= 0; i--) g.lineTo(...ponto(borda[i] as { y: number; e: number; d: number }, -1))
    g.closePath()
  }

  return passagem(
    c,
    {
      dura: 15,
      som: [
        { em: 0.02, vol: 0.12, faz: (s) => s.chiado(0, 0.9, 0.8, 1500, 'bandpass', 1.4) },
        {
          em: 0.12,
          vol: 0.08,
          faz: (s, k) => [523, 659, 784].forEach((f, i) => s.nota(f * (1 + k * 0.02), i * 0.24, 2.8, 0.4, 'sine')),
        },
      ],
      comeca() {
        const [a, b, d] = [sorte(0, 6), sorte(0, 6), sorte(0, 6)]
        const dobra = (u: number, k: number) =>
          Math.sin(u * 7 + a * k) * 0.42 +
          Math.sin(u * 19 + b * k) * 0.2 +
          Math.sin(u * 47 + d * k) * 0.09 +
          sorte(-0.05, 0.05)
        borda = Array.from({ length: 90 }, (_, i) => ({ y: i / 89, e: dobra(i / 89, 1), d: dobra(i / 89, 2.3) }))
        fiapos = Array.from({ length: 26 }, () => ({
          u: sorte(0.12, 0.88),
          s: sorte() < 0.5 ? -1 : 1,
          l: sorte(14, 44),
          f: sorte(0, 6),
        }))
      },
      desenha({ ctx, w, h, t, p, sorteio, lado }) {
        const abre = ida(p, 0.2, 0.82) * (1 + Math.sin(t * 1.7) * 0.04)
        if (abre <= 0.002) return
        const H = h * 0.86 * (0.35 + 0.65 * entre(p, 0, 0.14))
        const larg = Math.max(62, Math.min(150, w * 0.085))
        const x = w * (sorteio < 0.5 ? 0.12 + sorteio * 0.26 : 0.75 + (sorteio - 0.5) * 0.26)
        ctx.translate(x, h * 0.5)
        ctx.rotate(lado * 0.13)
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = abre * 0.62 * denso
        ctx.drawImage(brilho, -larg * 3.6, -H * 0.62, larg * 7.2, H * 1.24)
        ctx.globalCompositeOperation = 'source-over'
        ctx.save()
        caminho(ctx, abre, H, larg, t)
        ctx.clip()
        ctx.globalAlpha = 1
        const cw = larg * 3.4
        const anda = Math.sin(t * 0.12) * larg * 0.3
        ctx.drawImage(ceu, -cw / 2 + anda, -H / 2 - 20 - p * 40, cw, H + 80)
        ctx.restore()
        ctx.lineJoin = 'round'
        for (const [cor, l, a] of [
          ['bg', 7, 0.5],
          ['blood2', 3.4, 0.55],
          ['gold2', 1.2, 0.95],
        ] as const) {
          ctx.globalAlpha = Math.min(1, abre * 1.6) * a
          ctx.strokeStyle = c.cor(cor, 1)
          ctx.lineWidth = l
          caminho(ctx, abre, H, larg, t)
          ctx.stroke()
        }
        ctx.strokeStyle = c.cor('fg3', 1)
        ctx.lineWidth = 0.9
        for (const f of fiapos) {
          const px = f.s * abre * larg * Math.sin(Math.PI * f.u) ** 1.25 * 0.9 + Math.sin(f.u * 5 + 0.6) * 20
          const py = (f.u - 0.5) * H
          ctx.globalAlpha = abre * 0.6
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.quadraticCurveTo(
            px - f.s * f.l * 0.6,
            py + f.l * 0.25,
            px - f.s * f.l * 0.75 + Math.sin(t * 1.6 + f.f) * 5,
            py + f.l,
          )
          ctx.stroke()
        }
      },
    },
    {
      dura: 16,
      som: [
        { em: 0.02, vol: 0.09, faz: (s) => s.nota(131, 0, 4.5, 0.6, 'sine', 196) },
        { em: 0.3, vol: 0.08, faz: (s, k) => s.nota(784 + k * 60, 0, 2.4, 0.4, 'sine') },
        { em: 0.5, vol: 0.07, faz: (s, k) => s.nota(988 + k * 60, 0, 2.4, 0.4, 'sine') },
      ],
      comeca() {
        faiscas = Array.from({ length: 54 }, () => ({
          a: sorte(0, TAU),
          r: sorte(0.2, 1),
          v: sorte(0.06, 0.2),
          f: sorte(0, 1),
        }))
      },
      desenha({ ctx, w, h, t, p, sorteio }) {
        const f = ida(p, 0.12, 0.8)
        const R = Math.min(w * 0.3, h * 0.62)
        const x = w * (0.34 + sorteio * 0.32)
        const y = h * 0.83
        ctx.globalCompositeOperation = junto
        const col = ctx.createLinearGradient(0, y, 0, y - h * 0.72)
        col.addColorStop(0, c.cor('blood2', 0.3 * denso))
        col.addColorStop(1, c.cor('blood2', 0))
        ctx.globalAlpha = f * (0.8 + Math.sin(t * 1.9) * 0.2)
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.moveTo(x - R * 0.96, y)
        ctx.lineTo(x - R * 1.14, y - h * 0.72)
        ctx.lineTo(x + R * 1.14, y - h * 0.72)
        ctx.lineTo(x + R * 0.96, y)
        ctx.ellipse(x, y, R * 0.96, R * 0.28, 0, 0, Math.PI)
        ctx.fill()
        for (const [i, img] of rodas.entries()) {
          const nasce = entre(p, 0.02 + i * 0.09, 0.2 + i * 0.09)
          ctx.save()
          ctx.translate(x, y)
          ctx.scale(1, 0.29)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.arc(0, 0, R * 1.1, -1.4 + i * 2, -1.4 + i * 2 + TAU * nasce)
          ctx.closePath()
          ctx.clip()
          ctx.rotate(t * [0.09, -0.15, 0.24][i]!)
          const r = R * (0.86 + 0.14 * nasce)
          ctx.globalAlpha = f * nasce * 0.32
          ctx.drawImage(img, -r - 3, -r - 3, r * 2 + 6, r * 2 + 6)
          ctx.globalAlpha = f * nasce * 0.85
          ctx.drawImage(img, -r, -r, r * 2, r * 2)
          ctx.restore()
        }
        ctx.globalAlpha = f * 0.42 * denso
        ctx.drawImage(ouro, x - R, y - R * 0.34, R * 2, R * 0.68)
        for (const s of faiscas) {
          const u = (s.f + p * s.v * 26) % 1
          ctx.globalAlpha = f * Math.sin(u * Math.PI) * 0.85
          const q = 3 + s.r * 5
          ctx.drawImage(
            ouro,
            x + Math.cos(s.a + u) * R * 0.92 * s.r - q,
            y + Math.sin(s.a + u) * R * 0.26 * s.r - u * h * 0.5 - q,
            q * 2,
            q * 2,
          )
        }
      },
    },
    {
      dura: 20,
      som: [0.12, 0.45, 0.7].map((em) => ({
        em,
        vol: 0.09,
        faz: (s, k) => {
          s.chiado(0, 1.8, 0.5, 700 + k * 300, 'bandpass', 3)
          s.nota(110, 0, 2.6, 0.3, 'sine', 98)
        },
      })),
      desenha({ ctx, w, h, t, p, lado }) {
        if (!pg) return
        const f = ida(p, 0.18, 0.8)
        pg.setTransform(1, 0, 0, 1, 0, 0)
        pg.clearRect(0, 0, 200, 113)
        const e = 113 / h
        for (const [i, u] of [0.08, 0.3, 0.72, 0.93].entries()) {
          const anda = (p - 0.5) * lado * w * (0.05 + (i % 2) * 0.04)
          const k = (h / 250) * (0.72 + ((i * 7) % 4) * 0.09) * e
          pg.setTransform(k * (i % 2 ? -1 : 1), 0, 0, k, ((u * w + anda) * 200) / w, 115)
          pg.globalAlpha = entre(p, i * 0.05, 0.2 + i * 0.05)
          pg.fillStyle = c.cor(c.claro ? 'fg3' : 'bg', 1)
          const toca = i === 1 || i === 2 ? ida(Math.max(0, (p - 0.32) / 0.42), 0.3, 0.75) : 0
          vultoAlto(pg, Math.sin(t * 0.5 + i) * 3, toca)
        }
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = f * 0.4 * denso
        for (const u of [0.18, 0.82]) ctx.drawImage(brilho, u * w - w * 0.36, h * 0.02, w * 0.72, h * 1.14)
        ctx.globalCompositeOperation = 'source-over'
        ctx.imageSmoothingQuality = 'high'
        for (const [i, a] of [0.5, 0.42, 0.34, 0.26].entries()) {
          const d = i * 7
          ctx.globalAlpha = f * a * (c.claro ? 0.4 : 1)
          ctx.drawImage(pano, Math.sin(t * 0.7 + i) * d * 0.6 - d, -d * 0.7, w + d * 2, h + d * 1.4)
        }
      },
    },
  )
}
