import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import { cidade } from './passes'
import { bloco } from './block'
import CEU from './sky'

/* ---------- SORTEIO ---------- */

function semeado(semente: number): () => number {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let x = s
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

/* ---------- GLIFOS ---------- */

const CW = 10
const CH = 14
const GLIFOS = 18
const TINTAS: TokenCor[] = ['gold2', 'blood2', 'warn', 'fg3', 'fg']
const CABECA = 4
const PONTOS: [number, number][] = [
  [2, 2],
  [5, 2],
  [8, 2],
  [2, 5.5],
  [5, 5.5],
  [8, 5.5],
  [2, 9],
  [5, 9],
  [8, 9],
  [2, 12],
  [5, 12],
  [8, 12],
]
const LIGACOES: [number, number][] = [
  [0, 1],
  [1, 2],
  [3, 4],
  [4, 5],
  [6, 7],
  [7, 8],
  [9, 10],
  [10, 11],
  [0, 3],
  [3, 6],
  [6, 9],
  [1, 4],
  [4, 7],
  [7, 10],
  [2, 5],
  [5, 8],
  [8, 11],
  [0, 4],
  [4, 8],
  [2, 4],
  [4, 6],
  [6, 10],
  [8, 10],
]

function atlasDeGlifos(c: ContextoAmbiente): HTMLCanvasElement {
  const e = Math.max(1, c.dpr)
  const cv = document.createElement('canvas')
  cv.width = Math.ceil(GLIFOS * CW * e)
  cv.height = Math.ceil(TINTAS.length * CH * e)
  const g = cv.getContext('2d')
  if (!g) return cv
  g.scale(e, e)
  g.lineCap = 'square'
  g.lineWidth = 1.2
  for (let k = 0; k < GLIFOS; k++) {
    const r = semeado(9173 + k * 131)
    const tracos: [number, number][] = []
    const n = 3 + Math.floor(r() * 3)
    while (tracos.length < n) {
      const l = LIGACOES[Math.floor(r() * LIGACOES.length)]
      if (l && !tracos.includes(l)) tracos.push(l)
    }
    const ponto = r() < 0.4 ? PONTOS[Math.floor(r() * PONTOS.length)] : undefined
    TINTAS.forEach((t, ti) => {
      g.strokeStyle = c.cor(t, 1)
      g.fillStyle = c.cor(t, 1)
      const ox = k * CW
      const oy = ti * CH
      g.beginPath()
      for (const [a, b] of tracos) {
        const pa = PONTOS[a]
        const pb = PONTOS[b]
        if (!pa || !pb) continue
        g.moveTo(ox + pa[0], oy + pa[1])
        g.lineTo(ox + pb[0], oy + pb[1])
      }
      g.stroke()
      if (ponto) g.fillRect(ox + ponto[0] - 0.8, oy + ponto[1] - 0.8, 1.6, 1.6)
    })
  }
  return cv
}

function brilho(c: ContextoAmbiente, t: TokenCor): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = 64
  cv.height = 64
  const g = cv.getContext('2d')
  if (!g) return cv
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, c.cor(t, 0.9))
  gr.addColorStop(0.35, c.cor(t, 0.35))
  gr.addColorStop(1, c.cor(t, 0))
  g.fillStyle = gr
  g.fillRect(0, 0, 64, 64)
  return cv
}

/* ---------- CLIMA ---------- */

type Alvo = { vel: number; ativos: number; alfa: number; brilho: number }

const ALVOS: Record<Clima, Alvo> = {
  normal: { vel: 1, ativos: 0.75, alfa: 1, brilho: 1 },
  combate: { vel: 1.8, ativos: 1, alfa: 1.1, brilho: 1.3 },
  descanso: { vel: 0.5, ativos: 0.55, alfa: 0.8, brilho: 0.9 },
  luto: { vel: 0.35, ativos: 0.3, alfa: 0.5, brilho: 0.4 },
}

function tintaDoClima(cl: Clima): number {
  const r = Math.random()
  if (cl === 'luto') return 3
  if (cl === 'combate') return r < 0.65 ? 1 : 0
  if (cl === 'descanso') return r < 0.5 ? 2 : 0
  return r < 0.28 ? 1 : 0
}

/* ---------- FUNDO ---------- */

