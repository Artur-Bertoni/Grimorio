import { cruza, fita, vulto, type Ponto } from '@/immersion/kit/figures'
import { luz, nevoa, sorte } from '@/immersion/kit/paint'
import { entre, ida, passagem, type Cruzando, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'
import { canhoes } from './cannons'
import { navio } from './ship'

/* ---------- ESPUMA ---------- */

type Pingo = { x: number; y: number; vx: number; vy: number; r: number; vida: number }

function espumas(c: ContextoAmbiente) {
  const gota = luz(c, 'fg2', 0.9, 32)
  const bruma = nevoa(c, 'fg3')
  let l: Pingo[] = []
  return {
    zera: () => {
      l = []
    },
    jorra(x: number, y: number, n: number, abre: number, forca: number) {
      for (let i = 0; i < n && l.length < 160; i++)
        l.push({
          x: x + sorte(-abre, abre),
          y,
          vx: sorte(-abre, abre) * 1.5,
          vy: -sorte(0.2, 1) * forca,
          r: sorte(1.5, 5),
          vida: 1,
        })
    },
    passa({ ctx, dt }: Cruzando, agua: number, alfa: number) {
      for (let i = l.length - 1; i >= 0; i--) {
        const o = l[i] as Pingo
        o.vy += 420 * dt
        o.x += o.vx * dt
        o.y += o.vy * dt
        o.vida -= dt * 0.7
        if (o.vida <= 0 || o.y > agua + 14) {
          l.splice(i, 1)
          continue
        }
        ctx.globalAlpha = alfa * o.vida * 0.85
        ctx.drawImage(gota, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2)
      }
    },
    remoinho({ ctx, t }: Cruzando, x: number, y: number, l0: number, alfa: number) {
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.34 + i / 4) % 1
        const r = l0 * (0.35 + u * 0.85)
        ctx.globalAlpha = alfa * (1 - u) * 0.3
        ctx.drawImage(bruma, x - r, y - r * 0.13, r * 2, r * 0.26)
      }
      ctx.globalAlpha = alfa * 0.36
      ctx.drawImage(bruma, x - l0 * 0.7, y - l0 * 0.09, l0 * 1.4, l0 * 0.18)
    },
  }
}

/* ---------- OS MONSTROS ---------- */

function kraken(c: ContextoAmbiente): Passagem {
  const luar = vulto(c, { halo: 'line2', fio: 'gold2', forca: 0.4 })
  const mar = espumas(c)
  const ventosa = c.cor('gold2', 0.5)
  const bracos = [
    { x: -0.5, l: 0.78, a: -0.34, f: 0 },
    { x: -0.27, l: 1.02, a: -0.1, f: 1.7 },
    { x: 0.02, l: 0.7, a: 0.08, f: 3.1 },
    { x: 0.26, l: 1.08, a: 0.16, f: 4.4 },
    { x: 0.52, l: 0.72, a: 0.4, f: 5.6 },
  ]
  return {
    dura: 17,
    comeca: mar.zera,
    som: [
      { em: 0.04, vol: 0.12, faz: (s) => s.nota(58, 0, 3.4, 0.6, 'sawtooth', 41) },
      { em: 0.1, vol: 0.1, faz: (s) => s.chiado(0, 1.8, 0.5, 700, 'lowpass') },
      { em: 0.86, vol: 0.1, faz: (s) => s.chiado(0, 1.4, 0.5, 500, 'lowpass') },
    ],
    desenha(q) {
      const { ctx, w, h, t, p, sorteio } = q
      const T = Math.max(190, Math.min(380, h * 0.4))
      const x0 = w * (0.18 + sorteio * 0.5)
      const agua = h * 0.755
      const f = ida(p, 0.03, 0.97)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, w, agua + 3)
      ctx.clip()
      for (const [i, b] of bracos.entries()) {
        const sobe = ida(p, 0.12 + i * 0.03, 0.8 + i * 0.02, 0.98)
        if (sobe <= 0) continue
        const pts: Ponto[] = []
        let x = b.x * T * 1.2
        let y = (1 - sobe) * T * b.l * 1.15
        let a = b.a
        const passo = (T * b.l) / 22
        for (let k = 0; k <= 22; k++) {
          pts.push([x, y])
          const u = k / 22
          a +=
            Math.sin(t * 0.9 + b.f - u * 3.4) * 0.05 +
            (b.a < 0 ? -1 : 1) * u * u * (0.27 + Math.sin(t * 0.5 + b.f) * 0.12)
          x += Math.sin(a) * passo
          y -= Math.cos(a) * passo
        }
        const grosso = T * 0.068 * (0.8 + b.l * 0.3)
        luar(ctx, { x: x0, y: agua, k: 1, lado: 1, alfa: f, halo: i === 2 ? T * 1.1 : 0, sobe: T * 0.35 }, () =>
          fita(ctx, pts, (u) => grosso * (1 - u) ** 0.75 + 1.4),
        )
        ctx.fillStyle = ventosa
        ctx.save()
        ctx.translate(x0, agua)
        for (let k = 1; k < 21; k++) {
          const [ax, ay] = pts[k] as Ponto
          const [bx, by] = pts[k + 1] as Ponto
          const d = Math.hypot(bx - ax, by - ay) || 1
          const lado = b.a < 0 ? 1 : -1
          const l = grosso * (1 - k / 22) ** 0.75 * 0.52
          ctx.globalAlpha = f * (c.claro ? 0.2 : 0.55)
          ctx.beginPath()
          ctx.ellipse(ax - ((by - ay) / d) * l * lado, ay + ((bx - ax) / d) * l * lado, l * 0.42, l * 0.42, 0, 0, 7)
          ctx.fill()
        }
        ctx.restore()
      }
      ctx.restore()
      if (p < 0.2 || p > 0.8) mar.jorra(x0, agua, 3, T * 0.62, 260)
      mar.passa(q, agua, f)
      for (const b of bracos) mar.remoinho(q, x0 + b.x * T * 1.2, agua, T * 0.2, f)
    },
  }
}

