import { semente } from '@/immersion/kit/figures'
import { assenta, duna, presenca } from '@/immersion/kit/ground'
import { clarao, luz, tela, type Quadro } from '@/immersion/kit/paint'
import { retrato, type Escultura } from '@/immersion/kit/sculpt'
import type { ContextoAmbiente } from '@/immersion/types'
import { BOLA, BONECO, DOCES, PINHEIRO, PRESENTE } from './sculpture'

/* ---------- O CHAO DE NEVE ---------- */

function tomDaNeve(c: ContextoAmbiente, v: CanvasGradient, brilho: number): void {
  if (c.claro) {
    v.addColorStop(0, c.cor('bg', 1))
    v.addColorStop(0.5, c.cor('bg3', 0.9))
    v.addColorStop(1, c.cor('bg4', 0.95))
  } else {
    v.addColorStop(0, c.cor('fg', 0.8 * brilho))
    v.addColorStop(0.3, c.cor('fg', 0.5 * brilho))
    v.addColorStop(0.62, c.cor('fg', 0.24 * brilho))
    v.addColorStop(1, c.cor('fg', 0.13 * brilho))
  }
}

function monte(
  c: ContextoAmbiente,
  w: number,
  alto: number,
  o: { base: number; onda: number; f: number; luz: number },
): HTMLCanvasElement {
  return tela(w * c.dpr, alto * c.dpr, (g) => {
    g.scale(c.dpr, c.dpr)
    const y = (x: number) => o.base + duna(x, o.f, 1) * o.onda
    const contorno = () => {
      g.beginPath()
      g.moveTo(-4, alto)
      for (let x = -4; x <= w + 6; x += 6) g.lineTo(x, y(x))
      g.lineTo(w + 6, alto)
      g.closePath()
    }
    contorno()
    g.fillStyle = c.cor(c.claro ? 'bg' : 'bg2', 1)
    g.fill()
    const topo = o.base - o.onda
    const v = g.createLinearGradient(0, topo, 0, alto)
    tomDaNeve(c, v, o.luz)
    g.fillStyle = v
    g.fill()
    g.save()
    contorno()
    g.clip()
    const r = semente(77 + Math.round(o.f * 100))
    for (let i = 0; i < w / 26; i++) {
      const x = r() * w
      const yy = y(x) + 8 + r() * (alto - o.base)
      const l = 40 + r() * 150
      const s = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      s.addColorStop(0, c.cor(i % 3 ? 'bg' : 'fg', i % 3 ? 0.09 : 0.1))
      s.addColorStop(1, c.cor(i % 3 ? 'bg' : 'fg', 0))
      g.save()
      g.translate(x, yy)
      g.scale(l, 6 + r() * 12)
      g.fillStyle = s
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    for (let i = 0; i < w / 7; i++) {
      const x = r() * w
      g.fillStyle = c.cor(c.claro ? 'fg3' : 'fg', 0.12 + r() * 0.4)
      const t = 0.5 + r() * 0.9
      g.fillRect(x, y(x) + 2 + r() * r() * (alto - o.base), t, t)
    }
    g.restore()
    g.beginPath()
    for (let x = -4; x <= w + 6; x += 6) g.lineTo(x, y(x) + 0.8)
    g.strokeStyle = c.cor(c.claro ? 'line2' : 'fg', c.claro ? 0.7 : 0.7 * o.luz)
    g.lineWidth = 1.6
    g.stroke()
  })
}

function montinho(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(240, 60, (g) => {
    g.beginPath()
    g.moveTo(0, 60)
    g.bezierCurveTo(30, 40, 46, 22, 86, 18)
    g.bezierCurveTo(120, 6, 160, 12, 184, 28)
    g.bezierCurveTo(206, 36, 220, 50, 240, 60)
    g.closePath()
    g.fillStyle = c.cor(c.claro ? 'bg' : 'bg2', 1)
    g.fill()
    const v = g.createLinearGradient(0, 8, 0, 60)
    v.addColorStop(0, c.cor(c.claro ? 'bg' : 'fg', c.claro ? 1 : 0.86))
    v.addColorStop(1, c.cor(c.claro ? 'bg4' : 'fg', c.claro ? 0.7 : 0.4))
    g.fillStyle = v
    g.fill()
    g.globalCompositeOperation = 'destination-in'
    const s = g.createLinearGradient(0, 24, 0, 60)
    s.addColorStop(0, c.cor('fg', 1))
    s.addColorStop(1, c.cor('fg', 0))
    g.fillStyle = s
    g.fillRect(0, 0, 240, 60)
  })
}

/* ---------- AS FIGURAS NA NEVE ---------- */

type NaNeve = { x: number; y: number; lado: number; alfa: number }
type Coisa = { e: Escultura; x: number; pe: number; lado: number; k: number; espelha?: boolean }

const FUNDO = { base: 46, onda: 22, f: 1.4, luz: 0.62 }
const FRENTE = { base: 74, onda: 15, f: 4.2, luz: 1 }

export const alturaDoChao = (h: number) => Math.max(96, Math.min(190, h * 0.19))
export const cristaDoFundo = (x: number, h: number) =>
  h - alturaDoChao(h) + FUNDO.base + duna(x, FUNDO.f, 1) * FUNDO.onda

const tamanho = (w: number, h: number): number =>
  w >= 760 ? Math.max(250, Math.min(520, h * 0.52)) : Math.min(h * 0.34, w * 0.6)

function coisas(w: number, h: number): Coisa[] {
  const largo = w >= 760
  const T = tamanho(w, h)
  const dir = w - T * (largo ? 0.4 : 0.36)
  const l: Coisa[] = [
    { e: PRESENTE, x: dir - T * 0.4, pe: 22, lado: T * 0.34, k: 0.115 },
    { e: PRESENTE, x: dir - T * 0.17, pe: 31, lado: T * 0.25, k: 0.115, espelha: true },
    { e: BONECO, x: largo ? T * 0.27 : T * 0.32, pe: 26, lado: T * (largo ? 0.52 : 0.62), k: 1 },
  ]
  if (largo) l.push({ e: DOCES, x: T * 0.64, pe: 24, lado: T * 0.32, k: 1 })
  return l
}

const LARGURA = new Map([
  [DOCES, 1.25],
  [BONECO, 1],
])

export function paisagem(c: ContextoAmbiente, meio?: (q: Quadro) => void) {
  const calor = luz(c, 'gold2', 0.1, 128)
  const pes = assenta(c, {
    sombra: c.claro ? 'fg' : 'bg',
    ar: 'bg4',
    chao: c.claro ? 'bg' : 'fg',
    ceu: 'ok',
    forca: c.claro ? 0.26 : 0.8,
  })
  const monticulo = montinho(c)
  const cede = presenca()
  const faisca = luz(c, 'fg', 1, 32)
  let medida = ''
  let atras: HTMLCanvasElement | null = null
  let perto: HTMLCanvasElement | null = null

  const visto = (id: string, o: Coisa, y: number, { t, dt }: Quadro): number =>
    cede(id, { x: o.x - o.lado * 0.36, y: y - o.lado * 0.94, w: o.lado * 0.72, h: o.lado * 0.86 }, t, dt)

  const troca = (ctx: CanvasRenderingContext2D, onde: NaNeve, viva: number, t: number): void => {
    for (const [quando, fase] of [
      [1.05, 0],
      [2.1, 2.1],
    ] as const) {
      const outra = retrato(c, PINHEIRO, onde.lado * c.dpr, 1, quando)
      if (outra) pes.figura(ctx, outra, { ...onde, alfa: viva * (0.5 + 0.5 * Math.sin(t * 1.7 + fase)) })
    }
  }

  const naCena = (q: Quadro, id: string, o: Coisa, y: number, viva: number, terreno: () => void): void => {
    const { ctx, w } = q
    const img = retrato(c, o.e, o.lado * c.dpr, o.k, 0)
    if (!img) return
    const some = visto(id, o, y, q)
    const larg = o.lado * (LARGURA.get(o.e) ?? 1.1)
    const no = {
      x: o.x,
      y: y + o.lado * (o.e === PRESENTE ? 0.06 : 0.02),
      lado: o.lado,
      alfa: some,
      espelha: o.espelha,
    }
    ctx.globalCompositeOperation = 'source-over'
    pes.sombra(ctx, img, no, terreno)
    pes.figura(ctx, img, no)
    ctx.globalAlpha = some
    ctx.drawImage(monticulo, o.x - larg * 0.5, y - larg * 0.13, larg, larg * 0.2)
    if (c.claro || o.x < w * 0.5) return
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = some * viva * 0.4
    ctx.drawImage(calor, o.x - o.lado * 0.15, y - o.lado * 0.75, o.lado, o.lado * 0.8)
    ctx.globalCompositeOperation = 'source-over'
  }

  return (q: Quadro): void => {
    const { ctx, w, h, t } = q
    if (w < innerWidth * 0.8 || h < 360) return
    const alto = alturaDoChao(h)
    const m = Math.round(w) + 'x' + Math.round(alto)
    if (m !== medida) {
      medida = m
      atras = monte(c, w, alto, FUNDO)
      perto = monte(c, w, alto, FRENTE)
    }
    const topo = h - alto
    const chao = (x: number) => topo + FRENTE.base + duna(x, FRENTE.f, 1) * FRENTE.onda
    const terreno = () => {
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w + 12; x += 12) ctx.lineTo(x, chao(x) + 1)
      ctx.lineTo(w + 12, h)
      ctx.closePath()
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    if (atras) ctx.drawImage(atras, 0, topo, w, alto)
    meio?.(q)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1

    const largo = w >= 760
    const T = tamanho(w, h)
    const arvore: Coisa = { e: PINHEIRO, x: w - T * (largo ? 0.4 : 0.36), pe: 16, lado: T, k: 1 }
    const yA = chao(arvore.x) + T * 0.05 + 16
    const base = retrato(c, PINHEIRO, T * c.dpr, 1, 0)
    const viva = base ? visto('arvore', arvore, yA, q) : 0
    if (!c.claro) {
      ctx.globalCompositeOperation = 'lighter'
      clarao(q, calor, arvore.x, yA - T * 0.45, T * 1.9, viva * (0.34 + 0.04 * Math.sin(t * 1.3)))
      ctx.globalCompositeOperation = 'source-over'
    }
    const naNeve = { x: arvore.x, y: yA, lado: T, alfa: viva }
    if (base) pes.figura(ctx, base, naNeve)
    if (viva > 0.5) troca(ctx, naNeve, viva, t)

    ctx.globalAlpha = 1
    if (perto) ctx.drawImage(perto, 0, topo, w, alto)
    if (base) {
      pes.sombra(ctx, base, { ...naNeve, y: yA + 4 }, terreno)
      ctx.globalAlpha = viva
      ctx.drawImage(monticulo, arvore.x - T * 0.34, yA - T * 0.1, T * 0.7, T * 0.12)
    }
    if (!c.claro) {
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.3 * viva
      ctx.drawImage(calor, arvore.x - T * 0.8, yA - T * 0.12, T * 1.6, T * 0.32)
      ctx.globalCompositeOperation = 'source-over'
    }
    for (const [i, o] of coisas(w, h).entries()) naCena(q, 'c' + i, o, chao(o.x) + o.pe, viva, terreno)
    if (c.claro) return
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 16; i++) {
      const x = ((i * 0.6180339) % 1) * w
      const s = 5 + (i % 4) * 2
      clarao(
        q,
        faisca,
        x,
        chao(x) + 6 + ((i * 37) % 60),
        s,
        Math.max(0, Math.sin(t * (0.8 + (i % 5) * 0.2) + i * 2.4)) ** 6 * 0.9,
      )
    }
    ctx.globalCompositeOperation = 'source-over'
  }
}

