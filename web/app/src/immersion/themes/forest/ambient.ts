import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, Mouse, PintorAmbiente } from '@/immersion/types'
import { animais, vinhas } from './passes'
import CEU from './sky'

/* ---------- SPRITES ---------- */

type Tela = HTMLCanvasElement

function tela(w: number, h: number): Tela {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

function pintaBrilho(c: Tela, cor: (a: number) => string, r: number): void {
  const g = c.getContext('2d')
  if (!g) return
  const gr = g.createRadialGradient(r, r, 0, r, r, r)
  gr.addColorStop(0, cor(1))
  gr.addColorStop(0.18, cor(0.85))
  gr.addColorStop(0.45, cor(0.22))
  gr.addColorStop(1, cor(0))
  g.fillStyle = gr
  g.fillRect(0, 0, r * 2, r * 2)
}

function brilho(cor: (a: number) => string, r: number): Tela {
  const c = tela(r * 2, r * 2)
  pintaBrilho(c, cor, r)
  return c
}

function pintaFolha(c: Tela, cor: string, veio: string): void {
  const g = c.getContext('2d')
  if (!g) return
  g.translate(14, 8)
  g.fillStyle = cor
  g.beginPath()
  g.moveTo(-13, 0)
  g.bezierCurveTo(-6, -8, 6, -8, 13, 0)
  g.bezierCurveTo(6, 8, -6, 8, -13, 0)
  g.fill()
  g.strokeStyle = veio
  g.lineWidth = 0.8
  g.beginPath()
  g.moveTo(-12, 0)
  g.lineTo(12, 0)
  g.stroke()
}

function folha(cor: string, veio: string): Tela {
  const c = tela(28, 16)
  pintaFolha(c, cor, veio)
  return c
}

function pintaFeixe(c: Tela, cor: (a: number) => string): void {
  const w = c.width
  const h = c.height
  const g = c.getContext('2d')
  if (!g) return
  const lado = g.createLinearGradient(0, 0, w, 0)
  lado.addColorStop(0, cor(0))
  lado.addColorStop(0.5, cor(1))
  lado.addColorStop(1, cor(0))
  g.fillStyle = lado
  g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = 'destination-in'
  const desce = g.createLinearGradient(0, 0, 0, h)
  desce.addColorStop(0, cor(1))
  desce.addColorStop(0.55, cor(0.5))
  desce.addColorStop(1, cor(0))
  g.fillStyle = desce
  g.fillRect(0, 0, w, h)
}

function feixe(cor: (a: number) => string): Tela {
  const c = tela(96, 512)
  pintaFeixe(c, cor)
  return c
}

function nevoa(cor: (a: number) => string): Tela {
  const w = 640
  const h = 160
  const c = tela(w, h)
  const g = c.getContext('2d')
  if (!g) return c
  const bolhas = [
    [60, 110, 150],
    [190, 96, 170],
    [330, 116, 140],
    [470, 100, 180],
    [600, 112, 150],
    [-40, 112, 150],
    [680, 112, 150],
  ]
  for (const [x = 0, y = 0, r = 0] of bolhas) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, cor(0.5))
    gr.addColorStop(1, cor(0))
    g.fillStyle = gr
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  return c
}

/* ---------- ESTADO ---------- */

type Vagalume = {
  x: number
  y: number
  vx: number
  vy: number
  fase: number
  ritmo: number
  tam: number
  quente: boolean
}
type Folha = {
  x: number
  y: number
  vy: number
  ang: number
  giro: number
  balanco: number
  fase: number
  tam: number
  tipo: number
  viva: boolean
  espera: number
}
type Feixe = { x: number; larg: number; fase: number; ritmo: number; inclina: number }

const RITMO: Record<Clima, number> = { normal: 1, combate: 1.9, descanso: 0.6, luto: 0.45 }
const LUZ: Record<Clima, number> = { normal: 1, combate: 0.55, descanso: 1.25, luto: 0.35 }
const VAGA: Record<Clima, number> = { normal: 1, combate: 1, descanso: 1, luto: 0.35 }

const aleatorio = (a: number, b: number) => a + Math.random() * (b - a)

function escala(w: number, h: number): number {
  return Math.max(0.3, Math.min(1, Math.sqrt((w * h) / (1440 * 900))))
}

function sorteiaTipo(): number {
  if (Math.random() < 0.55) return 0
  return Math.random() < 0.7 ? 1 : 2
}

function afastaDoMouse(v: Vagalume, m: Mouse, dt: number): void {
  const dx = v.x - m.x
  const dy = v.y - m.y
  const q = dx * dx + dy * dy
  if (q < 14400 && q > 1) {
    const f = (1 - q / 14400) * 60 * dt
    const r = Math.sqrt(q)
    v.vx += (dx / r) * f
    v.vy += (dy / r) * f
  }
}