function serpente(c: ContextoAmbiente): Passagem {
  const luar = vulto(c, { halo: 'line2', fio: 'gold2', forca: 0.34 })
  const mar = espumas(c)
  const olho = luz(c, 'gold2', 1, 32)
  return {
    dura: 21,
    comeca: mar.zera,
    som: { em: 0.2, vol: 0.09, faz: (s) => s.nota(96, 0, 2.6, 0.5, 'sawtooth', 150) },
    desenha(q) {
      const { ctx, w, h, t, lado, p } = q
      const T = Math.max(300, Math.min(620, w * 0.36))
      const x = cruza(q, T * 1.5)
      const agua = h * 0.735
      const f = ida(p, 0.04, 0.96)
      const ergue = T * 0.27
      const pts: Ponto[] = []
      for (let i = 0; i <= 74; i++) {
        const u = i / 74
        const fase = u * 15 - t * 1.5
        const corpo = Math.sin(fase) * T * 0.095 + T * 0.012
        const k = Math.min(1, u / 0.13)
        const cabeca = (1 - k) ** 1.4 * ergue
        pts.push([T * 0.42 - u * T * 1.35 + (1 - k) * T * 0.05, -(cabeca + corpo * k * (1 - u * 0.4))])
      }
      const grosso = T * 0.031
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, w, agua + 2)
      ctx.clip()
      luar(ctx, { x, y: agua, k: 1, lado, alfa: f, halo: T * 0.62, sobe: T * 0.08 }, () => {
        fita(ctx, pts, (u) => grosso * (u < 0.1 ? 0.7 + u * 3 : 1 - (u - 0.1) * 0.95) + 0.6)
        ctx.beginPath()
        for (let i = 7; i < 62; i += 2) {
          const [ax, ay] = pts[i] as Ponto
          const l = grosso * (1.25 - i / 74)
          ctx.moveTo(ax + 5, ay - l * 0.5)
          ctx.lineTo(ax - 5, ay - l * 1.9)
          ctx.lineTo(ax - 7, ay - l * 0.4)
        }
        ctx.fill()
        const [hx, hy] = pts[0] as Ponto
        ctx.save()
        ctx.translate(hx, hy)
        ctx.scale(T / 460, T / 460)
        ctx.rotate(0.12 + Math.sin(t * 0.9) * 0.08)
        ctx.fill(CABECA_DE_SERPENTE)
        ctx.restore()
      })
      ctx.save()
      ctx.translate(x, agua)
      ctx.scale(lado, 1)
      const [hx, hy] = pts[0] as Ponto
      ctx.globalAlpha = f * (c.claro ? 0.4 : 0.95)
      const s = T * 0.036
      ctx.drawImage(olho, hx + T * 0.03 - s / 2, hy - T * 0.026 - s / 2, s, s)
      ctx.restore()
      ctx.restore()
      for (let i = 8; i < 74; i++) {
        const [ax, ay] = pts[i] as Ponto
        const [, by] = pts[i - 1] as Ponto
        if (ay < 0 !== by < 0) mar.remoinho(q, x + ax * lado, agua, T * 0.075, f)
      }
    },
  }
}