/* ---------- A GUIRLANDA EMBAIXO DO TOPO ---------- */

const CORES_DAS_BOLAS = [0.2, 0.4, 0.8, 0.6] as const
const VAO = 210
const CAI = 13

const barriga = (x: number): number => {
  const u = (((x % VAO) + VAO) % VAO) / VAO
  return CAI * 4 * u * (1 - u)
}

function ramos(c: ContextoAmbiente, w: number): HTMLCanvasElement {
  return tela(w * c.dpr, 60 * c.dpr, (g) => {
    g.scale(c.dpr, c.dpr)
    g.lineCap = 'round'
    const r = semente(4242)
    const camadas = [
      { cor: c.cor(c.claro ? 'ok' : 'bg', c.claro ? 0.5 : 0.85), l: 11, a: 1.3, n: 3, y: 1.5 },
      { cor: c.cor('ok', c.claro ? 0.7 : 0.36), l: 10, a: 1.1, n: 3, y: 0 },
      { cor: c.cor('ok', c.claro ? 0.95 : 0.66), l: 8, a: 0.9, n: 2, y: -1 },
      { cor: c.cor('fg', c.claro ? 0.25 : 0.42), l: 4, a: 0.9, n: 0.34, y: -4 },
    ]
    for (const k of camadas) {
      g.strokeStyle = k.cor
      g.lineWidth = k.a
      g.beginPath()
      for (let i = 0; i < (w / 2) * k.n; i++) {
        const x = r() * (w + 20) - 10
        const y = 6 + barriga(x) + k.y
        const a = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.9) + (r() < 0.5 ? 0 : Math.PI)
        const l = k.l * (0.6 + r() * 0.6)
        g.moveTo(x, y)
        g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.8)
      }
      g.stroke()
    }
  })
}

