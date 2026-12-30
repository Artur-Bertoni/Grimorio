import { semente, type Ponto } from '@/immersion/kit/figures'
import { luz, nevoa, sorte, tela } from '@/immersion/kit/paint'
import { entre, ida, passagem, type Passagem } from '@/immersion/kit/passage'
import type { ContextoAmbiente, Sintetizador, TokenCor } from '@/immersion/types'

/* ---------- O GRANDE FINAL DOS FOGOS ---------- */

type Tipo = 'peonia' | 'salgueiro' | 'anel' | 'palmeira' | 'crepita'
type Fogo = {
  em: number
  x: number
  y: number
  r: number
  tipo: Tipo
  cor: TokenCor
  cor2: TokenCor
  raios: { a: number; v: number; f: number }[]
  gira: number
}

const CORES: readonly (readonly [TokenCor, TokenCor])[] = [
  ['gold2', 'fg'],
  ['blood2', 'gold2'],
  ['ok', 'fg'],
  ['warn', 'blood2'],
  ['blood2', 'ok'],
  ['ok', 'warn'],
  ['fg', 'blood2'],
]
const CAUDA: Partial<Record<Fogo['tipo'], number>> = { palmeira: 0.5, salgueiro: 0.62 }
const VIDA: Record<Tipo, number> = { peonia: 2.3, salgueiro: 3.9, anel: 2.2, palmeira: 2.7, crepita: 2.8 }
const RAIOS: Record<Tipo, number> = { peonia: 78, salgueiro: 58, anel: 46, palmeira: 15, crepita: 62 }
const SOBE = 1.05
const DURA = 19
const HORAS = [
  0.6, 1.2, 1.9, 2.3, 3, 3.4, 4, 4.5, 4.9, 5.4, 6.1, 6.6, 7.4, 8, 8.5, 9.1, 9.5, 10, 10.4, 10.8, 11.2, 11.5, 11.9, 12.2,
  12.5, 12.8, 13, 13.3, 13.5, 13.8, 14, 14.2, 14.5,
]

const estouro = (s: Sintetizador, k: number) => {
  s.nota(78 - k * 14, 0, 0.7, 0.6, 'sine', 38)
  s.chiado(0, 0.35, 0.5, 420 + k * 260, 'lowpass')
  for (let i = 0; i < 7; i++) s.chiado(0.4 + i * 0.09 + k * 0.03, 0.03, 0.28 - i * 0.03, 3200 + k * 1500, 'bandpass', 4)
}