const CABECA_DE_SERPENTE = new Path2D(
  'M-22 14C-26-8-14-24 6-24L22-22C40-18 56-10 66-2 70 2 66 6 60 6L34 4 56 12C54 18 42 20 30 18 14 22-8 26-22 14ZM-6-20C-18-32-34-40-52-42-40-32-32-24-26-12ZM-16-10C-32-14-46-14-60-8-46-4-34 2-24 10ZM8-22C4-32-4-40-14-44-10-34-6-28-4-20Z',
)

const BALEIA = new Path2D(
  'M150 6C146-26 104-50 46-52-10-54-70-36-118-14L-146-6C-160-22-184-34-206-34-198-20-188-8-176-2-190 6-200 18-204 32-182 32-160 20-148 6-100 26-52 44 0 48 60 52 128 44 150 6Z',
)
const PREGAS = new Path2D('M146 16C110 26 60 28 20 24M138 26C104 36 62 38 28 34M122 36C96 44 66 45 40 43')
const NADADEIRA = new Path2D('M52 34C40 58 14 84-18 96-14 72 2 46 26 30Z')

function baleia(c: ContextoAmbiente): Passagem {
  const luar = vulto(c, { halo: 'line2', fio: 'gold2', forca: 0.4 })
  const mar = espumas(c)
  const jato = nevoa(c, 'fg2')
  let caiu = false
  return {
    dura: 9.5,
    comeca() {
      mar.zera()
      caiu = false
    },
    som: [
      { em: 0.02, vol: 0.09, faz: (s) => s.nota(190, 0, 2.4, 0.5, 'sine', 320) },
      { em: 0.7, vol: 0.14, faz: (s) => s.chiado(0, 2, 0.7, 420, 'lowpass') },
    ],
    desenha(q) {
      const { ctx, w, h, t, p, lado, sorteio } = q
      const T = Math.max(260, Math.min(520, w * 0.28))
      const agua = h * 0.755
      const x0 = w * (0.24 + sorteio * 0.42)
      const voa = entre(p, 0.2, 0.74)
      const u = (p - 0.24) / 0.46
      if (p < 0.24) {
        const s = ida(p, 0.06, 0.2, 0.24)
        for (let i = 0; i < 12; i++) {
          const k = i / 12
          const l = T * (0.03 + k * 0.1)
          ctx.globalAlpha = s * (1 - k) * 0.3
          ctx.drawImage(
            jato,
            x0 - lado * T * 0.5 + Math.sin(t * 2 + i) * 5 + k * k * T * 0.12 * (i % 2 ? 1 : -1) - l / 2,
            agua - k * T * 0.42 - l / 2,
            l,
            l,
          )
        }
        mar.remoinho(q, x0 - lado * T * 0.5, agua, T * 0.32, s)
        return
      }
      const x = x0 + lado * (voa - 0.5) * T * 1.3
      const y = agua + T * 0.36 - Math.sin(Math.min(1, u) * Math.PI) * T * 0.66
      const a = -0.95 + Math.min(1, u) * 1.95
      const f = 1 - entre(p, 0.72, 0.78)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, w, agua + 3)
      ctx.clip()
      ctx.lineWidth = 2
      luar(ctx, { x, y, k: T / 350, lado, alfa: f, halo: T * 0.8, sobe: 0, gira: a * lado }, () => {
        ctx.fill(BALEIA)
        ctx.fill(NADADEIRA)
      })
      ctx.translate(x, y)
      ctx.rotate(a * lado)
      ctx.scale((T / 350) * lado, T / 350)
      ctx.strokeStyle = c.cor('gold2', 1)
      ctx.globalAlpha = f * 0.24
      ctx.stroke(PREGAS)
      ctx.restore()
      if (u < 0.35) mar.jorra(x0 - lado * T * 0.4, agua, 4, T * 0.22, 330)
      if (!caiu && u > 0.8) {
        caiu = true
        for (let i = 0; i < 3; i++) mar.jorra(x, agua, 46, T * 0.32, 430 - i * 90)
      }
      mar.passa(q, agua, 1)
      mar.remoinho(q, u > 0.6 ? x0 + lado * T * 0.5 : x0 - lado * T * 0.4, agua, T * 0.5, ida(p, 0.3, 0.8))
    },
  }
}

/* ---------- O BARCO E OS MONSTROS SE REVEZAM ---------- */

export function travessias(c: ContextoAmbiente, linha: (h: number) => number) {
  return passagem(c, navio(c, linha), kraken(c), canhoes(c, linha), serpente(c), baleia(c))
}
