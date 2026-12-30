import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import { taverna } from './passes'
import { bloco } from './block'
import CEU from './sky'

/* ---------- RITMO POR CLIMA ---------- */

type Ritmo = { vel: number; vivas: number; fogo: number; fumaca: number; quente: number }

const RITMO: Record<Clima, Ritmo> = {
  normal: { vel: 1, vivas: 1, fogo: 1, fumaca: 1, quente: 0.25 },
  combate: { vel: 1.7, vivas: 1, fogo: 1.25, fumaca: 1.3, quente: 0.7 },
  descanso: { vel: 0.6, vivas: 0.7, fogo: 1.15, fumaca: 0.7, quente: 0 },
  luto: { vel: 0.5, vivas: 0.3, fogo: 0.55, fumaca: 0.5, quente: 0 },
}

const BRASAS_BASE = 40
const FUMACA_BASE = 8
const AREA_REF = 1366 * 768

/* ---------- DESENHOS PRONTOS ---------- */

function tela(w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  const g = cv.getContext('2d')
  if (g) pinta(g)
  return cv
}

function brilho(c: ContextoAmbiente, nucleo: TokenCor, halo: TokenCor): HTMLCanvasElement {
  return tela(32, 32, (g) => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, c.cor('fg', 0.95))
    r.addColorStop(0.12, c.cor(nucleo, 0.95))
    r.addColorStop(0.35, c.cor(halo, 0.45))
    r.addColorStop(1, c.cor(halo, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
  })
}

function nuvem(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, c.cor('fg3', 0.22))
    r.addColorStop(0.5, c.cor('fg3', 0.09))
    r.addColorStop(1, c.cor('fg3', 0))
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
  })
}

function lareira(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(160, 80, (g) => {
    const r = g.createRadialGradient(80, 92, 4, 80, 92, 96)
    r.addColorStop(0, c.cor('gold2', 0.34))
    r.addColorStop(0.25, c.cor('blood2', 0.24))
    r.addColorStop(0.6, c.cor('blood', 0.1))
    r.addColorStop(1, c.cor('blood', 0))
    g.fillStyle = r
    g.fillRect(0, 0, 160, 80)
  })
}

function vinheta(c: ContextoAmbiente, w: number, h: number): HTMLCanvasElement {
  const lw = Math.max(32, w / 6)
  const lh = Math.max(32, h / 6)
  return tela(lw, lh, (g) => {
    const r = g.createRadialGradient(
      lw / 2,
      lh * 0.62,
      Math.min(lw, lh) * 0.25,
      lw / 2,
      lh * 0.55,
      Math.max(lw, lh) * 0.75,
    )
    r.addColorStop(0, c.cor('bg', 0))
    r.addColorStop(0.7, c.cor('bg', 0.35))
    r.addColorStop(1, c.cor('bg', 0.75))
    g.fillStyle = r
    g.fillRect(0, 0, lw, lh)
  })
}

/* ---------- CHAMA: OSCILACAO SUAVE E IRREGULAR ---------- */

type Chama = { atual: number; alvo: number; troca: number }

function passaChama(f: Chama, dt: number, t: number): number {
  f.troca -= dt
  if (f.troca <= 0) {
    f.troca = 0.4 + Math.random() * 0.7
    f.alvo = 0.72 + Math.random() * 0.28
  }
  f.atual += (f.alvo - f.atual) * Math.min(1, dt * 2.6)
  const ondas = Math.sin(t * 1.7) * 0.04 + Math.sin(t * 2.9 + 1.3) * 0.03 + Math.sin(t * 0.63 + 2.1) * 0.05
  return Math.max(0.5, Math.min(1.1, f.atual + ondas))
}

/* ---------- PINTOR ---------- */

type Brasa = {
  x: number
  y: number
  vx: number
  vy: number
  vida: number
  total: number
  tam: number
  fase: number
  freq: number
  cor: number
  viva: boolean
}
type Fumo = { x: number; y: number; vy: number; vida: number; total: number; tam: number; fase: number; viva: boolean }

