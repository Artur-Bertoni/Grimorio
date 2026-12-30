import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import { passam } from './passes'
import { bloco } from './block'
import CEU from './sky'

/* ---------- RITMO DO CLIMA ---------- */

type Ritmo = { vel: number; brilho: number; agua: number; alcance: number; cheio: number; verde: number }

const RITMOS: Record<Clima, Ritmo> = {
  normal: { vel: 1, brilho: 1, agua: 1, alcance: 1, cheio: 1, verde: 0 },
  combate: { vel: 1.9, brilho: 1.2, agua: 1.45, alcance: 1.3, cheio: 1, verde: 0 },
  descanso: { vel: 0.55, brilho: 0.95, agua: 0.75, alcance: 0.65, cheio: 0.85, verde: 1 },
  luto: { vel: 0.4, brilho: 0.5, agua: 0.5, alcance: 0.8, cheio: 0.45, verde: 0 },
}

function aproxima(r: Ritmo, alvo: Ritmo, k: number): void {
  r.vel += (alvo.vel - r.vel) * k
  r.brilho += (alvo.brilho - r.brilho) * k
  r.agua += (alvo.agua - r.agua) * k
  r.alcance += (alvo.alcance - r.alcance) * k
  r.cheio += (alvo.cheio - r.cheio) * k
  r.verde += (alvo.verde - r.verde) * k
}

/* ---------- SPRITES ---------- */

function tela(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return [cv, cv.getContext('2d')]
}

function sprite(w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const [cv, g] = tela(w, h)
  if (g) pinta(g)
  return cv
}

function luz(c: ContextoAmbiente, t: TokenCor): HTMLCanvasElement {
  return sprite(32, 32, (g) => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, c.cor('fg', 0.9))
    r.addColorStop(0.18, c.cor(t, 0.85))
    r.addColorStop(0.5, c.cor(t, 0.22))
    r.addColorStop(1, c.cor(t, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
  })
}

