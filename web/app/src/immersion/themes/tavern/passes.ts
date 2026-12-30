import { fita, semente, type Ponto } from '@/immersion/kit/figures'
import { luz, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente } from '@/immersion/types'

/* ---------- QUEM ESTA NO SALAO ---------- */

type Cabeca = 'chapeu' | 'barba' | 'capuz' | 'coque' | 'careca' | 'tranca'
type Freguesia = { cabeca: Cabeca; larg: number; caneca: boolean; bardo?: boolean }
type Gente = Freguesia & { x: number; k: number; lado: 1 | -1; fase: number; bebe: number; ate: number }

const TIPOS: readonly Freguesia[] = [
  { cabeca: 'barba', larg: 1.16, caneca: true },
  { cabeca: 'coque', larg: 0.9, caneca: true },
  { cabeca: 'capuz', larg: 1, caneca: false },
  { cabeca: 'chapeu', larg: 0.98, caneca: false, bardo: true },
  { cabeca: 'careca', larg: 1.2, caneca: true },
  { cabeca: 'tranca', larg: 0.92, caneca: true },
  { cabeca: 'chapeu', larg: 1.02, caneca: true },
  { cabeca: 'barba', larg: 1.1, caneca: false },
]

const ROSTO = new Path2D(
  'M-13-118C-15-134-5-143 5-142 15-141 20-133 19-124L24-116 19-113C20-106 17-99 8-99L6-86H-13C-11-96-12-108-13-118Z',
)
const ADORNO: Record<Cabeca, Path2D> = {
  chapeu: new Path2D(
    'M-36-125C-20-134 18-136 38-122 20-125 4-126-10-124-20-122-28-121-36-125ZM-18-128C-20-146-12-157 2-156 14-155 20-146 20-130ZM-12-150C-30-160-46-176-52-196-34-186-16-172-6-154Z',
  ),
  barba: new Path2D(
    'M-14-118C-20-138-6-148 6-146 14-145 20-140 20-132 8-138-4-134-8-120L-8-108ZM-9-112C2-108 12-108 22-113 26-98 20-82 8-74-4-80-10-94-9-112Z',
  ),
  capuz: new Path2D('M-24-84C-34-116-24-154 6-156 24-154 26-138 18-134 8-132 4-118 8-98L10-82Z'),
  coque: new Path2D(
    'M-15-108C-24-134-8-150 8-146 18-143 22-134 18-129 6-134-4-126-6-112ZM-22-140C-34-140-36-156-24-158-12-159-10-144-22-140Z',
  ),
  careca: new Path2D('M4-111C12-107 18-109 25-113 27-104 20-94 8-93 0-96 0-104 4-111Z'),
  tranca: new Path2D(
    'M-15-112C-24-136-8-150 8-147 18-145 22-136 19-130 8-136-2-128-5-114ZM-15-116C-26-108-30-92-26-78-32-70-28-58-22-50-14-60-18-72-14-80-10-94-12-106-15-116Z',
  ),
}
const OMBROS = new Path2D('M-62 6C-62-40-52-68-28-80-16-86 8-87 20-82 44-72 56-42 58 6Z')
const CANECA = new Path2D('M-9-24H9V0H-9ZM9-20C20-22 20-4 9-5V-9C14-9 14-16 9-16Z')
const ESPUMA = new Path2D('M-11-23C-13-29-7-31-5-28-3-33 4-32 5-28 10-31 13-26 11-23Z')

function gira(p: Ponto, a: number, l: number): Ponto {
  return [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]
}

function braco(g: CanvasRenderingContext2D, a: number, b: number, larg: number): Ponto {
  const ombro: Ponto = [34, -62]
  const cotovelo = gira(ombro, a, 36)
  const mao = gira(cotovelo, b, 34)
  fita(g, [ombro, gira(ombro, a, 18), cotovelo, gira(cotovelo, b, 17), mao], (u) => larg * (1 - u * 0.46))
  g.beginPath()
  g.arc(mao[0], mao[1], 6, 0, 7)
  g.fill()
  return mao
}

