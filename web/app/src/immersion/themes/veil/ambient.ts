import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import { atravessam } from './passes'
import CEU from './sky'
import { desenhaSigilo, SIGILOS } from './sigils'

/* ---------- SPRITES ---------- */

function tela(tam: number, pinta: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = tam
  cv.height = tam
  const g = cv.getContext('2d')
  if (g) pinta(g)
  return cv
}

function bruma(c: ContextoAmbiente, token: TokenCor, alfa: number): HTMLCanvasElement {
  return tela(256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    r.addColorStop(0, c.cor(token, alfa))
    r.addColorStop(0.35, c.cor(token, alfa * 0.62))
    r.addColorStop(0.7, c.cor(token, alfa * 0.18))
    r.addColorStop(1, c.cor(token, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 256, 256)
  })
}

function brilho(c: ContextoAmbiente, token: TokenCor): HTMLCanvasElement {
  return tela(32, (g) => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, c.cor('fg', 1))
    r.addColorStop(0.14, c.cor(token, 1))
    r.addColorStop(0.36, c.cor(token, 0.4))
    r.addColorStop(1, c.cor(token, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
  })
}

function sigilo(c: ContextoAmbiente, i: number): HTMLCanvasElement {
  return tela(128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, c.cor('blood', 0.32))
    r.addColorStop(0.6, c.cor('blood', 0.1))
    r.addColorStop(1, c.cor('blood', 0))
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
    g.strokeStyle = c.cor('blood2', 0.9)
    g.fillStyle = c.cor('blood2', 0.9)
    g.lineWidth = 1.6
    g.lineCap = 'round'
    g.lineJoin = 'round'
    desenhaSigilo(g, i, 64, 64, 50)
  })
}

/* ---------- PECAS ---------- */

type Puff = {
  bx: number
  by: number
  ax: number
  ay: number
  r: number
  asp: number
  fase: number
  vel: number
  spr: number
  alfa: number
}
type Cisco = {
  x: number
  y: number
  vx: number
  vy: number
  tam: number
  fase: number
  osc: number
  tw: number
  iris: number
  iv: number
}
type Marca = {
  x: number
  y: number
  tam: number
  ang: number
  giro: number
  fase: number
  dur: number
  espera: number
  spr: number
}

const RITMO: Record<Clima, number> = { normal: 1, combate: 2.3, descanso: 0.5, luto: 0.55 }
const DENSO: Record<Clima, number> = { normal: 1, combate: 1.25, descanso: 0.85, luto: 0.7 }
const CISCOS: Record<Clima, number> = { normal: 1, combate: 1, descanso: 0.8, luto: 0.35 }
const IRIS: TokenCor[] = ['blood2', 'ok', 'fg', 'gold2']

