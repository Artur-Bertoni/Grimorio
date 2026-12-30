import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import { riquezas } from './passes'
import { bloco } from './block'
import CEU from './sky'

/* ---------- RITMO POR CLIMA ---------- */

type Ritmo = { vel: number; vivas: number; brilhos: number; raios: number; moedas: number; cor: TokenCor }

const RITMO: Record<Clima, Ritmo> = {
  normal: { vel: 1, vivas: 1, brilhos: 1, raios: 1, moedas: 1, cor: 'gold' },
  combate: { vel: 1.7, vivas: 1, brilhos: 1.4, raios: 0.6, moedas: 1.6, cor: 'blood2' },
  descanso: { vel: 0.55, vivas: 0.7, brilhos: 0.8, raios: 1.25, moedas: 0.5, cor: 'gold' },
  luto: { vel: 0.4, vivas: 0.35, brilhos: 0.2, raios: 0.4, moedas: 0.1, cor: 'fg3' },
}

const POEIRA_BASE = 42
const BRILHOS_BASE = 10
const MOEDAS_EQUILIBRADO = 7
const MOEDAS_EPICO = 14

/* ---------- DESENHOS PRONTOS ---------- */

function tela(w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  const g = cv.getContext('2d')
  if (g) pinta(g)
  return cv
}