function alaude(g: CanvasRenderingContext2D, t: number, corda: string): void {
  const corpo = g.fillStyle
  g.save()
  g.translate(24, -30)
  g.rotate(-0.42)
  g.beginPath()
  g.moveTo(40, -5)
  g.bezierCurveTo(20, -20, -26, -34, -42, -8)
  g.bezierCurveTo(-50, 16, -20, 34, 40, 5)
  g.closePath()
  g.fill()
  g.fillRect(36, -4, 62, 8)
  g.save()
  g.translate(97, 0)
  g.rotate(-1.15)
  g.fillRect(-3, -5, 24, 9)
  g.restore()
  g.strokeStyle = corda
  g.lineWidth = 0.7
  g.beginPath()
  for (const y of [-2, 0, 2]) {
    g.moveTo(-18, y * 1.6)
    g.lineTo(96, y)
  }
  g.arc(-4, 0, 7.5, 0, 6.3)
  g.stroke()
  g.restore()
  g.fillStyle = corpo
  braco(g, 1.75 + Math.sin(t * 9) * 0.05, 0.06 + Math.sin(t * 9) * 0.22, 12)
}

/* ---------- O SALAO NO PE DA TELA ---------- */

export type Salao = { festa: number; bardo: Ponto }

export function salao(c: ContextoAmbiente, s: Salao) {
  let povo: Gente[] = []
  let medida = 0
  const fio = c.cor('gold2', 1)
  const corpo = c.cor(c.claro ? 'fg3' : 'bg', 1)
  const espuma = c.cor(c.claro ? 'bg3' : 'fg2', 1)
  const vela = luz(c, 'gold2', 1, 64)
  const nota = luz(c, 'gold2', 0.7, 48)
  const lampiao = lanterna(c)
  const soltas: { x: number; y: number; nasce: number; qual: number; vira: number }[] = []
  let proxima = 0

  function mede(w: number): void {
    if (Math.round(w) === medida) return
    medida = Math.round(w)
    const r = semente(77)
    const n = w < 700 ? 4 : 8
    povo = Array.from({ length: n }, (_, i) => {
      const meio = i < n / 2
      const u = (i % (n / 2)) / (n / 2)
      return {
        ...(TIPOS[i % TIPOS.length] as Freguesia),
        x: meio ? 0.045 + u * 0.36 : 0.62 + u * 0.38,
        k: 0.9 + r() * 0.2,
        lado: i % 2 ? -1 : 1,
        fase: r() * 6,
        bebe: r() * 9,
        ate: 0,
      }
    })
  }

  function pessoa(g: CanvasRenderingContext2D, p: Gente, t: number, cor: string): void {
    const ri = Math.max(0, Math.sin(t * 0.23 + p.fase * 2.1) - 0.72) * 3.4 + s.festa * 0.7
    const treme = Math.sin(t * 15 + p.fase) * 1.7 * ri
    const pende = Math.sin(t * (p.bardo ? 2.2 : 0.7) + p.fase) * (p.bardo ? 0.05 : 0.03)
    g.fillStyle = cor
    g.save()
    g.translate(0, treme)
    g.scale(p.larg, 1)
    g.fill(OMBROS)
    g.scale(1 / p.larg, 1)
    g.rotate(pende)
    g.translate(0, -80)
    g.rotate(Math.sin(t * 1.1 + p.fase) * 0.06 - ri * 0.1)
    g.translate(0, 80)
    g.fill(ROSTO)
    g.fill(ADORNO[p.cabeca])
    g.restore()
    if (p.bardo) {
      alaude(g, t, fio)
      return
    }
    if (!p.caneca) {
      braco(g, 1.1, -0.5 + Math.sin(t * 2.3 + p.fase) * 0.4 * Math.max(0.15, Math.sin(t * 0.4 + p.fase)), 12)
      return
    }
    const ciclo = (t + p.bebe) % 13
    const gole = entre(ciclo, 0, 1) * entre(ciclo, 3.4, 2.4)
    const ergue = Math.max(gole * 0.72, s.festa)
    const a = 1.15 - ergue * (s.festa > gole ? 2.2 : 1.1)
    const b = -0.35 - ergue * (s.festa > gole ? 1.05 : 1.7)
    const mao = braco(g, a, b, 12)
    g.save()
    g.translate(mao[0] + 4, mao[1] + 9)
    g.rotate(s.festa > gole ? Math.sin(t * 4 + p.fase) * 0.12 : -gole * 0.9)
    g.scale(1.15, 1.15)
    g.fill(CANECA)
    g.fillStyle = cor === corpo ? espuma : cor
    g.globalAlpha *= 0.75
    g.fill(ESPUMA)
    g.restore()
  }

  return (_dt: number, w: number, h: number, t: number): void => {
    if (w < innerWidth * 0.8 || h < 360) return
    mede(w)
    const { ctx } = c
    const alto = Math.max(104, Math.min(190, h * 0.18))
    const y = h + alto * 0.1
    const topo = 60
    if (w >= 760)
      for (const [i, u] of [0.07, 0.3, 0.7, 0.93].entries()) {
        const l = i % 3 ? 64 : 92
        ctx.save()
        ctx.translate(w * u, topo - 6)
        ctx.rotate(Math.sin(t * 0.8 + i * 1.7) * 0.05)
        ctx.globalAlpha = c.claro ? 0.7 : 0.95
        ctx.drawImage(lampiao, -32, 0, 64, l + 64)
        if (!c.claro) {
          ctx.globalCompositeOperation = 'lighter'
          const s2 = 200 + Math.sin(t * 6 + i) * 6 + Math.sin(t * 2.3 + i) * 8
          ctx.globalAlpha = 0.42
          ctx.drawImage(vela, -s2 / 2, l + 34 - s2 / 2, s2, s2)
        }
        ctx.restore()
      }
    for (const p of povo) {
      const k = (alto / 160) * p.k
      const pinta = (cor: string, dx: number, dy: number, a: number) => {
        ctx.save()
        ctx.translate(p.x * w + dx, y + dy)
        ctx.scale(k * p.lado, k)
        ctx.globalAlpha = a
        pessoa(ctx, p, t, cor)
        ctx.restore()
      }
      if (!c.claro) pinta(fio, p.x < 0.5 ? 1.4 : -1.4, -1.3, 0.34)
      pinta(corpo, 0, 0, c.claro ? 0.34 : 0.97)
      if (p.bardo) {
        s.bardo = [p.x * w + p.lado * 60 * k, y - 90 * k]
        if (t > proxima && soltas.length < 14) {
          proxima = t + sorte(0.45, 1.1)
          soltas.push({ x: s.bardo[0], y: s.bardo[1], nasce: t, qual: Math.floor(sorte(0, 3)), vira: sorte(-1, 1) })
        }
      }
    }
    for (let i = soltas.length - 1; i >= 0; i--) {
      const n = soltas[i] as (typeof soltas)[number]
      const u = (t - n.nasce) / 7
      if (u >= 1 || u < 0) {
        soltas.splice(i, 1)
        continue
      }
      const x = n.x + n.vira * 130 * u + Math.sin(u * 8 + n.vira * 4) * 20
      const yy = n.y - u * h * 0.46
      glifo(ctx, n.qual, x, yy, 1 + u * 0.25, ida(u, 0.1, 0.6) * (c.claro ? 0.6 : 0.85), fio, c.claro ? null : nota)
    }
  }
}