function final(c: ContextoAmbiente): Passagem {
  const clarao = nevoa(c, 'fg')
  const halos = new Map<TokenCor, HTMLCanvasElement>()
  const halo = (cor: TokenCor) => {
    const pronto = halos.get(cor) ?? nevoa(c, cor)
    halos.set(cor, pronto)
    return pronto
  }
  const junto = c.claro ? 'source-over' : 'lighter'
  let fogos: Fogo[] = []

  function comeca(): void {
    const tipos: Tipo[] = ['peonia', 'crepita', 'anel', 'salgueiro', 'palmeira']
    fogos = HORAS.map((em, i) => {
      const tipo = i > 28 ? 'salgueiro' : (tipos[(i * 3 + (i % 2)) % 5] as Tipo)
      const par = CORES[i % CORES.length] ?? CORES[0]
      const [cor, cor2] =
        tipo === 'salgueiro' && i < 28 ? (['gold2', 'warn'] as const) : (par as readonly [TokenCor, TokenCor])
      return {
        em,
        x: 0.08 + ((i * 0.6180339 + sorte(0, 0.08)) % 0.84),
        y: sorte(0.14, 0.44),
        r: sorte(0.17, 0.3) * (tipo === 'salgueiro' ? 1.25 : 1),
        tipo,
        cor,
        cor2,
        gira: sorte(-0.6, 0.6),
        raios: Array.from({ length: RAIOS[tipo] }, (_, j) => ({
          a: tipo === 'anel' || tipo === 'palmeira' ? (j / RAIOS[tipo]) * 6.283 : sorte(0, 6.283),
          v: tipo === 'anel' ? 1 : tipo === 'palmeira' ? sorte(0.82, 1) : Math.sqrt(sorte(0.05, 1)), // NOSONAR
          f: sorte(0, 6.28),
        })),
      }
    })
  }

  function abre(ctx: CanvasRenderingContext2D, o: Fogo, s: number, w: number, h: number, t: number): void {
    const vida = VIDA[o.tipo]
    const R = o.r * Math.min(h, w * 0.75)
    const [cx, cy] = [o.x * w, o.y * h]
    const [freio, cede] = o.tipo === 'salgueiro' ? [1.5, 0.085] : [2.7, 0.06]
    const peso = cede * h
    const cauda = CAUDA[o.tipo] ?? 0.17
    const some = Math.max(0, 1 - s / vida) ** 1.35
    const achata = o.tipo === 'anel' ? 0.42 : 1
    const onde = (r: Fogo['raios'][number], q: number): Ponto => {
      const d = R * r.v * (1 - Math.exp(-freio * q))
      const [sx, sy] = [Math.cos(r.a) * d, Math.sin(r.a) * d * achata]
      const [ca, sa] = [Math.cos(o.gira), Math.sin(o.gira)]
      return [cx + sx * ca - sy * sa, cy + sx * sa + sy * ca + peso * (q - (1 - Math.exp(-1.7 * q)) / 1.7)]
    }
    const bate = Math.exp(-s * 5)
    ctx.globalAlpha = Math.min(1, bate * (c.claro ? 0.35 : 0.5) + some * 0.12)
    ctx.drawImage(halo(o.cor), cx - R * 2.1, cy - R * 2.1, R * 4.2, R * 4.2)
    ctx.globalAlpha = bate * 0.9
    ctx.drawImage(c.claro ? halo(o.cor2) : clarao, cx - R * 0.34, cy - R * 0.34, R * 0.68, R * 0.68)
    ctx.lineCap = 'round'
    const passa = (cor: TokenCor, larg: number, a: number, quais: (r: Fogo['raios'][number]) => boolean) => {
      ctx.strokeStyle = c.cor(cor, 1)
      ctx.lineWidth = larg
      ctx.globalAlpha = Math.min(1, a)
      ctx.beginPath()
      for (const r of o.raios) {
        if (!quais(r)) continue
        const de = Math.max(0, s - cauda * Math.min(1, s * 2.4))
        const [x0, y0] = onde(r, de)
        const [x1, y1] = onde(r, s)
        ctx.moveTo(x0, y0)
        if (cauda > 0.4) {
          const [xm, ym] = onde(r, (de + s) / 2)
          ctx.quadraticCurveTo(xm, ym, x1, y1)
        } else ctx.lineTo(x1, y1)
      }
      ctx.stroke()
    }
    const g = o.tipo === 'palmeira' ? 1.9 : 1
    const fora = (r: Fogo['raios'][number]) => o.tipo !== 'peonia' || r.v > 0.6
    passa(o.cor, 5.2 * g, some * 0.2, fora)
    passa(o.cor, 2.3 * g, some * 1.1, fora)
    if (o.tipo === 'peonia') {
      passa(o.cor2, 4.4, some * 0.2, (r) => r.v <= 0.6)
      passa(o.cor2, 1.7, some * 0.95, (r) => r.v <= 0.6)
    }
    ctx.fillStyle = c.cor(c.claro ? o.cor : 'fg', 1)
    const estrala = o.tipo === 'crepita' ? entre(s, 0.7, 1.3) : 0
    ctx.globalAlpha = Math.min(1, some * 1.5)
    ctx.beginPath()
    for (const r of o.raios) {
      if (estrala && Math.sin(t * 31 + r.f * 9) < estrala * 0.5) continue
      const [x, y] = onde(r, s)
      const q = (o.tipo === 'palmeira' ? 2.1 : 1.15) + estrala * (0.8 + Math.sin(t * 24 + r.f) * 0.8)
      ctx.moveTo(x + q, y)
      ctx.arc(x, y, q, 0, 6.283)
    }
    ctx.fill()
  }

  return {
    dura: DURA,
    comeca,
    som: HORAS.filter((_, i) => i < 8 || i % 2 === 0).map((em, i) => ({
      em: (em + SOBE) / DURA,
      vol: 0.05 + (i % 3) * 0.018,
      faz: estouro,
    })),
    desenha({ ctx, w, h, t, p }) {
      const agora = p * DURA
      ctx.globalCompositeOperation = junto
      let brilha = 0
      for (const o of fogos) {
        const s = agora - o.em - SOBE
        if (s < -SOBE || s > VIDA[o.tipo]) continue
        if (s < 0) {
          const u = 1 + s / SOBE
          const y = (q: number) => h * (1.02 - (1.02 - o.y) * (1 - (1 - q) ** 2))
          const x = (q: number) => w * o.x + Math.sin(q * 8 + o.gira * 5) * 3 - (1 - q) * o.gira * 60
          const g = ctx.createLinearGradient(0, y(Math.max(0, u - 0.16)), 0, y(u))
          g.addColorStop(0, c.cor('gold2', 0))
          g.addColorStop(1, c.cor('gold2', 0.9))
          ctx.strokeStyle = g
          ctx.globalAlpha = 1 - u * 0.5
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(x(Math.max(0, u - 0.16)), y(Math.max(0, u - 0.16)))
          ctx.lineTo(x(u), y(u))
          ctx.stroke()
          continue
        }
        brilha += Math.exp(-s * 3.2) * o.r
        abre(ctx, o, s, w, h, t)
      }
      ctx.globalAlpha = Math.min(0.5, brilha * 0.9) * (c.claro ? 0.4 : 1)
      ctx.drawImage(halo('gold2'), -w * 0.1, h * 0.78, w * 1.2, h * 0.5)
      ctx.globalCompositeOperation = 'source-over'
    },
  }
}

