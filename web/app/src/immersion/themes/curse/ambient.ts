import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import { assombra } from './passes'
import { bloco } from './block'
import CEU from './sky'

/* ---------- RITMO POR CLIMA ---------- */

type Ritmo = { vel: number; almas: number; circulo: number; runas: number; alma: TokenCor; nevoa: TokenCor }

const RITMO: Record<Clima, Ritmo> = {
  normal: { vel: 1, almas: 1, circulo: 1, runas: 1, alma: 'blood2', nevoa: 'gold' },
  combate: { vel: 1.9, almas: 1, circulo: 1.6, runas: 1.6, alma: 'blood2', nevoa: 'blood' },
  descanso: { vel: 0.5, almas: 0.5, circulo: 0.6, runas: 0.4, alma: 'gold', nevoa: 'gold' },
  luto: { vel: 0.35, almas: 0.3, circulo: 0.3, runas: 0.2, alma: 'fg3', nevoa: 'fg3' },
}

const ALMAS_BASE = 14
const RUNAS_BASE = 4
const RASTRO = 5

/* ---------- DESENHOS PRONTOS ---------- */

function tela(w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  const g = cv.getContext('2d')
  if (g) pinta(g)
  return cv
}

function brilho(c: ContextoAmbiente, cor: TokenCor): HTMLCanvasElement {
  return tela(32, 32, (g) => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, c.cor('fg', 0.85))
    r.addColorStop(0.18, c.cor(cor, 0.9))
    r.addColorStop(0.5, c.cor(cor, 0.25))
    r.addColorStop(1, c.cor(cor, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
  })
}