function lanterna(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(128, 312, (g) => {
    g.scale(2, 2)
    g.strokeStyle = c.cor(c.claro ? 'fg3' : 'line2', 1)
    g.lineWidth = 1.6
    g.setLineDash([4, 2.4])
    g.beginPath()
    g.moveTo(32, 0)
    g.lineTo(32, 100)
    g.stroke()
    g.setLineDash([])
    g.fillStyle = c.cor(c.claro ? 'fg3' : 'bg4', 1)
    g.fill(new Path2D('M32 97L46 110H18ZM16 109H48V113H16ZM18 144H46V149H18ZM24 149H40V153H24Z'))
    const v = g.createRadialGradient(32, 130, 1, 32, 130, 19)
    v.addColorStop(0, c.cor('fg', 1))
    v.addColorStop(0.3, c.cor('gold2', 1))
    v.addColorStop(1, c.cor('blood', 0.55))
    g.fillStyle = v
    g.fillRect(20, 113, 24, 31)
    g.strokeStyle = c.cor('bg', 0.9)
    g.lineWidth = 1.8
    g.strokeRect(20, 113, 24, 31)
    g.beginPath()
    g.moveTo(28, 113)
    g.lineTo(28, 144)
    g.moveTo(36, 113)
    g.lineTo(36, 144)
    g.stroke()
  })
}