export function guirlanda(c: ContextoAmbiente) {
  const lampadas = [luz(c, 'gold2', 1, 32), luz(c, 'blood2', 1, 32), luz(c, 'fg', 1, 32)]
  let largura = 0
  let galho: HTMLCanvasElement | null = null
  let topo = 0
  let olhou = -1

  function medeTopo(t: number): void {
    olhou = t
    topo = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 60
  }

  function mede(w: number): void {
    largura = w
    galho = ramos(c, w)
  }

  const bolas = (ctx: CanvasRenderingContext2D, w: number, t: number): void => {
    const lado = w < 600 ? 20 : 25
    for (let i = 0, x = VAO / 6; x < w + lado; x += VAO / 3, i++) {
      if (x < 118) continue
      const img = retrato(c, BOLA, lado * c.dpr, CORES_DAS_BOLAS[i % 4], 0)
      if (!img) continue
      ctx.save()
      ctx.globalAlpha = 1
      ctx.translate(x, topo + 5 + barriga(x))
      ctx.rotate(Math.sin(t * 0.9 + i * 1.7) * 0.09)
      const s = lado * (i % 2 ? 0.82 : 1)
      ctx.drawImage(img, -s / 2, 0, s, s)
      ctx.restore()
    }
  }

  return (q: Quadro): void => {
    const { ctx, w, h, t } = q
    if (w < innerWidth * 0.8 || h < 360) return
    if (Math.round(w) !== Math.round(largura)) mede(w)
    if (olhou < 0 || t - olhou > 0.4) medeTopo(t)
    ctx.globalCompositeOperation = 'source-over'
    bolas(ctx, w, t)
    ctx.globalAlpha = 1
    if (galho) ctx.drawImage(galho, 0, topo, w, 60)
    ctx.globalCompositeOperation = c.claro ? 'source-over' : 'lighter'
    for (let i = 0, x = 12; x < w; x += 26, i++) {
      const pisca = 0.55 + 0.45 * Math.sin(t * 2.2 + (i % 3) * 2.1)
      clarao(q, lampadas[i % 3] as HTMLCanvasElement, x, topo + 6 + barriga(x) + (i % 2 ? 3 : -1), 13, pisca)
    }
    ctx.globalCompositeOperation = 'source-over'
  }
}