/* ---------- FUNDO ---------- */

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const shader = !!c.ceu
  const { ctx } = c
  let w = c.w
  let h = c.h
  const d = c.densidade
  if (d <= 0) return { quadro: () => undefined }
  const epico = c.intensidade === 'epico'
  const k = escala(w, h)
  const nVaga = Math.round(Math.min(54, 24 * d * k))
  const nFolha = Math.round(Math.min(10, 4 * d * k))
  const nFeixe = epico ? 5 : 3

  const brilhoFrio = brilho((a) => c.cor('blood2', a), 16)
  const brilhoQuente = brilho((a) => c.cor('gold2', a), 16)
  const nucleo = brilho((a) => c.cor('fg', a), 4)
  const folhas = [
    folha(c.cor('blood', 0.9), c.cor('blood-dim', 0.9)),
    folha(c.cor('ok', 0.85), c.cor('blood', 0.8)),
    folha(c.cor('warn', 0.75), c.cor('blood-dim', 0.8)),
  ]
  const padrao = folhas[0] ?? tela(1, 1)
  const raio = feixe((a) => c.cor('gold2', a))
  const raioQuente = feixe((a) => c.cor('warn', a))
  const bruma = nevoa((a) => c.cor('fg2', a))

  const vagas: Vagalume[] = []
  for (let i = 0; i < nVaga; i++) {
    vagas.push({
      x: Math.random() * w,
      y: aleatorio(0.25, 0.98) * h,
      vx: aleatorio(-8, 8),
      vy: aleatorio(-6, 6),
      fase: Math.random() * 6.3,
      ritmo: aleatorio(0.35, 0.9),
      tam: aleatorio(0.7, 1.25),
      quente: Math.random() < 0.25,
    })
  }
  const caindo: Folha[] = []
  for (let i = 0; i < nFolha; i++) {
    caindo.push({
      x: 0,
      y: 0,
      vy: 0,
      ang: 0,
      giro: 0,
      balanco: 0,
      fase: 0,
      tam: 1,
      tipo: 0,
      viva: false,
      espera: aleatorio(0, 9),
    })
  }
  const feixes: Feixe[] = []
  for (let i = 0; i < nFeixe; i++) {
    feixes.push({
      x: ((i + 0.5) / nFeixe) * 1.1 - 0.05 + aleatorio(-0.06, 0.06),
      larg: aleatorio(0.07, 0.15),
      fase: Math.random() * 6.3,
      ritmo: aleatorio(0.05, 0.11),
      inclina: aleatorio(0.32, 0.44),
    })
  }

  function nasce(f: Folha): void {
    f.viva = true
    f.x = Math.random() * w
    f.y = -20
    f.vy = aleatorio(22, 40)
    f.ang = Math.random() * 6.3
    f.giro = aleatorio(-1.4, 1.4)
    f.balanco = aleatorio(18, 46)
    f.fase = Math.random() * 6.3
    f.tam = aleatorio(0.55, 1)
    f.tipo = sorteiaTipo()
  }

  function pintaFeixes(t: number, luz: number, quente: boolean): void {
    const img = quente ? raioQuente : raio
    ctx.globalCompositeOperation = 'lighter'
    for (const f of feixes) {
      const a = (0.05 + 0.035 * Math.sin(t * f.ritmo * 6.3 + f.fase)) * luz
      if (a <= 0.005) continue
      ctx.globalAlpha = a
      ctx.save()
      ctx.translate((f.x + Math.sin(t * 0.03 + f.fase) * 0.015) * w, -h * 0.05)
      ctx.rotate(f.inclina)
      ctx.drawImage(img, -f.larg * w * 0.5, 0, f.larg * w, h * 1.35)
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  function pintaBruma(t: number, ritmo: number): void {
    const bh = h * 0.24
    const bw = Math.max(w, bh * 4)
    for (let camada = 0; camada < 2; camada++) {
      const vel = (camada ? 9 : 5) * ritmo
      const off = (((t * vel) % bw) + bw) % bw
      ctx.globalAlpha = camada ? 0.11 : 0.16
      const y = h - bh * (camada ? 0.85 : 1)
      ctx.drawImage(bruma, -off, y, bw, bh)
      ctx.drawImage(bruma, bw - off, y, bw, bh)
    }
  }

  function pintaVagas(dt: number, t: number, ritmo: number, vaga: number, clima: Clima): void {
    ctx.globalCompositeOperation = 'lighter'
    const m = c.mouse
    for (const v of vagas) {
      v.vx += aleatorio(-14, 14) * dt * ritmo
      v.vy += aleatorio(-14, 14) * dt * ritmo
      if (m.ativo) afastaDoMouse(v, m, dt)
      const lim = 14 * ritmo
      v.vx = Math.max(-lim, Math.min(lim, v.vx * 0.99))
      v.vy = Math.max(-lim, Math.min(lim, v.vy * 0.99))
      v.x += v.vx * dt
      v.y += v.vy * dt
      if (v.x < -20) v.x = w + 20
      else if (v.x > w + 20) v.x = -20
      if (v.y < h * 0.15) v.vy += 6 * dt
      else if (v.y > h + 10) v.y = h * 0.4
      const pulso = 0.5 + 0.5 * Math.sin(t * v.ritmo * 6.3 * (clima === 'combate' ? 1.4 : 1) + v.fase)
      const a = (0.12 + 0.6 * pulso * pulso) * vaga
      const quente = v.quente || clima === 'descanso'
      const s = 16 * v.tam * (0.75 + 0.35 * pulso)
      ctx.globalAlpha = a
      ctx.drawImage(quente ? brilhoQuente : brilhoFrio, v.x - s, v.y - s, s * 2, s * 2)
      ctx.globalAlpha = a * 0.9
      ctx.drawImage(nucleo, v.x - 2, v.y - 2, 4, 4)
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  function pintaFolhas(dt: number, ritmo: number, clima: Clima): void {
    const vento = clima === 'combate' ? 30 : 8
    for (const f of caindo) {
      if (!f.viva) {
        f.espera -= dt * (clima === 'luto' ? 0.4 : 1)
        if (f.espera <= 0) nasce(f)
        continue
      }
      f.y += f.vy * dt * ritmo
      f.fase += dt * 1.6 * ritmo
      f.ang += f.giro * dt * ritmo
      const x = f.x + Math.sin(f.fase) * f.balanco
      f.x += vento * dt
      if (f.y > h + 24 || f.x > w + 40) {
        f.viva = false
        f.espera = aleatorio(4, 12)
        continue
      }
      ctx.globalAlpha = clima === 'luto' ? 0.45 : 0.75
      ctx.save()
      ctx.translate(x, f.y)
      ctx.rotate(f.ang)
      ctx.scale(f.tam, f.tam * (0.45 + 0.55 * Math.abs(Math.cos(f.fase * 0.8))))
      ctx.drawImage(folhas[f.tipo] ?? padrao, -14, -8)
      ctx.restore()
    }
  }

  return {
    redimensiona(nw, nh) {
      for (const v of vagas) {
        v.x = (v.x / Math.max(1, w)) * nw
        v.y = (v.y / Math.max(1, h)) * nh
      }
      w = nw
      h = nh
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      const clima = c.clima()
      const ritmo = RITMO[clima]
      if (!shader) {
        pintaFeixes(t, LUZ[clima], clima === 'descanso')
        pintaBruma(t, ritmo)
      }
      pintaFolhas(dt, ritmo, clima)
      pintaVagas(dt, t, ritmo, VAGA[clima], clima)
      ctx.globalAlpha = 1
    },
  }
}

/* ---------- FRENTE ---------- */

function frente(c: ContextoAmbiente): PintorAmbiente {
  const { ctx } = c
  let w = c.w
  let h = c.h
  if (c.densidade <= 0) return { quadro: () => undefined }
  const n = c.intensidade === 'epico' ? 3 : 1
  const img = folha(c.cor('blood', 0.85), c.cor('blood-dim', 0.9))
  const caindo: Folha[] = []
  for (let i = 0; i < n; i++) {
    caindo.push({
      x: 0,
      y: 0,
      vy: 0,
      ang: 0,
      giro: 0,
      balanco: 0,
      fase: 0,
      tam: 1,
      tipo: 0,
      viva: false,
      espera: aleatorio(6, 16),
    })
  }
  let sujo = false
  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
    },
    quadro(dt) {
      if (sujo) ctx.clearRect(0, 0, w, h)
      sujo = false
      const clima = c.clima()
      if (clima === 'luto') return
      const ritmo = RITMO[clima]
      for (const f of caindo) {
        if (!f.viva) {
          f.espera -= dt
          if (f.espera > 0) continue
          f.viva = true
          f.x = aleatorio(0.05, 0.75) * w
          f.y = -30
          f.vy = aleatorio(45, 70)
          f.ang = Math.random() * 6.3
          f.giro = aleatorio(-1.2, 1.2)
          f.balanco = aleatorio(40, 80)
          f.fase = Math.random() * 6.3
          f.tam = aleatorio(1.1, 1.6)
        }
        f.y += f.vy * dt * ritmo
        f.fase += dt * 1.3 * ritmo
        f.ang += f.giro * dt * ritmo
        f.x += 12 * dt
        if (f.y > h + 40) {
          f.viva = false
          f.espera = aleatorio(10, 24)
          continue
        }
        sujo = true
        ctx.globalAlpha = 0.55
        ctx.save()
        ctx.translate(f.x + Math.sin(f.fase) * f.balanco, f.y)
        ctx.rotate(f.ang)
        ctx.scale(f.tam, f.tam * (0.45 + 0.55 * Math.abs(Math.cos(f.fase * 0.8))))
        ctx.drawImage(img, -14, -8)
        ctx.restore()
      }
      ctx.globalAlpha = 1
    },
  }
}

const ambiente: Ambiente = {
  fundo: comCeu(CEU, comPassagem(comPassagem(fundo, animais), vinhas)),
  frente,
  miniatura: comCeu(CEU, fundo),
}

export default ambiente