function pintaBolha(c: ContextoAmbiente, g: CanvasRenderingContext2D): void {
  g.strokeStyle = c.cor('fg', 0.55)
  g.lineWidth = 1.6
  g.beginPath()
  g.arc(16, 16, 13, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = c.cor('blood2', 0.12)
  g.fill()
  g.fillStyle = c.cor('fg', 0.8)
  g.beginPath()
  g.arc(11, 11, 2.6, 0, Math.PI * 2)
  g.fill()
}

function bolha(c: ContextoAmbiente): HTMLCanvasElement {
  return sprite(32, 32, (g) => pintaBolha(c, g))
}

const T = 128

function onda(
  g: CanvasRenderingContext2D,
  base: number,
  amp: number,
  k: number,
  fase: number,
  vertical: boolean,
): void {
  for (const d of [-T, 0, T]) {
    g.beginPath()
    for (let i = 0; i <= 32; i++) {
      const u = (i / 32) * T
      const v =
        base +
        d +
        Math.sin((u / T) * Math.PI * 2 * k + fase) * amp +
        Math.sin((u / T) * Math.PI * 4 + fase * 1.7) * amp * 0.35
      if (vertical) g.lineTo(v, u)
      else g.lineTo(u, v)
    }
    g.stroke()
  }
}

function pintaCausticas(c: ContextoAmbiente, g: CanvasRenderingContext2D): void {
  g.lineCap = 'round'
  const linhas: [number, number, number, number, boolean][] = []
  for (let i = 0; i < 5; i++) {
    linhas.push(
      [(i + Math.random() * 0.6) * (T / 5), 6 + Math.random() * 8, 1 + (i % 2), Math.random() * 6.28, false],
      [(i + Math.random() * 0.6) * (T / 5), 6 + Math.random() * 8, 1 + ((i + 1) % 2), Math.random() * 6.28, true],
    )
  }
  g.strokeStyle = c.cor('blood2', 0.5)
  g.lineWidth = 2.2
  for (const [b, a, k, f, v] of linhas) onda(g, b, a, k, f, v)
  g.strokeStyle = c.cor('fg', 0.28)
  g.lineWidth = 0.7
  for (const [b, a, k, f, v] of linhas) onda(g, b, a, k, f, v)
}

function causticas(c: ContextoAmbiente): HTMLCanvasElement {
  return sprite(T, T, (g) => pintaCausticas(c, g))
}

/* ---------- TENTACULOS ---------- */

const SEG = 16

type Tentaculo = {
  bx: number
  by: number
  ang: number
  larg: number
  comp: number
  fase: number
  curva: number
  px: Float32Array
  py: Float32Array
  pa: Float32Array
}

function tentaculo(bx: number, by: number, ang: number, larg: number, comp: number, curva: number): Tentaculo {
  return {
    bx,
    by,
    ang,
    larg,
    comp,
    curva,
    fase: Math.random() * 10,
    px: new Float32Array(SEG + 1),
    py: new Float32Array(SEG + 1),
    pa: new Float32Array(SEG + 1),
  }
}

function espinha(t: Tentaculo, w: number, h: number, tempo: number, alcance: number): void {
  const base = Math.min(w, h)
  const comp = base * t.comp * alcance * (0.78 + 0.22 * Math.sin(tempo * 0.06 + t.fase))
  const passo = comp / SEG
  let a = t.ang
  t.px[0] = t.bx * w
  t.py[0] = t.by * h
  t.pa[0] = a
  for (let i = 1; i <= SEG; i++) {
    const f = i / SEG
    a += (Math.sin(tempo * 0.32 + i * 0.42 + t.fase) * 0.16 + t.curva * 0.05) * f
    t.px[i] = (t.px[i - 1] ?? 0) + Math.cos(a) * passo
    t.py[i] = (t.py[i - 1] ?? 0) + Math.sin(a) * passo
    t.pa[i] = a
  }
}

function contorno(g: CanvasRenderingContext2D, t: Tentaculo, larg: number): void {
  g.beginPath()
  for (let i = 0; i <= SEG; i++) {
    const r = larg * Math.pow(1 - i / SEG, 0.85) + 0.6
    const a = (t.pa[i] ?? 0) + Math.PI / 2
    g.lineTo((t.px[i] ?? 0) + Math.cos(a) * r, (t.py[i] ?? 0) + Math.sin(a) * r)
  }
  for (let i = SEG; i >= 0; i--) {
    const r = larg * Math.pow(1 - i / SEG, 0.85) + 0.6
    const a = (t.pa[i] ?? 0) - Math.PI / 2
    g.lineTo((t.px[i] ?? 0) + Math.cos(a) * r, (t.py[i] ?? 0) + Math.sin(a) * r)
  }
  g.closePath()
}

/* ---------- O FUNDO ---------- */

function tipoDe(i: number): number {
  if (i % 7 === 0) return 2
  return i % 3 === 0 ? 1 : 0
}

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const shader = !!c.ceu
  const g = c.ctx
  let w = c.w
  let h = c.h
  const d = c.densidade
  const epico = c.intensidade === 'epico'
  const NP = Math.round(40 * d)
  const NB = Math.round(12 * d)

  const sprites = [luz(c, 'blood2'), luz(c, 'ok'), luz(c, 'fg'), luz(c, 'fg3')]
  const anel = bolha(c)
  const AW = 240
  const AH = 150
  const [agua, a] = tela(AW, AH)
  const desce = a?.createLinearGradient(0, 0, 0, AH) ?? null
  if (desce) {
    desce.addColorStop(0, c.cor('fg', 1))
    desce.addColorStop(0.45, c.cor('fg', 0.45))
    desce.addColorStop(1, c.cor('fg', 0))
  }
  const padraoAgua = a?.createPattern(causticas(c), 'repeat') ?? null

  const tinta = c.cor('bg', 0.9)
  const borda = c.cor('blood-dim', 0.55)
  const brilhoPonta = c.cor('blood2', 0.35)
  let sombra: CanvasGradient | null = null

  const px = new Float32Array(NP)
  const py = new Float32Array(NP)
  const pf = new Float32Array(NP)
  const ps = new Float32Array(NP)
  const pt = new Float32Array(NP)
  const pk = new Uint8Array(NP)
  const bx = new Float32Array(NB)
  const by = new Float32Array(NB)
  const bf = new Float32Array(NB)
  const bs = new Float32Array(NB)

  for (let i = 0; i < NP; i++) {
    px[i] = Math.random() * w
    py[i] = Math.random() * h
    pf[i] = Math.random() * 6.28
    ps[i] = Math.random()
    pt[i] = 0.8 + Math.random() * 1.8
    pk[i] = tipoDe(i)
  }
  for (let i = 0; i < NB; i++) {
    bx[i] = Math.random() * w
    by[i] = Math.random() * h
    bf[i] = Math.random() * 6.28
    bs[i] = 2 + Math.random() * 4
  }

  const tentaculos = epico
    ? [
        tentaculo(0.03, 1.04, -1.05, 15, 0.34, 1),
        tentaculo(0.98, 1.05, -2.05, 18, 0.4, -1),
        tentaculo(-0.03, 0.58, -0.12, 11, 0.26, -1),
        tentaculo(1.03, 0.28, 3.3, 10, 0.24, 1),
      ]
    : []

  const ritmo: Ritmo = { ...RITMOS[c.clima()] }
  let fase = 0

  function mede(nw: number, nh: number): void {
    w = nw
    h = nh
    const r = Math.hypot(w, h) / 2
    sombra = g.createRadialGradient(w / 2, h * 0.42, r * 0.35, w / 2, h * 0.5, r * 1.05)
    sombra.addColorStop(0, c.cor('bg', 0))
    sombra.addColorStop(1, c.cor('bg', epico ? 0.72 : 0.5))
  }
  mede(w, h)

  function aguaViva(): void {
    if (!a || !padraoAgua || !desce) return
    a.globalCompositeOperation = 'source-over'
    a.clearRect(0, 0, AW, AH)
    a.fillStyle = padraoAgua
    a.save()
    const s1 = 0.75
    a.scale(s1, s1)
    a.translate((fase * 7) % T, (fase * 3) % T)
    a.fillRect(-T, -T, AW / s1 + T * 2, AH / s1 + T * 2)
    a.restore()
    a.globalCompositeOperation = 'lighter'
    a.save()
    const s2 = 1.2
    a.scale(s2, s2)
    a.translate(-((fase * 5) % T), (fase * 4.5) % T)
    a.fillRect(-T, -T, AW / s2 + T * 2, AH / s2 + T * 2)
    a.restore()
    a.globalCompositeOperation = 'destination-in'
    a.fillStyle = desce
    a.fillRect(0, 0, AW, AH)
    a.globalCompositeOperation = 'source-over'
    g.globalAlpha = Math.min(1, 0.42 * ritmo.agua)
    g.drawImage(agua, 0, 0, w, h * 0.72)
  }

  let qx = 0
  let qy = 0

  function repele(dt: number): number {
    const m = c.mouse
    if (!m.ativo) return 0
    const dx = qx - m.x
    const dy = qy - m.y
    const d2 = dx * dx + dy * dy
    if (d2 >= 19600 || d2 <= 1) return 0
    const dist = Math.sqrt(d2)
    const realce = 1 - dist / 140
    qx += (dx / dist) * realce * 22 * dt
    qy += (dy / dist) * realce * 22 * dt
    return realce
  }

  function tipoDaVez(i: number): number {
    if (ritmo.brilho < 0.6) return 3
    const k = pk[i] ?? 0
    if (ritmo.verde > 0.5 && k === 0 && i % 2 === 0) return 1
    return k
  }

  function plancton(dt: number, t: number): void {
    const vivos = Math.floor(NP * ritmo.cheio)
    for (let i = 0; i < NP; i++) {
      const s = ps[i] ?? 0
      const f = pf[i] ?? 0
      qx = px[i] ?? 0
      qy = py[i] ?? 0
      qy -= (5 + s * 9) * ritmo.vel * dt
      qx += Math.sin(t * 0.35 + f) * 5 * ritmo.vel * dt
      if (qy < -12) {
        qy = h + 12
        qx = Math.random() * w
      }
      const realce = repele(dt)
      px[i] = qx
      py[i] = qy
      if (i >= vivos) continue
      const alfa = (0.3 + 0.3 * Math.sin(t * (0.35 + s * 0.4) + f) + realce * 0.7) * ritmo.brilho
      if (alfa <= 0.02) continue
      const r = (pt[i] ?? 1) * (3 + realce * 3)
      g.globalAlpha = Math.min(1, alfa)
      g.drawImage(sprites[tipoDaVez(i)] ?? anel, qx - r, qy - r, r * 2, r * 2)
    }
  }

  function bolhas(dt: number, t: number): void {
    const vivas = Math.floor(NB * ritmo.cheio)
    for (let i = 0; i < NB; i++) {
      const s = bs[i] ?? 3
      let y = (by[i] ?? 0) - (14 + s * 6) * ritmo.vel * dt
      let x = bx[i] ?? 0
      if (y < -10) {
        y = h + 10 + Math.random() * 40
        x = Math.random() * w
      }
      bx[i] = x
      by[i] = y
      if (i >= vivas) continue
      const oscila = Math.sin(t * 1.4 + (bf[i] ?? 0)) * s * 1.2
      g.globalAlpha = 0.4 * ritmo.brilho
      g.drawImage(anel, x + oscila - s, y - s, s * 2, s * 2)
    }
  }

  function abraco(t: number): void {
    if (!tentaculos.length) return
    g.lineWidth = 1
    for (const tt of tentaculos) {
      espinha(tt, w, h, t, ritmo.alcance)
      contorno(g, tt, tt.larg)
      g.globalAlpha = 1
      g.fillStyle = tinta
      g.fill()
      g.strokeStyle = borda
      g.stroke()
      const ix = tt.px[SEG - 2] ?? 0
      const iy = tt.py[SEG - 2] ?? 0
      g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.5 + tt.fase)
      g.fillStyle = brilhoPonta
      g.beginPath()
      g.arc(ix, iy, 1.6, 0, Math.PI * 2)
      g.fill()
    }
  }

  return {
    redimensiona: mede,
    quadro(dt, t) {
      g.clearRect(0, 0, w, h)
      if (d <= 0) return
      aproxima(ritmo, RITMOS[c.clima()], 1 - Math.exp(-dt * 0.8))
      fase += dt * ritmo.vel
      if (!shader) aguaViva()
      plancton(dt, t)
      bolhas(dt, t)
      if (!shader) abraco(fase)
      if (sombra && !shader) {
        g.globalAlpha = 1
        g.fillStyle = sombra
        g.fillRect(0, 0, w, h)
      }
      g.globalAlpha = 1
    },
  }
}

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, passam)), miniatura: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