const sorte = (a: number, b: number) => a + Math.random() * (b - a)

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const shader = !!c.ceu
  const d = c.densidade
  if (d <= 0) return { quadro: () => undefined }
  const { ctx } = c
  const epico = d > 1.5
  let w = c.w
  let h = c.h
  const escala = () => Math.max(0.35, Math.min(1, Math.sqrt((w * h) / (1280 * 800))))

  const sprBruma = [bruma(c, 'blood', 0.34), bruma(c, 'blood-dim', 0.5), bruma(c, 'blood2', 0.14), bruma(c, 'ok', 0.06)]
  const sprCinza = bruma(c, 'fg3', 0.16)
  const sprBrilho = IRIS.map((t) => brilho(c, t))
  const sprSigilo = SIGILOS.map((_, i) => sigilo(c, i))
  const corSeda = c.cor('blood2', 1)
  const corFio = c.cor('fg', 1)

  const puffs: Puff[] = Array.from({ length: epico ? 8 : 5 }, (_, i) => ({
    bx: sorte(0.05, 0.95),
    by: sorte(0.1, 0.95),
    ax: sorte(0.08, 0.2),
    ay: sorte(0.05, 0.14),
    r: sorte(0.38, 0.62),
    asp: sorte(0.55, 0.9),
    fase: sorte(0, 6.28),
    vel: sorte(0.025, 0.05),
    spr: i % 4,
    alfa: sorte(0.6, 1),
  }))

  const maxCiscos = Math.round(34 * d)
  const ciscos: Cisco[] = Array.from({ length: maxCiscos }, () => ({
    x: Math.random(), // NOSONAR
    y: Math.random(), // NOSONAR
    vx: 0,
    vy: 0,
    tam: sorte(0.8, 2.2),
    fase: sorte(0, 6.28),
    osc: sorte(0.2, 0.5),
    tw: sorte(0.5, 1.2),
    iris: sorte(0, 4),
    iv: sorte(0.08, 0.2),
  }))

  const maxMarcas = epico ? 4 : 2
  const marcas: Marca[] = Array.from({ length: maxMarcas }, (_, i) => ({
    x: 0,
    y: 0,
    tam: 0,
    ang: 0,
    giro: 0,
    fase: 1,
    dur: 1,
    espera: 1.5 + i * sorte(3, 6),
    spr: 0,
  }))

  let tempo = 0
  let ritmo = 1
  let denso = 1
  let visiveis = 1
  let cinza = 0

  function poeMarca(m: Marca): void {
    const margem = Math.max(40, w * 0.11)
    const ladoX = Math.random() < 0.5
    if (ladoX || !epico) {
      m.x = Math.random() < 0.5 ? sorte(margem * 0.35, margem) : w - sorte(margem * 0.35, margem)
      m.y = sorte(h * 0.15, h * 0.9)
    } else {
      m.x = sorte(w * 0.2, w * 0.8)
      m.y = Math.random() < 0.5 ? sorte(h * 0.06, h * 0.14) : h - sorte(h * 0.04, h * 0.1)
    }
    m.tam = Math.max(28, Math.min(110, Math.min(w, h) * 0.12)) * sorte(0.7, 1.1)
    m.ang = sorte(0, 6.28)
    m.giro = sorte(-0.08, 0.08)
    m.fase = 0
    m.dur = sorte(7, 11)
    m.spr = Math.floor(Math.random() * sprSigilo.length)
  }

  function passaClima(dt: number): void {
    const cl = c.clima()
    const k = Math.min(1, dt * 0.8)
    ritmo += (RITMO[cl] - ritmo) * k
    denso += (DENSO[cl] - denso) * k
    visiveis += (CISCOS[cl] - visiveis) * k
    cinza += ((cl === 'luto' ? 1 : 0) - cinza) * k
  }

  function desenhaBruma(): void {
    const lado = Math.max(w, h)
    for (const p of puffs) {
      const ang = tempo * p.vel + p.fase
      const x = (p.bx + p.ax * Math.sin(ang)) * w
      const y = (p.by + p.ay * Math.cos(ang * 0.7 + p.fase)) * h
      const rx = p.r * lado * (1 + 0.07 * Math.sin(ang * 1.3))
      const ry = rx * p.asp
      const a = Math.min(1, p.alfa * denso)
      const spr = sprBruma[p.spr]
      if (spr && cinza < 0.98) {
        ctx.globalAlpha = a * (1 - cinza)
        ctx.drawImage(spr, x - rx, y - ry, rx * 2, ry * 2)
      }
      if (cinza > 0.02) {
        ctx.globalAlpha = a * cinza
        ctx.drawImage(sprCinza, x - rx, y - ry, rx * 2, ry * 2)
      }
    }
  }

  function desenhaSeda(): void {
    ctx.lineCap = 'round'
    for (let i = 0; i < 2; i++) {
      const fase = tempo * (0.05 + i * 0.02) + i * 2.1
      const y0 = h * (0.3 + i * 0.4) + Math.sin(fase) * h * 0.08
      const y1 = y0 + Math.sin(fase * 1.7 + 1) * h * 0.18
      const y2 = y0 - Math.cos(fase * 1.3) * h * 0.16
      ctx.beginPath()
      ctx.moveTo(-80, y0)
      ctx.bezierCurveTo(w * 0.33, y1, w * 0.66, y2, w + 80, y0 + Math.sin(fase * 0.9) * h * 0.1)
      ctx.strokeStyle = corSeda
      ctx.globalAlpha = 0.03 * (1 - cinza)
      ctx.lineWidth = Math.min(140, h * 0.14)
      ctx.stroke()
      ctx.strokeStyle = corFio
      ctx.globalAlpha = 0.05 * (1 - cinza)
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }

  function afastaDoMouse(p: Cisco, px: number, py: number, dt: number): void {
    const m = c.mouse
    if (!m.ativo) return
    const dx = px - m.x
    const dy = py - m.y
    const q = dx * dx + dy * dy
    if (q >= 19600 || q <= 1) return
    const f = (1 - Math.sqrt(q) / 140) * 90 * dt
    const inv = 1 / Math.sqrt(q)
    p.vx += dx * inv * f
    p.vy += dy * inv * f
  }

  function moveCisco(p: Cisco, dt: number): void {
    let px = p.x * w
    let py = p.y * h
    p.vy += (-(8 + p.tam * 5) * ritmo - p.vy) * Math.min(1, dt * 2)
    p.vx *= Math.exp(-2 * dt)
    afastaDoMouse(p, px, py, dt)
    px += (p.vx + Math.sin(tempo * p.osc + p.fase) * 6) * dt
    py += p.vy * dt
    if (py < -12) py = h + 12
    if (px < -12) px = w + 12
    else if (px > w + 12) px = -12
    p.x = px / w
    p.y = py / h
  }

  function desenhaCisco(p: Cisco, dt: number): void {
    const px = p.x * w
    const py = p.y * h
    p.iris = (p.iris + p.iv * dt * ritmo) % 4
    const k = Math.floor(p.iris)
    const frac = p.iris - k
    const brilhoAqui = (0.45 + 0.35 * Math.sin(tempo * p.tw + p.fase)) * (1 - cinza * 0.6)
    const s = p.tam * 7
    const a = sprBrilho[k]
    const b = sprBrilho[(k + 1) % 4]
    if (a) {
      ctx.globalAlpha = brilhoAqui * (1 - frac)
      ctx.drawImage(a, px - s / 2, py - s / 2, s, s)
    }
    if (b) {
      ctx.globalAlpha = brilhoAqui * frac
      ctx.drawImage(b, px - s / 2, py - s / 2, s, s)
    }
  }

  function passaCiscos(dt: number): void {
    const n = Math.round(maxCiscos * escala() * visiveis)
    for (let i = 0; i < n; i++) {
      const p = ciscos[i]
      if (!p) continue
      moveCisco(p, dt)
      desenhaCisco(p, dt)
    }
  }

  function passaMarcas(dt: number): void {
    const freq = c.clima() === 'combate' ? 2 : 1
    for (const m of marcas) {
      if (m.fase >= 1) {
        m.espera -= dt * freq
        if (m.espera <= 0 && cinza < 0.5) poeMarca(m)
        continue
      }
      m.fase += dt / m.dur
      m.ang += m.giro * dt * ritmo
      if (m.fase >= 1) {
        m.espera = sorte(2, 7)
        continue
      }
      const env = Math.sin(Math.PI * m.fase)
      const spr = sprSigilo[m.spr]
      if (!spr) continue
      ctx.globalAlpha = env * env * 0.26 * (1 - cinza)
      const s = m.tam * (0.92 + 0.08 * env)
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(m.ang)
      ctx.drawImage(spr, -s / 2, -s / 2, s, s)
      ctx.restore()
    }
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
    },
    quadro(dt) {
      tempo += dt * ritmo
      passaClima(dt)
      ctx.clearRect(0, 0, w, h)
      if (!shader) {
        desenhaBruma()
        if (epico) desenhaSeda()
      }
      passaMarcas(dt)
      passaCiscos(dt)
      ctx.globalAlpha = 1
    },
    fim() {
      puffs.length = 0
      ciscos.length = 0
      marcas.length = 0
    },
  }
}

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, atravessam)), miniatura: comCeu(CEU, fundo) }

export default ambiente