const MAX = 60
const MAXLEN = 16
const PASSO_COL = 18
const MAX_POEIRA = 20

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const shader = !!c.ceu
  const ctx = c.ctx
  let w = c.w
  let h = c.h
  const d = c.densidade
  const epico = c.intensidade === 'epico'
  if (d <= 0) {
    return { quadro: () => ctx.clearRect(0, 0, w, h) }
  }
  const atlas = atlasDeGlifos(c)
  const e = Math.max(1, c.dpr)
  const sw = CW * e
  const shh = CH * e
  const brilhos = [brilho(c, 'gold2'), brilho(c, 'blood2'), brilho(c, 'warn'), brilho(c, 'fg3')]
  const corPoeira = [c.cor('gold2', 1), c.cor('blood2', 1)]
  const moldura = document.createElement('canvas')

  const sx = new Float32Array(MAX)
  const sy = new Float32Array(MAX)
  const sv = new Float32Array(MAX)
  const sl = new Uint8Array(MAX)
  const st = new Uint8Array(MAX)
  const svivo = new Uint8Array(MAX)
  const glifos = new Uint8Array(MAX * MAXLEN)
  let n = 0

  const px = new Float32Array(MAX_POEIRA)
  const py = new Float32Array(MAX_POEIRA)
  const pv = new Float32Array(MAX_POEIRA)
  const pf = new Float32Array(MAX_POEIRA)
  const pc = new Uint8Array(MAX_POEIRA)
  const np = Math.min(MAX_POEIRA, Math.round(8 * d))

  const reflexos = Array.from({ length: 5 }, (_, i) => ({
    x: 0.08 + i * 0.21 + Math.random() * 0.06,
    y: 0.84 + Math.random() * 0.14,
    larg: 0.14 + Math.random() * 0.2,
    alt: 8 + Math.random() * 14,
    tinta: i % 2,
    fase: Math.random() * Math.PI * 2,
    periodo: 6 + Math.random() * 5,
  }))

  const atual: Alvo = { ...ALVOS.normal }
  let proxGlitch = 6 + Math.random() * 6
  let glitchAte = 0
  let gy = 0
  let gh = 0
  let gdx = 0

  function moldar(): void {
    moldura.width = Math.max(1, Math.round(w))
    moldura.height = Math.max(1, Math.round(h))
    const g = moldura.getContext('2d')
    if (!g) return
    g.clearRect(0, 0, w, h)
    const borda = Math.max(24, w * 0.05)
    const esq = g.createLinearGradient(0, 0, borda, 0)
    esq.addColorStop(0, c.cor('blood2', 0.1))
    esq.addColorStop(1, c.cor('blood2', 0))
    g.fillStyle = esq
    g.fillRect(0, 0, borda, h)
    const dir = g.createLinearGradient(w, 0, w - borda, 0)
    dir.addColorStop(0, c.cor('gold2', 0.09))
    dir.addColorStop(1, c.cor('gold2', 0))
    g.fillStyle = dir
    g.fillRect(w - borda, 0, borda, h)
    const vin = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62)
    vin.addColorStop(0, c.cor('bg', 0))
    vin.addColorStop(1, c.cor('bg', 0.55))
    g.fillStyle = vin
    g.fillRect(0, 0, w, h)
    g.fillStyle = c.cor('fg', 0.028)
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1)
  }

  function nasce(i: number, topo: boolean): void {
    const cols = Math.max(1, Math.floor(w / PASSO_COL))
    sx[i] = Math.floor(Math.random() * cols) * PASSO_COL + 4
    sl[i] = 6 + Math.floor(Math.random() * (MAXLEN - 6))
    sy[i] = topo ? -Math.random() * h * 0.6 : Math.random() * h
    sv[i] = (3 + Math.random() * 6) * CH
    st[i] = tintaDoClima(c.clima())
    for (let k = 0; k < MAXLEN; k++) glifos[i * MAXLEN + k] = Math.floor(Math.random() * GLIFOS)
    svivo[i] = i < Math.round(n * atual.ativos) ? 1 : 0
  }

  function conta(): void {
    const antes = n
    n = Math.max(3, Math.min(MAX, Math.round(26 * d), Math.round(w / 38)))
    for (let i = antes; i < n; i++) nasce(i, false)
    for (let i = 0; i < Math.min(antes, n); i++) if ((sx[i] ?? 0) > w) nasce(i, true)
  }

  function poeira(i: number, base: boolean): void {
    px[i] = Math.random() * w
    py[i] = base ? h + 4 : Math.random() * h
    pv[i] = 6 + Math.random() * 14
    pf[i] = Math.random() * Math.PI * 2
    pc[i] = Math.random() < 0.6 ? 0 : 1
  }

  moldar()
  conta()
  for (let i = 0; i < np; i++) poeira(i, false)

  function aproxima(dt: number): void {
    const alvo = ALVOS[c.clima()]
    const k = Math.min(1, dt * 1.2)
    atual.vel += (alvo.vel - atual.vel) * k
    atual.ativos += (alvo.ativos - atual.ativos) * k
    atual.alfa += (alvo.alfa - atual.alfa) * k
    atual.brilho += (alvo.brilho - atual.brilho) * k
  }

  function luzes(t: number): void {
    const b = atual.brilho
    const fase = Math.sin(t * 0.5) * 0.5 + 0.5
    ctx.globalAlpha = (0.09 + fase * 0.04) * b
    const r1 = Math.max(w, h) * 0.75
    ctx.drawImage(
      brilhos[1] as HTMLCanvasElement,
      w * 0.92 - r1 / 2 + Math.sin(t * 0.07) * 30,
      -h * 0.12 - r1 / 2,
      r1,
      r1,
    )
    ctx.globalAlpha = (0.08 + (1 - fase) * 0.04) * b
    ctx.drawImage(
      brilhos[c.clima() === 'descanso' ? 2 : 0] as HTMLCanvasElement,
      -r1 / 2 + Math.cos(t * 0.06) * 30,
      h * 1.05 - r1 / 2,
      r1,
      r1,
    )
    for (const r of reflexos) {
      ctx.globalAlpha = (0.12 + 0.06 * Math.sin((t * Math.PI * 2) / r.periodo + r.fase)) * b
      const lw = w * r.larg
      const img = brilhos[c.clima() === 'luto' ? 3 : r.tinta] as HTMLCanvasElement
      ctx.drawImage(img, w * r.x - lw / 2, h * r.y - r.alt / 2, lw, r.alt)
    }
  }

  function desenhaColuna(i: number, cabeca: number, len: number): void {
    const x = sx[i] ?? 0
    const tinta = st[i] ?? 0
    for (let k = 0; k < len; k++) {
      const y = cabeca - k * CH
      if (y < -CH || y > h) continue
      const f = 1 - k / len
      const g = glifos[i * MAXLEN + k] ?? 0
      const linha = k === 0 && tinta !== 3 ? CABECA : tinta
      ctx.globalAlpha = (k === 0 ? 0.5 : 0.34 * f * f) * atual.alfa
      ctx.drawImage(atlas, g * sw, linha * shh, sw, shh, x, y, CW, CH)
    }
  }

  function avancaColuna(i: number, ativos: number, dt: number): void {
    if (!svivo[i]) {
      if (i < ativos && Math.random() < dt * 0.8) nasce(i, true)
      return
    }
    const len = sl[i] ?? 8
    sy[i] = (sy[i] ?? 0) + (sv[i] ?? 60) * atual.vel * dt
    const cabeca = Math.floor((sy[i] ?? 0) / CH) * CH
    if (cabeca - len * CH > h) {
      nasce(i, true)
      if (i >= ativos) svivo[i] = 0
      return
    }
    if (Math.random() < dt * 4)
      glifos[i * MAXLEN + Math.floor(Math.random() * len)] = Math.floor(Math.random() * GLIFOS)
    desenhaColuna(i, cabeca, len)
  }

  function chuva(dt: number): void {
    const ativos = Math.round(n * atual.ativos)
    for (let i = 0; i < n; i++) avancaColuna(i, ativos, dt)
  }

  function flutua(dt: number, t: number): void {
    for (let i = 0; i < np; i++) {
      py[i] = (py[i] ?? 0) - (pv[i] ?? 10) * dt * (0.5 + atual.vel * 0.5)
      if ((py[i] ?? 0) < -4) poeira(i, true)
      const pisca = 0.5 + 0.5 * Math.sin(t * 0.8 + (pf[i] ?? 0))
      ctx.globalAlpha = 0.18 * pisca * atual.alfa
      ctx.fillStyle = corPoeira[pc[i] ?? 0] ?? ''
      ctx.fillRect(Math.round(px[i] ?? 0), Math.round(py[i] ?? 0), 2, 2)
    }
  }

  function glitch(t: number): void {
    if (!epico) return
    if (t >= proxGlitch) {
      proxGlitch = t + 5 + Math.random() * 6
      if (document.documentElement.classList.contains('imx-sem-flashes')) return
      glitchAte = t + 0.12
      gh = 10 + Math.random() * 34
      gy = Math.random() * (h - gh)
      gdx = (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 18)
    }
    if (t > glitchAte) return
    ctx.globalAlpha = 0.85
    ctx.drawImage(ctx.canvas, 0, Math.round(gy * e), ctx.canvas.width, Math.round(gh * e), gdx, gy, w, gh)
    ctx.globalAlpha = 0.14
    ctx.drawImage(brilhos[1] as HTMLCanvasElement, 0, gy, w, 2)
    ctx.drawImage(brilhos[0] as HTMLCanvasElement, 0, gy + gh - 2, w, 2)
  }

  function cursor(): void {
    if (!c.mouse.ativo || c.intensidade === 'minimo') return
    ctx.globalAlpha = 0.07 * atual.brilho
    ctx.drawImage(brilhos[0] as HTMLCanvasElement, c.mouse.x - 110, c.mouse.y - 110, 220, 220)
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      moldar()
      conta()
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      aproxima(dt)
      if (!shader) luzes(t)
      chuva(dt)
      flutua(dt, t)
      glitch(t)
      cursor()
      ctx.globalAlpha = 1
      ctx.drawImage(moldura, 0, 0, w, h)
    },
    fim() {
      moldura.width = 0
      atlas.width = 0
    },
  }
}

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, cidade)), miniatura: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