/* ---------- LANTERNAS DE PAPEL SUBINDO ---------- */

function lanterna(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(120, 150, (g) => {
    const corpo = new Path2D('M24 40C26 22 42 12 60 12S94 22 96 40L86 122C84 130 74 134 60 134S36 130 34 122Z')
    const v = g.createLinearGradient(0, 12, 0, 134)
    v.addColorStop(0, c.cor('blood', 0.95))
    v.addColorStop(0.42, c.cor('blood2', 0.95))
    v.addColorStop(0.8, c.cor('gold2', 1))
    v.addColorStop(1, c.cor('gold', 1))
    g.fillStyle = v
    g.fill(corpo)
    g.save()
    g.clip(corpo)
    const n = g.createRadialGradient(60, 118, 4, 60, 108, 74)
    n.addColorStop(0, c.cor(c.claro ? 'bg' : 'fg', 0.95))
    n.addColorStop(0.35, c.cor('gold2', 0.6))
    n.addColorStop(1, c.cor('gold2', 0))
    g.fillStyle = n
    g.fillRect(0, 0, 120, 150)
    g.strokeStyle = c.cor('blood', 0.4)
    g.lineWidth = 1.3
    for (const dx of [-26, -10, 10, 26]) {
      g.beginPath()
      g.moveTo(60 + dx * 0.5, 10)
      g.quadraticCurveTo(60 + dx * 1.5, 50, 60 + dx * 0.95, 136)
      g.stroke()
    }
    const l = g.createLinearGradient(20, 0, 100, 0)
    l.addColorStop(0, c.cor('blood-dim', 0.55))
    l.addColorStop(0.3, c.cor('blood-dim', 0))
    l.addColorStop(0.75, c.cor('blood-dim', 0))
    l.addColorStop(1, c.cor('blood-dim', 0.65))
    g.fillStyle = l
    g.fillRect(0, 0, 120, 150)
    g.restore()
    g.strokeStyle = c.cor('blood-dim', 0.9)
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(60, 126, 25, 7, 0, 0.1, Math.PI - 0.1)
    g.stroke()
  })
}

function lanternas(c: ContextoAmbiente): Passagem {
  const img = lanterna(c)
  const calor = luz(c, 'gold2', 0.24, 128)
  const r = semente(2027)
  const voo = Array.from({ length: 24 }, () => ({
    x: r(),
    em: r() * 0.42,
    k: 0.16 + r() * r() * 0.62,
    f: r() * 6,
    v: 0.9 + r() * 0.35,
  })).sort((a, b) => a.k - b.k)
  return {
    dura: 30,
    som: { em: 0.04, vol: 0.05, faz: (s) => s.acorde([392, 523, 659, 784], 0, 4, 0.4, 'sine', 0.5) },
    desenha({ ctx, w, h, t, p }) {
      const k0 = Math.max(0.8, Math.min(1.6, h / 780))
      for (const o of voo) {
        const u = (p - o.em) / (0.56 / o.v)
        if (u <= 0 || u >= 1) continue
        const k = o.k * k0
        const x = w * (0.04 + o.x * 0.92) + Math.sin(t * 0.32 + o.f) * 34 + u * w * 0.05
        const y = h * (1.04 - u * 1.2)
        const a = entre(u, 0, 0.06) * entre(u, 1, 0.8) * (0.55 + o.k * 0.8)
        const chama = 0.86 + 0.14 * Math.sin(t * 7 + o.f * 3)
        ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
        ctx.globalAlpha = Math.min(1, a) * chama * (c.claro ? 0.35 : 0.6)
        const s = 330 * k
        ctx.drawImage(calor, x - s / 2, y - s * 0.44, s, s)
        ctx.globalCompositeOperation = 'source-over'
        ctx.save()
        ctx.globalAlpha = Math.min(1, a)
        ctx.translate(x, y)
        ctx.rotate(Math.sin(t * 0.6 + o.f) * 0.09)
        ctx.scale(k, k)
        ctx.drawImage(img, -60, -75)
        ctx.restore()
      }
    },
  }
}