function repele(b: Brasa, m: ContextoAmbiente['mouse'], dt: number): void {
  const dx = b.x - m.x
  const dy = b.y - m.y
  const d2 = dx * dx + dy * dy
  if (d2 >= 6400 || d2 <= 1) return
  const k = (1 - d2 / 6400) * 60 * dt
  const d = Math.sqrt(d2)
  b.x += (dx / d) * k
  b.y += (dy / d) * k
}

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const { ctx } = c
  let w = c.w
  let h = c.h
  const densa = c.densidade
  const epico = c.intensidade === 'epico'
  const shader = !!c.ceu
  const brilhos = [
    brilho(c, 'gold2', 'blood2'),
    brilho(c, 'gold2', 'gold'),
    brilho(c, 'blood2', 'blood'),
    brilho(c, 'fg3', 'fg3'),
  ]
  const fumo = nuvem(c)
  const fogo = lareira(c)
  let vin = vinheta(c, w, h)
  const chama: Chama = { atual: 0.85, alvo: 0.85, troca: 0 }
  const lado: Chama = { atual: 0.8, alvo: 0.8, troca: 0.3 }

  const escala = () => Math.max(0.3, Math.min(1, Math.sqrt((w * h) / AREA_REF)))
  const nBrasas = Math.round(BRASAS_BASE * densa)
  const nFumo = Math.round(FUMACA_BASE * Math.min(densa, 1.6))
  const brasas: Brasa[] = Array.from({ length: nBrasas }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    vida: 0,
    total: 1,
    tam: 1,
    fase: 0,
    freq: 1,
    cor: 0,
    viva: false,
  }))
  const fumos: Fumo[] = Array.from({ length: nFumo }, () => ({
    x: 0,
    y: 0,
    vy: 0,
    vida: 0,
    total: 1,
    tam: 1,
    fase: 0,
    viva: false,
  }))
  let cota = 0

  function nasceBrasa(b: Brasa, r: Ritmo, espalhada: boolean): void {
    const centro = Math.random() < 0.65
    b.x = centro ? w * (0.5 + (Math.random() - 0.5) * 0.55) : Math.random() * w
    b.y = espalhada ? h * (0.35 + Math.random() * 0.7) : h + 6 + Math.random() * 20
    b.vx = (Math.random() - 0.5) * 14
    b.vy = -(22 + Math.random() * 48)
    b.total = 4 + Math.random() * 6
    b.vida = espalhada ? b.total * Math.random() : b.total
    b.tam = 0.8 + Math.random() * (epico ? 2 : 1.5)
    b.fase = Math.random() * Math.PI * 2
    b.freq = 0.6 + Math.random() * 1.6
    b.cor = r === RITMO.luto ? 3 : Math.floor(Math.random() * 3)
    b.viva = true
  }

  function nasceFumo(f: Fumo, espalhado: boolean): void {
    f.x = w * (0.2 + Math.random() * 0.6)
    f.y = espalhado ? h * (0.5 + Math.random() * 0.5) : h + 40
    f.vy = -(8 + Math.random() * 10)
    f.total = 9 + Math.random() * 8
    f.vida = espalhado ? f.total * Math.random() : f.total
    f.tam = (90 + Math.random() * 120) * escala()
    f.fase = Math.random() * Math.PI * 2
    f.viva = true
  }

  for (const b of brasas) nasceBrasa(b, RITMO.normal, true)
  for (const f of fumos) nasceFumo(f, true)

  function luz(k: number, kLado: number, r: Ritmo): void {
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = Math.min(1, 0.85 * k * r.fogo)
    const lw = w * 1.5
    const lh = h * 0.62
    ctx.drawImage(fogo, (w - lw) / 2, h - lh, lw, lh)
    if (epico) {
      ctx.globalAlpha = Math.min(1, 0.4 * kLado * r.fogo)
      ctx.drawImage(fogo, -w * 0.35, h * 0.55, w * 0.8, h * 0.5)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = Math.max(0, Math.min(1, 1.35 - k * 0.6))
    ctx.drawImage(vin, 0, 0, w, h)
  }

  function passaFumo(dt: number, t: number, r: Ritmo): void {
    for (const f of fumos) {
      if (!f.viva) continue
      f.vida -= dt
      if (f.vida <= 0) {
        nasceFumo(f, false)
        continue
      }
      f.y += f.vy * r.vel * dt
      const x = f.x + Math.sin(t * 0.21 + f.fase) * 30
      const p = f.vida / f.total
      const a = Math.min(1, (1 - p) * 4) * Math.min(1, p * 2) * 0.55 * r.fumaca
      if (a <= 0.01) continue
      const s = f.tam * (1.6 - p * 0.6)
      ctx.globalAlpha = a
      ctx.drawImage(fumo, x - s / 2, f.y - s / 2, s, s)
    }
  }

  function passaBrasas(dt: number, t: number, r: Ritmo): void {
    ctx.globalCompositeOperation = 'lighter'
    const limite = Math.round(brasas.length * r.vivas)
    const m = c.mouse
    for (let i = 0; i < brasas.length; i++) {
      const b = brasas[i]
      if (!b) continue
      if (!b.viva) {
        if (i < limite && cota > 0) {
          cota--
          nasceBrasa(b, r, false)
        }
        continue
      }
      b.vida -= dt
      if (b.vida <= 0 || b.y < -20) {
        b.viva = false
        continue
      }
      b.vy -= 4 * dt
      b.x += (b.vx + Math.sin(t * b.freq + b.fase) * 16) * r.vel * dt
      b.y += b.vy * r.vel * dt
      if (m.ativo) repele(b, m, dt)
      desenhaBrasa(b, t, r)
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  function desenhaBrasa(b: Brasa, t: number, r: Ritmo): void {
    const p = b.vida / b.total
    const pisca = 0.75 + Math.sin(t * b.freq * 2.2 + b.fase) * 0.25
    ctx.globalAlpha = Math.max(0, Math.min(1, p * 1.6) * pisca * (r === RITMO.luto ? 0.5 : 1))
    const s = b.tam * 7
    const img = brilhos[b.cor] ?? brilhos[0]
    if (img) ctx.drawImage(img, b.x - s / 2, b.y - s / 2, s, s)
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      vin = vinheta(c, w, h)
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      if (densa <= 0) return
      const r = RITMO[c.clima()]
      const k = passaChama(chama, dt, t)
      const kLado = passaChama(lado, dt, t + 7)
      cota = Math.min(cota + dt * brasas.length * 0.18 * r.vel, 4)
      if (!shader) {
        luz(k, kLado, r)
        passaFumo(dt, t, r)
      }
      passaBrasas(dt, t, r)
      if (r.quente > 0 && !shader) {
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = r.quente * 0.12 * k
        ctx.drawImage(fogo, -w * 0.25, h * 0.2, w * 1.5, h * 0.9)
        ctx.globalCompositeOperation = 'source-over'
      }
      ctx.globalAlpha = 1
    },
    fim() {
      brasas.length = 0
      fumos.length = 0
    },
  }
}

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, taverna)), miniatura: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