function nevoa(c: ContextoAmbiente, cor: TokenCor): HTMLCanvasElement {
  return tela(96, 96, (g) => {
    const r = g.createRadialGradient(48, 48, 0, 48, 48, 48)
    r.addColorStop(0, c.cor(cor, 0.16))
    r.addColorStop(0.55, c.cor(cor, 0.06))
    r.addColorStop(1, c.cor(cor, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 96, 96)
  })
}

function circulo(c: ContextoAmbiente, cor: TokenCor, pontas: number): HTMLCanvasElement {
  const t = 512
  return tela(t, t, (g) => {
    const m = t / 2
    g.strokeStyle = c.cor(cor, 0.5)
    g.lineWidth = 2
    g.beginPath()
    g.arc(m, m, m - 6, 0, Math.PI * 2)
    g.stroke()
    g.lineWidth = 1
    g.beginPath()
    g.arc(m, m, m - 30, 0, Math.PI * 2)
    g.stroke()
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2
      const r1 = m - 10
      const r2 = m - (i % 4 ? 18 : 26)
      g.beginPath()
      g.moveTo(m + Math.cos(a) * r1, m + Math.sin(a) * r1)
      g.lineTo(m + Math.cos(a) * r2, m + Math.sin(a) * r2)
      g.stroke()
    }
    g.lineWidth = 1.5
    g.beginPath()
    for (let i = 0; i <= pontas; i++) {
      const a = (((i * 2) % pontas) / pontas) * Math.PI * 2 - Math.PI / 2
      const x = m + Math.cos(a) * (m - 32)
      const y = m + Math.sin(a) * (m - 32)
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.stroke()
    g.beginPath()
    g.arc(m, m, m * 0.28, 0, Math.PI * 2)
    g.stroke()
  })
}

const GLIFOS: readonly (readonly number[])[] = [
  [0.5, 0, 0.5, 1, 0.5, 0.3, 0.9, 0.05, 0.5, 0.55, 0.9, 0.3],
  [0.1, 0, 0.1, 1, 0.1, 0.5, 0.9, 0, 0.1, 0.5, 0.9, 1],
  [0.5, 0, 0.1, 0.5, 0.1, 0.5, 0.5, 1, 0.5, 1, 0.9, 0.5],
  [0.1, 0.2, 0.9, 0.2, 0.5, 0.2, 0.5, 1, 0.2, 0.6, 0.8, 0.6],
]

function runa(c: ContextoAmbiente, k: number): HTMLCanvasElement {
  const t = 48
  return tela(t, t, (g) => {
    const p = GLIFOS[k % GLIFOS.length] ?? []
    g.strokeStyle = c.cor('blood2', 0.85)
    g.lineWidth = 2.5
    g.lineCap = 'round'
    for (let i = 0; i + 3 < p.length; i += 4) {
      g.beginPath()
      g.moveTo(6 + (p[i] ?? 0) * 36, 6 + (p[i + 1] ?? 0) * 36)
      g.lineTo(6 + (p[i + 2] ?? 0) * 36, 6 + (p[i + 3] ?? 0) * 36)
      g.stroke()
    }
  })
}

/* ---------- PINTOR ---------- */

type Alma = {
  x: number
  y: number
  ax: number
  ay: number
  fx: number
  fy: number
  fase: number
  tam: number
  rx: Float32Array
  ry: Float32Array
}
type Runa = { x: number; y: number; vida: number; total: number; glifo: number; espera: number; tam: number }

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const { ctx } = c
  let w = c.w
  let h = c.h
  const densa = c.densidade
  const epico = c.intensidade === 'epico'
  const shader = !!c.ceu
  const luzes: Record<string, HTMLCanvasElement> = {
    blood2: brilho(c, 'blood2'),
    gold: brilho(c, 'gold'),
    fg3: brilho(c, 'fg3'),
  }
  const nevoas: Record<string, HTMLCanvasElement> = {
    gold: nevoa(c, 'gold'),
    blood: nevoa(c, 'blood'),
    fg3: nevoa(c, 'fg3'),
  }
  const roda = circulo(c, 'blood2', 7)
  const roda2 = epico ? circulo(c, 'gold', 5) : null
  const glifos = GLIFOS.map((_, i) => runa(c, i))

  const almas: Alma[] = Array.from({ length: Math.round(ALMAS_BASE * densa) }, () => ({
    x: 0,
    y: 0,
    ax: Math.random(),
    ay: Math.random(),
    fx: 0.03 + Math.random() * 0.05,
    fy: 0.04 + Math.random() * 0.06,
    fase: Math.random() * Math.PI * 2,
    tam: 6 + Math.random() * 8,
    rx: new Float32Array(RASTRO),
    ry: new Float32Array(RASTRO),
  }))
  const runas: Runa[] = Array.from({ length: Math.round(RUNAS_BASE * Math.min(densa, 1.6)) }, (_, i) => ({
    x: 0,
    y: 0,
    vida: 0,
    total: 1,
    glifo: i,
    espera: 1 + Math.random() * 6,
    tam: 24,
  }))
  let tempo = 0

  function passaCirculo(t: number, r: Ritmo): void {
    const tam = Math.min(w, h) * 1.1
    const cx = w / 2
    const cy = h * 1.02
    const pulso = 0.6 + Math.sin(t * 0.5) * 0.15
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(t * 0.02 * r.vel)
    ctx.globalAlpha = Math.min(1, 0.35 * pulso * r.circulo)
    ctx.drawImage(roda, -tam / 2, -tam / 2, tam, tam)
    if (roda2) {
      ctx.rotate(-t * 0.05 * r.vel)
      ctx.globalAlpha = Math.min(1, 0.22 * pulso * r.circulo)
      ctx.drawImage(roda2, -tam * 0.32, -tam * 0.32, tam * 0.64, tam * 0.64)
    }
    ctx.restore()
  }

  function passaNevoa(t: number, r: Ritmo): void {
    const img = nevoas[r.nevoa] ?? nevoas.gold
    if (!img) return
    for (let i = 0; i < 4; i++) {
      const x = w * (0.15 + i * 0.25) + Math.sin(t * 0.05 + i * 1.7) * w * 0.1
      const y = h * (0.35 + (i % 2) * 0.35) + Math.cos(t * 0.04 + i) * h * 0.06
      const s = Math.max(w, h) * 0.55
      ctx.globalAlpha = 0.8
      ctx.drawImage(img, x - s / 2, y - s / 2, s, s)
    }
  }

  function passaAlmas(dt: number, t: number, r: Ritmo): void {
    const img = luzes[r.alma] ?? luzes.blood2
    if (!img) return
    const n = Math.round(almas.length * r.almas)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < n; i++) {
      const a = almas[i]
      if (!a) continue
      const tt = tempo + a.fase
      a.x = w * (0.5 + 0.45 * Math.sin(tt * a.fx * 6 + a.ax * 6))
      a.y = h * (0.5 + 0.42 * Math.sin(tt * a.fy * 6 + a.ay * 6))
      for (let k = RASTRO - 1; k > 0; k--) {
        a.rx[k] = a.rx[k - 1] ?? a.x
        a.ry[k] = a.ry[k - 1] ?? a.y
      }
      a.rx[0] = a.x
      a.ry[0] = a.y
      const pisca = 0.65 + Math.sin(t * 2.3 + a.fase) * 0.35
      for (let k = RASTRO - 1; k >= 0; k--) {
        const s = a.tam * (1 - k / (RASTRO + 1))
        ctx.globalAlpha = pisca * (1 - k / RASTRO) * 0.75
        ctx.drawImage(img, (a.rx[k] ?? a.x) - s / 2, (a.ry[k] ?? a.y) - s / 2, s, s)
      }
    }
    ctx.globalCompositeOperation = 'source-over'
    tempo += dt * r.vel
  }

  function passaRunas(dt: number, r: Ritmo): void {
    for (const u of runas) {
      if (u.vida <= 0) {
        u.espera -= dt * r.runas
        if (u.espera > 0) continue
        u.x = w * (0.08 + Math.random() * 0.84)
        u.y = h * (0.1 + Math.random() * 0.8)
        u.total = 2.4 + Math.random() * 1.6
        u.vida = u.total
        u.glifo = Math.floor(Math.random() * glifos.length)
        u.tam = 18 + Math.random() * (epico ? 22 : 12)
        u.espera = 3 + Math.random() * 7
      }
      u.vida -= dt
      const p = 1 - u.vida / u.total
      const img = glifos[u.glifo]
      if (!img) continue
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.5
      ctx.drawImage(img, u.x - u.tam / 2, u.y - u.tam / 2 - p * 8, u.tam, u.tam)
    }
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      if (densa <= 0) return
      const r = RITMO[c.clima()]
      if (!shader) {
        passaNevoa(t, r)
        passaCirculo(t, r)
        passaRunas(dt, r)
      }
      passaAlmas(dt, t, r)
      ctx.globalAlpha = 1
    },
    fim() {
      almas.length = 0
      runas.length = 0
    },
  }
}

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, assombra)), miniatura: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