/* ---------- BORBULHAS DE ESPUMANTE E SERPENTINA ---------- */

function bolha(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(64, 64, (g) => {
    const v = g.createRadialGradient(32, 32, 14, 32, 32, 29)
    v.addColorStop(0, c.cor('gold2', 0.04))
    v.addColorStop(0.82, c.cor('gold2', 0.26))
    v.addColorStop(1, c.cor(c.claro ? 'gold' : 'fg', 0.85))
    g.fillStyle = v
    g.beginPath()
    g.arc(32, 32, 29, 0, 6.283)
    g.fill()
    g.fillStyle = c.cor(c.claro ? 'bg' : 'fg', 0.9)
    g.beginPath()
    g.ellipse(22, 20, 6, 3.4, -0.7, 0, 6.283)
    g.fill()
    g.globalAlpha = 0.5
    g.beginPath()
    g.ellipse(43, 45, 3.2, 1.8, -0.7, 0, 6.283)
    g.fill()
  })
}

type Fita = { x: number; f: number; cor: TokenCor }

function serpentina(
  c: ContextoAmbiente,
  ctx: CanvasRenderingContext2D,
  o: Fita,
  u: number,
  w: number,
  h: number,
  t: number,
): void {
  const topo = -h * 0.35 + u * h * 1.35
  const x = o.x * w
  const pts: Ponto[] = Array.from({ length: 26 }, (_, i) => [
    x + Math.sin(i * 0.72 + t * 1.6 + o.f) * (15 + i * 0.5) + Math.sin(t * 0.7 + o.f) * 30,
    topo + i * h * 0.0125,
  ])
  for (let i = 0; i < 25; i++) {
    const angulo = i * 0.72 + t * 1.6 + o.f
    const vira = Math.cos(angulo)
    const [ax, ay] = pts[i] as Ponto
    const [bx, by] = pts[i + 1] as Ponto
    const la = 1.2 + Math.abs(vira) * 4.4
    const lb = 1.2 + Math.abs(Math.cos(angulo + 0.72)) * 4.4
    ctx.fillStyle = c.cor(vira > 0 ? o.cor : 'fg3', 1)
    ctx.globalAlpha = entre(u, 0, 0.08) * entre(u, 1, 0.86) * (vira > 0 ? 0.85 : 0.5)
    ctx.beginPath()
    ctx.moveTo(ax, ay - la)
    ctx.lineTo(bx, by - lb)
    ctx.lineTo(bx, by + lb + 0.6)
    ctx.lineTo(ax, ay + la)
    ctx.fill()
  }
}

function brinde(c: ContextoAmbiente): Passagem {
  const img = bolha(c)
  const r = semente(3112)
  const bolhas = Array.from({ length: 90 }, () => ({
    x: r(),
    em: r() * 0.62,
    s: 5 + r() * r() * 30,
    f: r() * 6,
    v: 0.8 + r() * 0.6,
  }))
  const fitas = Array.from({ length: 7 }, (_, i) => ({
    x: 0.08 + (i / 6) * 0.84,
    em: 0.05 + r() * 0.24,
    f: r() * 6,
    cor: (['blood2', 'gold2', 'ok', 'warn'] as const)[i % 4] ?? 'gold2',
  }))
  return {
    dura: 15,
    som: [
      {
        em: 0.02,
        vol: 0.09,
        faz: (s) => {
          s.nota(320, 0, 0.09, 0.7, 'sine', 900)
          s.chiado(0.02, 1.6, 0.3, 5200, 'highpass')
        },
      },
      { em: 0.1, vol: 0.05, faz: (s) => s.acorde([2093, 2637, 3136], 0, 1.1, 0.4, 'sine', 0.03) },
    ],
    desenha({ ctx, w, h, t, p }) {
      for (const o of fitas) {
        const u = (p - o.em) / 0.66
        if (u <= 0 || u >= 1) continue
        serpentina(c, ctx, o, u, w, h, t)
      }
      ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
      for (const o of bolhas) {
        const u = (p - o.em) / (0.38 / o.v)
        if (u <= 0 || u >= 1) continue
        const s = o.s * (0.6 + u * 0.5)
        ctx.globalAlpha = ida(u, 0.08, 0.88) * (c.claro ? 0.8 : 0.72)
        ctx.drawImage(
          img,
          o.x * w + Math.sin(t * 2.4 + o.f) * (4 + o.s * 0.3) - s / 2,
          h * (1.03 - u * u * 0.4 - u * 0.75) - s / 2,
          s,
          s,
        )
      }
      ctx.globalCompositeOperation = 'source-over'
    },
  }
}

export const virada = (c: ContextoAmbiente) => passagem(c, final(c), lanternas(c), brinde(c))
