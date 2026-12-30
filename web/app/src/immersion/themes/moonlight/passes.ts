import { anda, LOBO, semente, vulto, type Bicho } from '@/immersion/kit/figures'
import { nevoa, sorte } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente, Sintetizador } from '@/immersion/types'

const UIVA: Bicho = {
  ...LOBO,
  cabeca: new Path2D(
    'M14-79C21-90 27-101 31-111 27-115 21-119 15-122 24-126 34-127 41-124 46-130 51-139 55-150 57-153 61-152 61-148L59-137C62-141 65-145 68-147 71-147 71-144 70-140L62-122C58-112 58-103 57-95 56-79 54-62 43-52 29-51 17-64 14-79Z',
  ),
  pivo: [34, -84],
}

const uivo = (s: Sintetizador, k: number): void => {
  const b = 300 + k * 40
  s.nota(b, 0, 0.5, 0.35, 'triangle', b * 1.62)
  s.nota(b * 1.62, 0.45, 1.7, 0.4, 'triangle', b * 1.5)
  s.nota(b * 1.5, 2.05, 0.9, 0.24, 'triangle', b * 0.9)
}

type Meteoro = { x: number; y: number; em: number; l: number; v: number; r: number }

export function noite(c: ContextoAmbiente) {
  const cabeca = nevoa(c, 'fg', 32)
  const frio = nevoa(c, 'gold2')
  const quente = nevoa(c, 'blood2')
  const contraLuz = vulto(c, { halo: 'gold2', fio: 'gold2', forca: 0.3 })
  const junto = c.claro ? 'source-over' : 'lighter'
  let chuva: Meteoro[] = []
  let morro: number[] = []

  return passagem(
    c,
    {
      dura: 13,
      som: [0.1, 0.3, 0.44, 0.6].map((em) => ({
        em,
        vol: 0.05,
        faz: (s, k) => {
          s.chiado(0, 1.1, 0.5, 4200 - k * 1200, 'bandpass', 2)
          s.nota(1568 + k * 400, 0, 1.2, 0.18, 'sine', 900)
        },
      })),
      comeca(w) {
        const n = Math.round(Math.min(64, 26 + w / 50))
        chuva = Array.from({ length: n }, (_, i) => ({
          x: sorte(-0.1, 1.25),
          y: sorte(-0.14, 0.42),
          em: (i / n) * 0.72 + sorte(0, 0.06),
          l: sorte(90, 300),
          v: sorte(0.045, 0.1),
          r: sorte(0.5, 1) ** 2 * 2.5 + 0.5,
        }))
      },
      desenha({ ctx, w, h, p, lado }) {
        ctx.globalCompositeOperation = junto
        ctx.lineCap = 'round'
        for (const m of chuva) {
          const u = (p - m.em) / m.v
          if (u <= 0 || u >= 1) continue
          const ang = 0.52 + (m.x - 0.5) * 0.3
          const vai = u * (h * 0.62 + m.l)
          const x0 = (lado > 0 ? m.x : 1 - m.x) * w
          const x = x0 - lado * Math.cos(ang) * vai
          const y = m.y * h + Math.sin(ang) * vai
          const l = m.l * Math.min(1, u * 3)
          const tx = x + lado * Math.cos(ang) * l
          const ty = y - Math.sin(ang) * l
          const g = ctx.createLinearGradient(x, y, tx, ty)
          g.addColorStop(0, c.cor(c.claro ? 'fg3' : 'fg', 1))
          g.addColorStop(0.16, c.cor('gold2', 0.75))
          g.addColorStop(1, c.cor('gold2', 0))
          const f = Math.sin(u * Math.PI) ** 0.6
          ctx.strokeStyle = g
          ctx.globalAlpha = f * 0.26
          ctx.lineWidth = m.r * 4
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(tx, ty)
          ctx.stroke()
          ctx.globalAlpha = f
          ctx.lineWidth = m.r
          ctx.stroke()
          const s = m.r * 9
          ctx.drawImage(cabeca, x - s, y - s, s * 2, s * 2)
        }
      },
    },
    {
      dura: 24,
      som: [
        { em: 0.42, vol: 0.16, faz: uivo },
        { em: 0.58, vol: 0.07, faz: (s, k) => uivo(s, k + 1.6) },
        { em: 0.62, vol: 0.05, faz: (s, k) => uivo(s, k + 0.6) },
      ],
      comeca(w) {
        const r = semente(sorte(1, 1e6))
        const [a, b, d] = [r() * 6, r() * 6, r() * 6]
        morro = Array.from({ length: 81 }, (_, i) => {
          const u = i / 80
          return (
            Math.exp(-(((u - 0.62) * 3.1) ** 2)) * 1.0 +
            Math.sin(u * 9 + a) * 0.03 +
            Math.sin(u * 23 + b) * 0.014 +
            Math.sin(u * 61 + d) * 0.006
          )
        })
        if (w < 1) morro = []
      },
      desenha({ ctx, w, h, t, p, lado }) {
        const nasce = ida(p, 0.12, 0.88)
        const alt = h * 0.27
        const larg = Math.min(w, h * 1.7)
        const base = h + (1 - nasce) * alt * 1.3
        const X = (u: number) => (lado > 0 ? w - larg + u * larg : larg - u * larg)
        const Y = (u: number) => {
          const i = Math.max(0, Math.min(79.99, u * 80))
          const n = Math.floor(i)
          const a = morro[n] ?? 0
          return base - alt * (a + ((morro[n + 1] ?? a) - a) * (i - n))
        }
        const topo = 0.62
        const cx = X(topo)
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = nasce * (c.claro ? 0.25 : 0.5)
        ctx.drawImage(frio, cx - larg * 0.42, base - alt * 2.1, larg * 0.84, alt * 2.5)
        ctx.globalCompositeOperation = 'source-over'
        const terra = ctx.createLinearGradient(0, base - alt, 0, h)
        terra.addColorStop(0, c.cor(c.claro ? 'line2' : 'bg2', 1))
        terra.addColorStop(1, c.cor(c.claro ? 'line' : 'bg', 1))
        ctx.globalAlpha = c.claro ? 0.6 : 1
        ctx.fillStyle = terra
        ctx.beginPath()
        ctx.moveTo(X(0), h + 4)
        for (let i = 0; i <= 80; i++) ctx.lineTo(X(i / 80), Y(i / 80))
        ctx.lineTo(X(1), h + 4)
        ctx.fill()
        ctx.strokeStyle = c.cor('gold2', 0.55)
        ctx.lineWidth = 1.1
        ctx.globalAlpha = nasce * 0.7
        ctx.beginPath()
        for (let i = 20; i <= 78; i++) ctx.lineTo(X(i / 80), Y(i / 80))
        ctx.stroke()
        const chega = entre(p, 0.08, 0.36)
        const sai = entre(p, 0.76, 0.96)
        const lobo = (u: number, k: number, fase: number, ergue: number, alfa: number) => {
          const incl = Math.atan2(Y(u + 0.02) - Y(u - 0.02), Math.abs(X(u + 0.02) - X(u - 0.02)))
          contraLuz(ctx, { x: X(u), y: Y(u) + 1.5, k, lado, alfa, halo: 0, gira: incl * lado }, () => {
            if (ergue > 0.5) anda(ctx, UIVA, fase, (1 - ergue) * 1.1 + Math.sin(t * 2.4) * 0.014)
            else anda(ctx, LOBO, fase, -ergue * 1.1)
          })
        }
        const kk = Math.max(0.55, Math.min(0.95, h / 950))
        const u = 0.2 + (topo - 0.2) * chega + sai * 0.42
        const andando = chega < 1 || sai > 0
        const ergue = ida(Math.max(0, Math.min(1, (p - 0.37) / 0.36)), 0.1, 0.9)
        for (const [i, d] of [0.14, 0.23].entries()) {
          const v = 0.2 + (topo - d - 0.2) * entre(p, 0.12 + i * 0.05, 0.42 + i * 0.05) + sai * 0.42
          const para = p > 0.42 + i * 0.05 && !sai
          lobo(
            v,
            kk * (0.8 - i * 0.07),
            para ? 0.5 : v * 95 + i,
            ida(Math.max(0, Math.min(1, (p - 0.54 - i * 0.03) / 0.2)), 0.2, 0.8),
            nasce,
          )
        }
        lobo(u, kk, andando ? u * 95 : 0.5, ergue, nasce)
      },
    },
    {
      dura: 26,
      forca: () => 0.94,
      som: [
        { em: 0.2, vol: 0.12, faz: (s) => s.nota(82, 0, 5, 0.6, 'sine', 73) },
        { em: 0.44, vol: 0.09, faz: (s) => [147, 220, 294].forEach((f, i) => s.nota(f, i * 0.1, 4.5, 0.35, 'sine')) },
      ],
      desenha({ ctx, w, h, t, p, lado }) {
        const raio = c.ceu
          ? h * 0.075 * Math.min(1, 0.55 + (w / h) * 0.4)
          : Math.max(18, Math.min(46, Math.min(w, h) * 0.045))
        const x = c.ceu
          ? w - (w * 0.22 + (h * 0.48 - w * 0.22) * entre(w / h, 0.9, 1.5))
          : w - raio - Math.max(24, w * 0.04)
        const y = c.ceu ? h * 0.2 : Math.max(raio + 70, h * 0.13)
        const vai = Math.max(-1, Math.min(1, (p - 0.5) / 0.26))
        const cobre = 1 - Math.abs(Math.sign(vai) * Math.max(0, (Math.abs(vai) - 0.2) / 0.8))
        const total = entre(cobre, 0.72, 1)
        const f = ida(p, 0.08, 0.92)
        ctx.fillStyle = c.cor('bg', 1)
        ctx.globalAlpha = cobre * f * (c.claro ? 0.14 : 0.28)
        ctx.fillRect(0, 0, w, h)
        ctx.globalCompositeOperation = junto
        for (const [img, r, a] of [
          [quente, 13, 0.55],
          [quente, 5, 0.7],
          [frio, 2.7, 0.85],
        ] as const) {
          ctx.globalAlpha = total * f * a * 0.6 * (0.92 + Math.sin(t * 1.3 + r) * 0.08)
          ctx.drawImage(img, x - raio * r, y - raio * r, raio * r * 2, raio * r * 2)
        }
        if (total > 0) {
          for (let i = 0; i < 46; i++) {
            const a = (i / 46) * Math.PI * 2 + Math.sin(i * 7.3) * 0.12
            const l = raio * (1.7 + Math.abs(Math.sin(i * 12.9)) * 2.6 + Math.sin(t * 0.7 + i) * 0.22)
            const g = ctx.createLinearGradient(
              x + Math.cos(a) * raio,
              y + Math.sin(a) * raio,
              x + Math.cos(a) * l,
              y + Math.sin(a) * l,
            )
            g.addColorStop(0, c.cor(i % 3 ? 'gold2' : 'blood2', 0.5))
            g.addColorStop(1, c.cor('blood2', 0))
            ctx.globalAlpha = total * f * 0.36
            ctx.strokeStyle = g
            ctx.lineWidth = 2.6
            ctx.beginPath()
            ctx.moveTo(x + Math.cos(a) * raio, y + Math.sin(a) * raio)
            ctx.lineTo(x + Math.cos(a + 0.05) * l, y + Math.sin(a + 0.05) * l)
            ctx.stroke()
          }
        }
        ctx.globalCompositeOperation = 'source-over'
        const passo = Math.sign(vai) * Math.max(0, (Math.abs(vai) - 0.2) / 0.8)
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, raio + 7, 0, 7)
        ctx.clip()
        const sx = x + lado * passo * (raio * 2 + 16)
        const sombra = ctx.createRadialGradient(sx, y, raio * 0.9, sx, y, raio + 7)
        sombra.addColorStop(0, c.cor(c.claro ? 'fg3' : 'bg', 1))
        sombra.addColorStop(0.5, c.cor(c.claro ? 'fg3' : 'bg', 0.96))
        sombra.addColorStop(1, c.cor(c.claro ? 'fg3' : 'bg', 0))
        ctx.globalAlpha = f
        ctx.fillStyle = sombra
        ctx.beginPath()
        ctx.arc(sx, y, raio + 7, 0, 7)
        ctx.fill()
        ctx.restore()
        const anel = Math.max(0, 1 - Math.abs(Math.abs(vai) - 0.22) / 0.07)
        if (anel > 0) {
          ctx.globalCompositeOperation = junto
          ctx.globalAlpha = anel * f
          const bx = x - lado * Math.sign(vai) * raio * 0.86
          const s = raio * (0.9 + anel)
          ctx.drawImage(cabeca, bx - s, y - raio * 0.42 - s, s * 2, s * 2)
        }
      },
    },
  )
}