/* ---------- NOTAS ---------- */

const NOTAS = [
  new Path2D('M-3 8C-8 7-11 11-9 14-7 17-1 16 1 11L1-9C5-6 9-5 9 1 13-7 5-11 1-17H-1V8Z'),
  new Path2D('M-9 9C-14 8-17 12-15 15-13 18-7 17-5 12V-7L9-11V5C4 4 1 8 3 11 5 14 11 13 13 8V-19L-9-12.500Z'),
  new Path2D('M-2 9C-7 8-10 12-8 15-6 18 0 17 2 12V-17H0V9Z'),
]

function glifo(
  g: CanvasRenderingContext2D,
  qual: number,
  x: number,
  y: number,
  k: number,
  a: number,
  cor: string,
  brilho: HTMLCanvasElement | null,
): void {
  g.save()
  g.translate(x, y)
  if (brilho) {
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = a * 0.45
    g.drawImage(brilho, -26 * k, -26 * k, 52 * k, 52 * k)
    g.globalCompositeOperation = 'source-over'
  }
  g.rotate(0.14)
  g.scale(k, k)
  g.globalAlpha = a
  g.fillStyle = cor
  g.fill(NOTAS[qual] ?? (NOTAS[0] as Path2D))
  g.restore()
}

/* ---------- O CANECO DO BRINDE ---------- */

function caneco(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(420, 460, (g) => {
    g.scale(2, 2)
    g.lineCap = 'round'
    const madeira = (x0: number, x1: number) => {
      const v = g.createLinearGradient(x0, 0, x1, 0)
      v.addColorStop(0, c.cor('bg', 1))
      v.addColorStop(0.2, c.cor('blood', 0.75))
      v.addColorStop(0.42, c.cor('blood2', 0.85))
      v.addColorStop(0.62, c.cor('blood', 0.7))
      v.addColorStop(1, c.cor('bg', 1))
      return v
    }
    g.strokeStyle = c.cor('bg', 1)
    g.lineWidth = 17
    const alca = new Path2D('M142 92C190 84 196 186 140 182')
    g.stroke(alca)
    g.strokeStyle = c.cor('blood', 0.8)
    g.lineWidth = 11
    g.stroke(alca)
    g.strokeStyle = c.cor('gold2', 0.35)
    g.lineWidth = 2
    g.stroke(new Path2D('M144 88C186 82 192 180 144 180'))
    const corpo = new Path2D('M42 62H146L152 206C152 220 36 220 36 206Z')
    g.fillStyle = c.cor('bg', 1)
    g.fill(corpo)
    g.fillStyle = madeira(34, 154)
    g.fill(corpo)
    g.save()
    g.clip(corpo)
    for (let i = 0; i <= 7; i++) {
      const x = 94 + Math.sin(((i - 3.5) / 3.5) * 1.35) * 59
      g.strokeStyle = c.cor('bg', 0.62)
      g.lineWidth = 1.6
      g.beginPath()
      g.moveTo(x, 58)
      g.lineTo(94 + (x - 94) * 1.09, 220)
      g.stroke()
      g.strokeStyle = c.cor('gold2', 0.1)
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(x + 1.8, 58)
      g.lineTo(95.8 + (x - 94) * 1.09, 220)
      g.stroke()
    }
    for (const y of [82, 186]) {
      const v = g.createLinearGradient(34, 0, 154, 0)
      v.addColorStop(0, c.cor('bg', 1))
      v.addColorStop(0.32, c.cor('fg3', 1))
      v.addColorStop(0.44, c.cor('fg', 0.95))
      v.addColorStop(0.6, c.cor('fg3', 0.9))
      v.addColorStop(1, c.cor('bg', 1))
      g.fillStyle = v
      g.beginPath()
      g.moveTo(30, y)
      g.quadraticCurveTo(94, y + 13, 160, y)
      g.lineTo(160, y + 15)
      g.quadraticCurveTo(94, y + 28, 30, y + 15)
      g.fill()
      g.fillStyle = c.cor('bg', 0.8)
      for (const x of [52, 94, 136]) {
        g.beginPath()
        g.arc(x, y + 7 + (1 - Math.abs(x - 94) / 64) * 6.5, 2.4, 0, 7)
        g.fill()
      }
    }
    g.restore()
    const nuvem: [number, number, number][] = [
      [44, 58, 14],
      [62, 49, 17],
      [84, 44, 19],
      [106, 46, 18],
      [128, 51, 16],
      [146, 60, 12],
      [52, 66, 13],
      [94, 58, 20],
      [120, 63, 15],
      [70, 62, 16],
      [47, 80, 8],
      [49, 92, 5],
    ]
    for (const [x, y, r] of nuvem) {
      const v = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r)
      v.addColorStop(0, c.cor('fg', 1))
      v.addColorStop(0.65, c.cor('fg2', 1))
      v.addColorStop(1, c.cor('fg3', 0.92))
      g.fillStyle = v
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
  })
}

