import { cruza, fita, passaro, vulto, type Ponto } from '@/immersion/kit/figures'
import { nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- OLHOS ---------- */

type Olho = { x: number; y: number; k: number; em: number; f: number; a: number; dx: number; dy: number }

function olho(c: ContextoAmbiente, ctx: CanvasRenderingContext2D, o: Olho, abre: number, s: -1 | 1): void {
  const l = 21
  const a = 11.5 * abre
  ctx.save()
  ctx.scale(s, 1)
  ctx.rotate(0.2)
  ctx.beginPath()
  ctx.moveTo(-l, 1)
  ctx.bezierCurveTo(-l * 0.5, -a * 1.15, l * 0.42, -a * 1.3, l, -3)
  ctx.bezierCurveTo(l * 0.5, a * 0.75, -l * 0.35, a, -l, 1)
  ctx.closePath()
  ctx.save()
  ctx.clip()
  const branco = ctx.createRadialGradient(0, 0, 2, 0, 0, l)
  branco.addColorStop(0, c.cor('blood', 0.9))
  branco.addColorStop(0.7, c.cor('blood-dim', 1))
  branco.addColorStop(1, c.cor('bg', 1))
  ctx.fillStyle = branco
  ctx.fillRect(-l, -16, l * 2, 32)
  const ix = o.dx * s * 5.4
  const iy = o.dy * 2.6
  const iris = ctx.createRadialGradient(ix, iy, 1, ix, iy, 10.5)
  iris.addColorStop(0, c.cor('gold2', 1))
  iris.addColorStop(0.45, c.cor('blood2', 1))
  iris.addColorStop(0.86, c.cor('blood', 1))
  iris.addColorStop(1, c.cor('bg', 1))
  ctx.fillStyle = iris
  ctx.beginPath()
  ctx.arc(ix, iy, 10.5, 0, 7)
  ctx.fill()
  ctx.strokeStyle = c.cor('bg', 0.34)
  ctx.lineWidth = 0.6
  ctx.beginPath()
  for (let i = 0; i < 22; i++) {
    const b = (i / 22) * Math.PI * 2
    ctx.moveTo(ix + Math.cos(b) * 3.6, iy + Math.sin(b) * 3.6)
    ctx.lineTo(ix + Math.cos(b + 0.1) * 9.6, iy + Math.sin(b + 0.1) * 9.6)
  }
  ctx.stroke()
  ctx.fillStyle = c.cor('bg', 1)
  ctx.beginPath()
  ctx.ellipse(ix, iy, 1.9, 9, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = c.cor('fg', 0.85)
  ctx.beginPath()
  ctx.arc(ix - 3.4 * s, iy - 3.4, 1.2, 0, 7)
  ctx.fill()
  const palpebra = ctx.createLinearGradient(0, -a, 0, a * 0.7)
  palpebra.addColorStop(0, c.cor('bg', 0.95))
  palpebra.addColorStop(0.5, c.cor('bg', 0.1))
  palpebra.addColorStop(1, c.cor('bg', 0.45))
  ctx.fillStyle = palpebra
  ctx.fillRect(-l, -16, l * 2, 32)
  ctx.restore()
  ctx.restore()
}

/* ---------- PENA QUE CAI ---------- */

function pena(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(70, 24, (g) => {
    g.fillStyle = c.cor(c.claro ? 'fg3' : 'bg4', 1)
    g.fill(new Path2D('M4 13C16 3 40 1 66 9 56 13 52 14 47 17L45 14 40 19 37 15C26 19 14 18 4 13Z'))
    g.strokeStyle = c.cor('fg3', 0.8)
    g.lineWidth = 0.8
    g.stroke(new Path2D('M0 15C18 12 40 9 64 9'))
  })
}

/* ---------- O ESPECTRO ---------- */

const CAPUZ = new Path2D(
  'M3-74C-20-74-34-52-36-28-38-8-46 2-58 16-40 24-22 26 0 26 22 26 42 24 58 14 46 0 40-10 37-30 34-54 24-74 3-74Z',
)
const DENTRO = new Path2D('M2-56C-14-56-23-40-23-20-23 0-12 18 1 20 13 18 23 0 24-20 24-40 16-56 2-56Z')

function espectro(g: CanvasRenderingContext2D, c: ContextoAmbiente, t: number, grita: number): void {
  const veu = g.createLinearGradient(0, -74, 0, 168)
  veu.addColorStop(0, c.cor('blood2', 0.62))
  veu.addColorStop(0.3, c.cor('blood', 0.62))
  veu.addColorStop(0.7, c.cor('blood-dim', 0.5))
  veu.addColorStop(1, c.cor('blood-dim', 0))
  g.globalCompositeOperation = 'lighter'
  const pano = g.createRadialGradient(4, -30, 16, 0, -24, 62)
  pano.addColorStop(0, c.cor('blood', 0.7))
  pano.addColorStop(0.45, c.cor('blood2', 0.55))
  pano.addColorStop(0.75, c.cor('blood', 0.62))
  pano.addColorStop(1, c.cor('blood-dim', 0.2))
  g.globalAlpha = 1
  g.fillStyle = pano
  g.fill(CAPUZ)
  g.globalCompositeOperation = 'destination-out'
  const barra = g.createLinearGradient(0, 2, 0, 27)
  barra.addColorStop(0, c.cor('bg', 0))
  barra.addColorStop(1, c.cor('bg', 0.9))
  g.fillStyle = barra
  g.fillRect(-60, 2, 120, 26)
  g.globalCompositeOperation = 'lighter'
  g.strokeStyle = c.cor('gold2', 0.2)
  g.lineWidth = 1.4
  for (const d of ['M-6-66C-22-52-26-22-34 10', 'M12-66C28-50 30-20 38 8', 'M-24-30C-28-12-34 4-44 14'])
    g.stroke(new Path2D(d))
  for (let i = 0; i < 15; i++) {
    const s = (i - 7) / 7
    const pts: Ponto[] = Array.from({ length: 10 }, (_, k) => {
      const u = k / 9
      return [s * (24 + u * 50) + Math.sin(t * 1.5 + i * 1.7 - u * 5) * 17 * u, 2 + u * (92 + ((i * 5) % 7) * 11)]
    })
    g.fillStyle = veu
    g.globalAlpha = 0.5 + ((i * 3) % 5) * 0.12
    fita(g, pts, (u) => (16 - Math.abs(s) * 5) * (1 - u) ** 0.7 + 0.5)
  }
  for (const s of [-1, 1]) {
    const y = 26 - grita * 40
    g.globalAlpha = 0.5
    g.fillStyle = veu
    fita(
      g,
      [
        [s * 30, 14],
        [s * 50, 26],
        [s * 72, y + 14],
        [s * 88, y],
      ],
      (u) => 13 - u * 4 + Math.sin(t * 2 + u * 5) * 1.2,
    )
    for (let d = 0; d < 4; d++)
      fita(
        g,
        [
          [s * (58 + d * 8), y + 12],
          [s * (60 + d * 7), y + 36],
          [s * (56 + d * 8 + Math.sin(t * 1.8 + d) * 5), y + 66 + d * 4],
        ],
        (u) => 5 * (1 - u),
      )
    g.globalAlpha = 0.85
    g.fillStyle = c.cor('blood2', 0.9)
    for (let d = 0; d < 5; d++) {
      const a = (d === 4 ? 1.1 : -0.5 + d * 0.3) - grita * 0.5 + Math.sin(t * 1.6 + d) * 0.07
      const l = d === 4 ? 14 : 27 - Math.abs(d - 1.4) * 3
      fita(
        g,
        [
          [s * 86, y],
          [s * (86 + Math.cos(a) * l * 0.5), y + Math.sin(a) * l * 0.5 - 2],
          [s * (86 + Math.cos(a) * l), y + Math.sin(a) * l + 3],
        ],
        (u) => 1.9 * (1 - u) + 0.35,
      )
    }
  }
  g.globalCompositeOperation = 'destination-out'
  g.globalAlpha = 0.97
  g.fill(DENTRO)
  g.globalCompositeOperation = 'source-over'
  const fundo = g.createRadialGradient(0, -14, 2, 0, -18, 38)
  fundo.addColorStop(0, c.cor('bg', 0.96))
  fundo.addColorStop(0.7, c.cor('bg', 0.9))
  fundo.addColorStop(1, c.cor('blood-dim', 0.5))
  g.globalAlpha = 1
  g.fillStyle = fundo
  g.fill(DENTRO)
}

function olhar(g: CanvasRenderingContext2D, luz: HTMLCanvasElement, grita: number): void {
  for (const s of [-1, 1]) {
    g.save()
    g.translate(s * 9.5, -24)
    g.rotate(s * 0.3)
    const r = 8 + grita * 5
    g.globalAlpha *= 0.55
    g.drawImage(luz, -r, -r * 0.6, r * 2, r * 1.2)
    g.globalAlpha /= 0.55
    g.drawImage(luz, -5, -2.4, 10, 4.8)
    g.restore()
  }
}

function mira(
  o: { x: number; y: number; f: number; dx: number; dy: number },
  m: { x: number; y: number },
  w: number,
  h: number,
  t: number,
  dt: number,
  vaga: boolean,
): void {
  const mx = (m.x >= 0 ? m.x : w / 2) - o.x
  const my = (m.y >= 0 ? m.y : h / 2) - o.y
  const d = Math.hypot(mx, my) || 1
  const k = 1 - Math.exp(-dt * 5)
  o.dx += ((vaga ? Math.sin(t * 0.9 + o.f) : mx / d) - o.dx) * k
  o.dy += ((vaga ? 0 : my / d) - o.dy) * k
}

export function assombra(c: ContextoAmbiente) {
  const brilho = nevoa(c, 'blood2')
  const olhos2 = nevoa(c, 'gold2', 64)
  const corvo = vulto(c, { halo: 'blood', fio: 'blood2', forca: 0.2 })
  const solta = pena(c)
  const baixa = tela(280, 300, () => {})
  const bg = baixa.getContext('2d')
  const junto = c.claro ? 'source-over' : 'lighter'
  let olhos: Olho[] = []
  let bando: { dx: number; y: number; k: number; f: number; v: number }[] = []
  let penas: { u: number; dy: number; f: number; k: number }[] = []

  return passagem(
    c,
    {
      dura: 15,
      som: [
        { em: 0.02, vol: 0.12, faz: (s) => s.nota(58, 0, 5, 0.6, 'sine', 49) },
        { em: 0.3, vol: 0.07, faz: (s, k) => s.chiado(0, 1.6, 0.5, 1300 + k * 500, 'bandpass', 5) },
        { em: 0.62, vol: 0.07, faz: (s, k) => s.chiado(0, 1.2, 0.5, 1700 + k * 500, 'bandpass', 5) },
      ],
      comeca(w, h) {
        olhos = []
        for (let i = 0; i < 400 && olhos.length < Math.min(22, 8 + w / 130); i++) {
          const k = sorte(0.42, 1) ** 1.7 * 1.7
          const o = {
            x: sorte(0.03, 0.97) * w,
            y: sorte(0.12, 0.93) * h,
            k,
            em: sorte(0, 0.24),
            f: sorte(0, 9),
            a: sorte(-0.16, 0.16),
            dx: 0,
            dy: 0,
          }
          if (olhos.every((q) => Math.hypot(q.x - o.x, (q.y - o.y) * 1.6) > 74 * (q.k + o.k))) olhos.push(o)
        }
      },
      desenha({ ctx, w, h, t, dt, p }) {
        const m = c.mouse
        const alvo = p > 0.68
        for (const o of olhos) {
          const u = Math.max(0, (p - o.em) / (1 - o.em))
          const pisca = Math.min(1, Math.abs(((t * 0.36 + o.f) % 1) - 0.5) * 22)
          const abre = ida(u, 0.09, 0.93) * (alvo ? 1 : pisca)
          if (abre <= 0.02) continue
          mira(o, m, w, h, t, dt, !alvo && p < 0.3)
          ctx.save()
          ctx.translate(o.x, o.y)
          ctx.rotate(o.a)
          ctx.scale(o.k, o.k)
          ctx.globalCompositeOperation = junto
          ctx.globalAlpha = abre * (c.claro ? 0.16 : 0.34)
          ctx.drawImage(brilho, -74, -48, 148, 96)
          ctx.globalCompositeOperation = 'source-over'
          ctx.globalAlpha = Math.min(1, abre * 1.5) * (c.claro ? 0.6 : 0.4 + 0.6 * Math.min(1, o.k))
          for (const s of [-1, 1] as const) {
            ctx.save()
            ctx.translate(s * 31, 0)
            olho(c, ctx, o, abre, s)
            ctx.restore()
          }
          ctx.restore()
        }
      },
    },
    {
      dura: 13,
      som: [0.08, 0.2, 0.27, 0.45, 0.6].map((em) => ({
        em,
        vol: 0.07,
        faz: (s, k) => {
          for (let i = 0; i < 2; i++) {
            s.chiado(i * 0.3, 0.2, 0.8, 1100 + k * 260, 'bandpass', 4)
            s.nota(430 + k * 90, i * 0.3, 0.2, 0.35, 'sawtooth', 330)
          }
        },
      })),
      comeca() {
        bando = Array.from({ length: 17 }, (_, i) => ({
          dx: i * 46 + sorte(-34, 34),
          y: sorte(0.12, 0.58),
          k: sorte(0.6, 1) ** 1.6 * 1.9 + 0.3,
          f: sorte(0, 6),
          v: sorte(7, 11),
        }))
        penas = Array.from({ length: 12 }, () => ({
          u: sorte(0.06, 0.62),
          dy: sorte(0.16, 0.5),
          f: sorte(0, 6),
          k: sorte(0.4, 0.9),
        }))
      },
      desenha(q) {
        const { ctx, w, h, t, p, lado } = q
        for (const n of penas) {
          const u = (p - n.u) / 0.42
          if (u <= 0 || u >= 1) continue
          ctx.save()
          ctx.translate(
            (lado > 0 ? n.u : 1 - n.u) * w * 1.3 + Math.sin(u * 13 + n.f) * 34,
            h * (n.dy + u * 0.46) + Math.cos(u * 26 + n.f) * 6,
          )
          ctx.rotate(Math.sin(u * 13 + n.f) * 0.7 + 0.2)
          ctx.scale(n.k, n.k)
          ctx.globalAlpha = Math.sin(u * Math.PI) ** 0.5 * 0.9
          ctx.drawImage(solta, -35, -12)
          ctx.restore()
        }
        for (const b of bando) {
          const x = cruza(q, 900) - lado * (b.dx - 380)
          const plana = Math.sin(t * 0.8 + b.f) > 0.66
          corvo(
            ctx,
            {
              x,
              y: b.y * h + Math.sin(t * 1.4 + b.f) * 12,
              k: b.k,
              lado,
              alfa: 1,
              halo: b.k > 1.2 ? 66 * b.k : 0,
              gira: lado * Math.sin(t * 0.9 + b.f) * 0.1,
            },
            () => passaro(ctx, plana ? 0.35 : t * b.v + b.f, 6),
          )
        }
      },
    },
    {
      dura: 17,
      som: [
        { em: 0.1, vol: 0.1, faz: (s, k) => s.nota(620 + k * 60, 0, 2.6, 0.3, 'sine', 410) },
        {
          em: 0.52,
          vol: 0.13,
          faz: (s, k) => {
            s.nota(520 + k * 80, 0, 1.8, 0.35, 'triangle', 910)
            s.chiado(0, 1.8, 0.4, 1900, 'bandpass', 3)
          },
        },
      ],
      desenha({ ctx, w, h, t, p, lado, sorteio }) {
        if (!bg) return
        const grita = ida(Math.max(0, Math.min(1, (p - 0.46) / 0.34)), 0.24, 0.7)
        bg.setTransform(1, 0, 0, 1, 0, 0)
        bg.clearRect(0, 0, 280, 300)
        bg.translate(140, 104)
        bg.scale(1.18, 1.18)
        espectro(bg, c, t, grita)
        const f = ida(p, 0.16, 0.76)
        const k = (h / 480) * (0.72 + p * 0.5 + grita * 0.16)
        const x = w * (0.5 + lado * (0.36 - p * 0.24 - sorteio * 0.06)) + Math.sin(t * 0.6) * 22
        const y = h * 0.4 + Math.sin(t * 0.9) * 14
        ctx.globalCompositeOperation = junto
        ctx.globalAlpha = f * 0.4 * (c.claro ? 0.5 : 1)
        ctx.drawImage(brilho, x - 250 * k, y - 190 * k, 500 * k, 440 * k)
        ctx.imageSmoothingQuality = 'high'
        ctx.globalCompositeOperation = 'source-over'
        for (let i = 3; i >= 0; i--) {
          ctx.globalAlpha = f * [0.66, 0.26, 0.2, 0.14][i]! * (c.claro ? 0.7 : 1)
          const s = k * (1 + i * 0.06)
          ctx.drawImage(
            baixa,
            x - 140 * s + Math.sin(t * 1.9 + i * 2) * i * 5,
            y - 104 * s + i * 6 * k,
            280 * s,
            300 * s,
          )
        }
        ctx.save()
        ctx.globalCompositeOperation = junto
        ctx.translate(x, y)
        ctx.scale(k * 1.18, k * 1.18)
        ctx.globalAlpha = f
        olhar(ctx, olhos2, grita)
        ctx.restore()
        ctx.globalAlpha = f * entre(grita, 0, 1) * 0.16
        ctx.fillStyle = c.cor('blood', 1)
        ctx.fillRect(0, 0, w, h)
      },
    },
  )
}