function centelha(c: ContextoAmbiente, cor: TokenCor): HTMLCanvasElement {
  return tela(48, 48, (g) => {
    const r = g.createRadialGradient(24, 24, 0, 24, 24, 12)
    r.addColorStop(0, c.cor('fg', 1))
    r.addColorStop(0.35, c.cor(cor, 0.7))
    r.addColorStop(1, c.cor(cor, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 48, 48)
    g.fillStyle = c.cor(cor, 0.9)
    g.beginPath()
    g.moveTo(24, 0)
    g.quadraticCurveTo(26, 22, 48, 24)
    g.quadraticCurveTo(26, 26, 24, 48)
    g.quadraticCurveTo(22, 26, 0, 24)
    g.quadraticCurveTo(22, 22, 24, 0)
    g.fill()
    g.fillStyle = c.cor('fg', 1)
    g.beginPath()
    g.arc(24, 24, 2.4, 0, Math.PI * 2)
    g.fill()
  })
}

function raio(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(64, 256, (g) => {
    const l = g.createLinearGradient(0, 0, 64, 0)
    l.addColorStop(0, c.cor('gold2', 0))
    l.addColorStop(0.5, c.cor('gold2', 0.16))
    l.addColorStop(1, c.cor('gold2', 0))
    g.fillStyle = l
    g.fillRect(0, 0, 64, 256)
    const v = g.createLinearGradient(0, 0, 0, 256)
    v.addColorStop(0, c.cor('bg', 0))
    v.addColorStop(1, c.cor('bg', 1))
    g.globalCompositeOperation = 'destination-out'
    g.fillStyle = v
    g.fillRect(0, 0, 64, 256)
  })
}

function tesouro(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(256, 96, (g) => {
    const r = g.createRadialGradient(128, 110, 4, 128, 110, 140)
    r.addColorStop(0, c.cor('gold2', 0.32))
    r.addColorStop(0.4, c.cor('gold', 0.14))
    r.addColorStop(1, c.cor('gold', 0))
    g.fillStyle = r
    g.fillRect(0, 0, 256, 96)
  })
}

function moedaPronta(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(64, 64, (g) => {
    const r = g.createRadialGradient(24, 22, 2, 32, 32, 30)
    r.addColorStop(0, c.cor('fg', 1))
    r.addColorStop(0.3, c.cor('gold2', 1))
    r.addColorStop(0.75, c.cor('gold', 1))
    r.addColorStop(1, c.cor('warn', 1))
    g.fillStyle = r
    g.beginPath()
    g.arc(32, 32, 30, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = c.cor('warn', 0.9)
    g.lineWidth = 3
    g.beginPath()
    g.arc(32, 32, 22, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = c.cor('warn', 0.8)
    g.beginPath()
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2
      const rr = k % 2 ? 6 : 13
      const x = 32 + Math.cos(a) * rr
      const y = 32 + Math.sin(a) * rr
      if (k === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.closePath()
    g.fill()
  })
}

/* ---------- PINTOR ---------- */

type Grao = { x: number; y: number; vx: number; vy: number; tam: number; fase: number; freq: number }
type Brilho = { x: number; y: number; vida: number; total: number; tam: number; espera: number }
type Moeda = {
  x: number
  y: number
  vy: number
  giro: number
  fase: number
  tam: number
  perto: number
  espera: number
}

function novaMoeda(): Moeda {
  return { x: 0, y: -40, vy: 0, giro: 0, fase: 0, tam: 6, perto: 1, espera: Math.random() * 10 }
}

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const { ctx } = c
  let w = c.w
  let h = c.h
  const densa = c.densidade
  const epico = c.intensidade === 'epico'
  const shader = !!c.ceu
  const faisca: Record<string, HTMLCanvasElement> = {
    gold: centelha(c, 'gold'),
    blood2: centelha(c, 'blood2'),
    fg3: centelha(c, 'fg3'),
  }
  const feixe = raio(c)
  const brasido = tesouro(c)
  const moeda = moedaPronta(c)
  const corGrao: Record<string, string> = {
    gold: c.cor('gold2', 0.8),
    blood2: c.cor('blood2', 0.7),
    fg3: c.cor('fg3', 0.5),
  }

  const graos: Grao[] = Array.from({ length: Math.round(POEIRA_BASE * densa) }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tam: 1,
    fase: 0,
    freq: 1,
  }))
  const brilhos: Brilho[] = Array.from({ length: Math.round(BRILHOS_BASE * densa) }, () => ({
    x: 0,
    y: 0,
    vida: 0,
    total: 1,
    tam: 1,
    espera: Math.random() * 4,
  }))
  const quantas = Math.round((epico ? MOEDAS_EPICO : MOEDAS_EQUILIBRADO) * Math.min(densa, 1.5))
  const moedas: Moeda[] = Array.from({ length: quantas }, novaMoeda)

  function nasceGrao(g: Grao, espalhado: boolean): void {
    g.x = Math.random() * w
    g.y = espalhado ? Math.random() * h : h + 6
    g.vx = (Math.random() - 0.5) * 8
    g.vy = -(4 + Math.random() * 10)
    g.tam = 0.8 + Math.random() * 1.8
    g.fase = Math.random() * Math.PI * 2
    g.freq = 0.3 + Math.random() * 0.8
  }
  for (const g of graos) nasceGrao(g, true)

  function nasceMoeda(m: Moeda): void {
    m.perto = Math.random() < 0.35 ? 1 : 0.55
    m.x = w * (0.04 + Math.random() * 0.92)
    m.y = -24
    m.vy = (70 + Math.random() * 60) * m.perto
    m.giro = 3 + Math.random() * 5
    m.fase = Math.random() * Math.PI
    m.tam = (6 + Math.random() * 6) * m.perto
  }

  function luzes(t: number, r: Ritmo): void {
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 3; i++) {
      const x = w * (0.15 + i * 0.3) + Math.sin(t * 0.07 + i * 2) * w * 0.05
      ctx.save()
      ctx.translate(x, -20)
      ctx.rotate(0.38)
      ctx.globalAlpha = Math.min(1, (0.55 + Math.sin(t * 0.21 + i) * 0.25) * r.raios)
      ctx.drawImage(feixe, -w * 0.06, 0, w * 0.12, h * 1.3)
      ctx.restore()
    }
    ctx.globalAlpha = Math.min(1, (0.75 + Math.sin(t * 0.5) * 0.1) * r.raios)
    ctx.drawImage(brasido, -w * 0.1, h * 0.72, w * 1.2, h * 0.32)
  }

  function passaGraos(dt: number, t: number, r: Ritmo): void {
    const n = Math.round(graos.length * r.vivas)
    ctx.fillStyle = corGrao[r.cor] ?? corGrao.gold ?? ''
    for (let i = 0; i < n; i++) {
      const g = graos[i]
      if (!g) continue
      g.x += (g.vx + Math.sin(t * g.freq + g.fase) * 10) * r.vel * dt
      g.y += g.vy * r.vel * dt
      if (g.y < -6 || g.x < -10 || g.x > w + 10) nasceGrao(g, false)
      ctx.globalAlpha = 0.5 + Math.sin(t * g.freq * 4 + g.fase) * 0.45
      ctx.fillRect(g.x, g.y, g.tam, g.tam)
    }
  }

  function passaBrilhos(dt: number, r: Ritmo): void {
    const img = faisca[r.cor] ?? faisca.gold
    if (!img) return
    for (const b of brilhos) {
      if (b.vida <= 0) {
        b.espera -= dt * r.brilhos
        if (b.espera > 0) continue
        b.x = Math.random() * w
        b.y = Math.random() * h
        b.total = 0.9 + Math.random() * 0.8
        b.vida = b.total
        b.tam = 12 + Math.random() * (epico ? 22 : 14)
        b.espera = 1.2 + Math.random() * 4
      }
      b.vida -= dt
      const k = Math.sin((1 - b.vida / b.total) * Math.PI)
      const s = b.tam * k
      if (s <= 0.5) continue
      ctx.globalAlpha = k
      ctx.drawImage(img, b.x - s / 2, b.y - s / 2, s, s)
    }
  }

  function passaMoedas(dt: number, t: number, r: Ritmo): void {
    ctx.globalCompositeOperation = 'source-over'
    for (const m of moedas) {
      if (m.espera > 0) {
        m.espera -= dt * r.moedas
        if (m.espera <= 0) nasceMoeda(m)
        continue
      }
      m.y += m.vy * r.vel * dt
      if (m.y > h + 24) {
        m.espera = 2 + Math.random() * 8
        continue
      }
      const larg = Math.max(0.08, Math.abs(Math.cos(t * m.giro + m.fase)))
      ctx.globalAlpha = 0.45 + m.perto * 0.5
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.scale(larg, 1)
      ctx.drawImage(moeda, -m.tam, -m.tam, m.tam * 2, m.tam * 2)
      ctx.restore()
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
      if (!shader) luzes(t, r)
      passaGraos(dt, t, r)
      passaBrilhos(dt, r)
      passaMoedas(dt, t, r)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    },
    fim() {
      graos.length = 0
      brilhos.length = 0
      moedas.length = 0
    },
  }
}

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, riquezas)), miniatura: comCeu(CEU, fundo) }

export default { ...ambiente, bloco }