/* ---------- O QUE ACONTECE NO SALAO ---------- */

type Gota = { x: number; y: number; vx: number; vy: number; r: number }

export function acontece(c: ContextoAmbiente, s: Salao) {
  const caneca = caneco(c)
  const brilho = luz(c, 'gold2', 1, 128)
  const espuma = luz(c, 'fg', 1, 32)
  const cor = c.cor('gold2', 1)
  const notas = luz(c, 'gold2', 0.7, 48)
  let gotas: Gota[] = []
  let bateu = false

  const tim = (em: number, vol: number) => ({
    em,
    vol,
    faz: (k: { nota: (f: number, i: number, d: number, v: number, t?: OscillatorType) => void }, x: number) => {
      k.nota(1900 + x * 500, 0, 0.35, 0.5, 'sine')
      k.nota(2870 + x * 700, 0.01, 0.25, 0.3, 'sine')
      k.nota(240, 0, 0.09, 0.6, 'triangle')
    },
  })

  return passagem(
    c,
    {
      dura: 7,
      comeca() {
        gotas = []
        bateu = false
      },
      som: tim(0.31, 0.16),
      desenha({ ctx, w, h, dt, p, sorteio }) {
        const T = Math.max(150, Math.min(260, h * 0.27))
        const x = w * (0.16 + sorteio * 0.68)
        const y = h * 0.76
        const chega = entre(p, 0, 0.31) ** 1.6
        const vai = entre(p, 0.42, 0.62)
        const bate = p > 0.31 ? Math.exp(-(p - 0.31) * 26) * Math.sin((p - 0.31) * 95) * 0.05 : 0
        s.festa = Math.max(s.festa, ida(p, 0.16, 0.5, 0.9))
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = (c.claro ? 0 : 0.5) * ida(p, 0.25, 0.4, 0.8)
        ctx.drawImage(brilho, x - T * 1.5, y - T * 1.5, T * 3, T * 3)
        ctx.globalCompositeOperation = 'source-over'
        for (const l of [-1, 1]) {
          ctx.save()
          ctx.translate(x + l * (T * 0.33 + (1 - chega) * T * 1.5), y + (1 - chega) * T * 1.5 + vai * T * 1.9)
          ctx.scale(l, 1)
          ctx.rotate(-0.04 - chega * 0.2 + bate + vai * 0.3)
          ctx.globalAlpha = entre(p, 0, 0.08)
          ctx.drawImage(caneca, -T * 0.42, -T * 0.55, T * 0.94, T * 1.03)
          ctx.restore()
        }
        if (!bateu && p > 0.31) {
          bateu = true
          gotas = Array.from({ length: 46 }, () => ({
            x: x + sorte(-26, 26),
            y: y - T * 0.42,
            vx: sorte(-240, 240),
            vy: sorte(-480, -120),
            r: sorte(3, 13),
          }))
        }
        const f = entre(p, 0.72, 0.4)
        for (const g of gotas) {
          g.vy += 760 * dt
          g.x += g.vx * dt
          g.y += g.vy * dt
          ctx.globalAlpha = f * 0.95
          ctx.drawImage(espuma, g.x - g.r, g.y - g.r, g.r * 2, g.r * 2)
        }
        if (bateu) {
          ctx.globalCompositeOperation = 'lighter'
          ctx.globalAlpha = Math.exp(-(p - 0.31) * 18)
          ctx.drawImage(brilho, x - T * 0.7, y - T * 1.05, T * 1.4, T * 1.4)
        }
      },
    },
    {
      dura: 13,
      som: [0.02, 0.2, 0.4, 0.6].map((em, n) => ({
        em,
        vol: 0.1,
        faz: (k) => {
          const base = [293.7, 349.2, 392, 440, 523.3, 587.3]
          for (let i = 0; i < 6; i++) k.nota(base[(i * 2 + n * 3) % 6] ?? 440, i * 0.24, 0.7, 0.34, 'triangle')
        },
      })),
      desenha({ ctx, w, h, t, p }) {
        const f = ida(p, 0.1, 0.72)
        const [bx, by] = s.bardo
        const vira = bx > w / 2 ? -1 : 1
        const alcance = w * 0.95
        const onda = (u: number, i: number): Ponto => {
          const abre = 5 + u * 15
          return [
            bx + vira * u * alcance,
            by - u * h * 0.42 + Math.sin(u * 7 - t * 1.1) * (12 + u * 62) + (i - 2) * abre,
          ]
        }
        const cabeca = entre(p, 0, 0.42)
        const cauda = entre(p, 0.55, 1)
        ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
        ctx.strokeStyle = cor
        for (let i = 0; i < 5; i++) {
          ctx.lineWidth = 1.3
          for (let j = Math.floor(cauda * 60); j < cabeca * 60; j++) {
            const a = onda(j / 60, i)
            const b = onda((j + 1) / 60, i)
            ctx.globalAlpha = f * (c.claro ? 0.5 : 0.36) * entre(j / 60, 0, 0.1) * entre(j / 60, 1, 0.8)
            ctx.beginPath()
            ctx.moveTo(a[0], a[1])
            ctx.lineTo(b[0], b[1])
            ctx.stroke()
          }
        }
        ctx.globalCompositeOperation = 'source-over'
        for (let n = 0; n < 17; n++) {
          const u = ((n / 17 + t * 0.055) % 1) * 0.98
          if (u > cabeca || u < cauda) continue
          const [x, y] = onda(u, (n * 3) % 5)
          glifo(ctx, n % 3, x, y, 1.05 + u * 0.9, f * entre(u, 0, 0.1) * entre(u, 1, 0.85), cor, c.claro ? null : notas)
        }
      },
    },
    {
      dura: 6.5,
      som: [tim(0.2, 0.11), tim(0.27, 0.1), tim(0.36, 0.09)],
      desenha({ ctx, w, h, t, p }) {
        s.festa = Math.max(s.festa, ida(p, 0.16, 0.72))
        if (c.claro) return
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = ida(p, 0.2, 0.6) * (0.34 + Math.sin(t * 9) * 0.05)
        ctx.drawImage(brilho, -w * 0.1, h * 0.52, w * 1.2, h * 0.9)
      },
    },
  )
}

export function taverna(c: ContextoAmbiente) {
  const s: Salao = { festa: 0, bardo: [0, 0] }
  const fundo = salao(c, s)
  const passa = acontece(c, s)
  return (dt: number, w: number, h: number, t: number): void => {
    s.festa = Math.max(0, s.festa - dt * 1.6)
    fundo(dt, w, h, t)
    c.ctx.globalAlpha = 1
    passa(dt, w, h, t)
  }
}
