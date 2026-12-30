import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import { maquinas } from './passes'
import CEU from './sky'

/* ---------- RITMO POR CLIMA ---------- */

type Ritmo = { giro: number; vapor: number; lampiao: number; faiscas: number }

const RITMO: Record<Clima, Ritmo> = {
  normal: { giro: 1, vapor: 1, lampiao: 1, faiscas: 1 },
  combate: { giro: 2.4, vapor: 1.6, lampiao: 1.3, faiscas: 2.2 },
  descanso: { giro: 0.45, vapor: 0.6, lampiao: 1.1, faiscas: 0.3 },
  luto: { giro: 0.08, vapor: 0.35, lampiao: 0.55, faiscas: 0 },
}

const VAPOR_BASE = 28
const JATO = 10
const FAISCAS = 16

/* ---------- DESENHOS PRONTOS ---------- */

function tela(w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  const g = cv.getContext('2d')
  if (g) pinta(g)
  return cv
}

function engrenagem(c: ContextoAmbiente, dentes: number, cor: TokenCor): HTMLCanvasElement {
  const t = 512
  return tela(t, t, (g) => {
    const m = t / 2
    const ro = m - 4
    const ri = ro * 0.84
    const passo = (Math.PI * 2) / dentes
    g.beginPath()
    for (let i = 0; i < dentes; i++) {
      const a = i * passo
      const pts: [number, number][] = [
        [ri, a - passo * 0.3],
        [ro, a - passo * 0.18],
        [ro, a + passo * 0.18],
        [ri, a + passo * 0.3],
      ]
      pts.forEach(([r, ang], k) => {
        const x = m + Math.cos(ang) * r
        const y = m + Math.sin(ang) * r
        if (i === 0 && k === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      })
    }
    g.closePath()
    g.moveTo(m + ri * 0.62, m)
    g.arc(m, m, ri * 0.62, 0, Math.PI * 2, true)
    g.fillStyle = c.cor(cor, 0.5)
    g.fill('evenodd')
    g.fillStyle = c.cor(cor, 0.5)
    for (let k = 0; k < 6; k++) {
      g.save()
      g.translate(m, m)
      g.rotate((k / 6) * Math.PI * 2)
      g.fillRect(-ri * 0.06, 0, ri * 0.12, ri * 0.64)
      g.restore()
    }
    g.beginPath()
    g.arc(m, m, ri * 0.18, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = c.cor('bg', 0.9)
    g.beginPath()
    g.arc(m, m, ri * 0.07, 0, Math.PI * 2)
    g.fill()
  })
}

function nuvem(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, c.cor(c.claro ? 'line2' : 'fg2', 0.3))
    r.addColorStop(0.5, c.cor(c.claro ? 'line2' : 'fg3', 0.12))
    r.addColorStop(1, c.cor(c.claro ? 'line2' : 'fg3', 0))
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
  })
}

function lampiao(c: ContextoAmbiente): HTMLCanvasElement {
  return tela(160, 80, (g) => {
    const r = g.createRadialGradient(80, -10, 4, 80, -10, 100)
    r.addColorStop(0, c.cor('gold2', 0.3))
    r.addColorStop(0.35, c.cor('warn', 0.14))
    r.addColorStop(1, c.cor('warn', 0))
    g.fillStyle = r
    g.fillRect(0, 0, 160, 80)
  })
}

/* ---------- PINTOR ---------- */

type Roda = { img: HTMLCanvasElement; x: number; y: number; r: number; vel: number; ang: number }
type Nuvem = { x: number; y: number; vx: number; vy: number; vida: number; total: number; tam: number; fase: number }
type Faisca = { x: number; y: number; vx: number; vy: number; vida: number }

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const { ctx } = c
  let w = c.w
  let h = c.h
  const densa = c.densidade
  const epico = c.intensidade === 'epico'
  const shader = !!c.ceu
  const grande = engrenagem(c, 18, 'line2')
  const media = engrenagem(c, 12, 'gold')
  const pequena = engrenagem(c, 9, 'line2')
  const fumo = nuvem(c)
  const luz = lampiao(c)
  const corFaisca = c.cor('gold2', 1)
  const rodas: Roda[] = []

  function engata(pai: Roda, img: HTMLCanvasElement, r: number, ang: number): Roda {
    const d = (pai.r + r) * 0.86
    return {
      img,
      x: pai.x + Math.cos(ang) * d,
      y: pai.y + Math.sin(ang) * d,
      r,
      vel: (-pai.vel * pai.r) / r,
      ang: ang * 3,
    }
  }

  function monta(): void {
    const b = Math.min(w, h)
    const rg = b * 0.32
    const rm = b * 0.18
    const rp = b * 0.11
    rodas.length = 0
    const topo: Roda = { img: grande, x: w + rg * 0.25, y: -rg * 0.2, r: rg, vel: 0.05, ang: 0 }
    const topo2 = engata(topo, media, rm, 2.2)
    const esquerda: Roda = { img: grande, x: -rg * 0.45, y: h * 0.52, r: rg * 0.85, vel: -0.04, ang: 0.4 }
    const esquerda2 = engata(esquerda, media, rm * 0.9, -0.7)
    const baixo: Roda = { img: media, x: w - rm * 0.2, y: h + rm * 0.15, r: rm * 1.2, vel: 0.06, ang: 0.1 }
    rodas.push(
      topo,
      topo2,
      engata(topo2, pequena, rp, 2.6),
      esquerda,
      esquerda2,
      baixo,
      engata(baixo, pequena, rp, -2.3),
    )
    if (epico) {
      rodas.push(engata(esquerda2, pequena, rp * 0.8, -0.2), engata(esquerda, pequena, rp, 0.9))
    }
  }
  monta()

  const nuvens: Nuvem[] = Array.from({ length: Math.round(VAPOR_BASE * densa) }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    vida: 0,
    total: 1,
    tam: 1,
    fase: 0,
  }))
  const faiscas: Faisca[] = epico ? Array.from({ length: FAISCAS }, () => ({ x: 0, y: 0, vx: 0, vy: 0, vida: 0 })) : []
  let proximaFaisca = 4
  const respiros = [0.08, 0.3, 0.5, 0.7, 0.92]
  const jato: Nuvem[] = Array.from({ length: epico ? JATO : Math.round(JATO / 2) }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    vida: 0,
    total: 1,
    tam: 1,
    fase: 0,
  }))
  let proximoJato = 2 + Math.random() * 3

  function nasceNuvem(n: Nuvem, espalhada: boolean, i: number): void {
    const base = respiros[i % respiros.length] ?? 0.5
    n.x = w * (base + (Math.random() - 0.5) * 0.08)
    n.y = espalhada ? h * (0.4 + Math.random() * 0.6) : h + 30
    n.vy = -(18 + Math.random() * 22)
    n.total = 6 + Math.random() * 5
    n.vida = espalhada ? n.total * Math.random() : n.total
    n.tam = (70 + Math.random() * 90) * Math.max(0.4, Math.min(1, w / 1366))
    n.fase = Math.random() * Math.PI * 2
  }
  nuvens.forEach((n, i) => nasceNuvem(n, true, i))

  function passaRodas(dt: number, r: Ritmo): void {
    for (const roda of rodas) {
      roda.ang += roda.vel * r.giro * dt
      ctx.save()
      ctx.translate(roda.x, roda.y)
      ctx.rotate(roda.ang)
      ctx.globalAlpha = 0.4
      ctx.drawImage(roda.img, -roda.r, -roda.r, roda.r * 2, roda.r * 2)
      ctx.restore()
    }
  }

  function passaVapor(dt: number, t: number, r: Ritmo): void {
    const n = Math.round(nuvens.length * Math.min(1, r.vapor))
    for (let i = 0; i < n; i++) {
      const v = nuvens[i]
      if (!v) continue
      v.vida -= dt * Math.max(0.6, r.vapor)
      if (v.vida <= 0) {
        nasceNuvem(v, false, i)
        continue
      }
      v.y += v.vy * dt
      const p = v.vida / v.total
      const s = v.tam * (1.8 - p)
      ctx.globalAlpha = Math.min(1, (1 - p) * 3) * Math.min(1, p * 1.6) * 0.75
      ctx.drawImage(fumo, v.x + Math.sin(t * 0.4 + v.fase) * 20 - s / 2, v.y - s / 2, s, s)
    }
  }

  function disparaJato(): void {
    const base = respiros[Math.floor(Math.random() * respiros.length)] ?? 0.5
    const sorte = Math.random()
    let lado = 0
    if (sorte < 0.22) lado = -1
    else if (sorte < 0.45) lado = 1
    const altura = h * (0.25 + Math.random() * 0.45)
    jato.forEach((v, i) => {
      v.x = lado ? w / 2 + lado * (w / 2 + 20) : w * base + (Math.random() - 0.5) * 30
      v.y = lado ? altura + (Math.random() - 0.5) * 16 : h + 20
      v.vx = lado ? -lado * (220 + Math.random() * 160) : 0
      v.vy = lado ? -(10 + Math.random() * 30) : -(160 + Math.random() * 140)
      v.total = 1.6 + Math.random() * 1.2
      v.vida = v.total + i * 0.13
      v.tam = (90 + Math.random() * 110) * Math.max(0.5, Math.min(1.2, w / 1366))
      v.fase = Math.random() * Math.PI * 2
    })
  }

  function passaJato(dt: number, t: number, r: Ritmo): void {
    if (!jato.length) return
    proximoJato -= dt * r.vapor
    if (proximoJato <= 0) {
      proximoJato = 3.5 + Math.random() * 4
      disparaJato()
    }
    for (const v of jato) {
      if (v.vida <= 0) continue
      v.vida -= dt
      if (v.vida > v.total) continue
      v.vy *= 1 - dt * 0.8
      v.vx *= 1 - dt * 1.1
      v.y += v.vy * dt
      v.x += v.vx * dt
      const p = Math.max(0, v.vida / v.total)
      const s = v.tam * (2.2 - p * 1.4)
      ctx.globalAlpha = Math.min(1, p * 1.4, (1 - p) * 5) * (c.claro ? 0.4 : 0.7)
      ctx.drawImage(fumo, v.x + Math.sin(t * 0.8 + v.fase) * 26 - s / 2, v.y - s / 2, s, s)
    }
  }

  function passaLuz(t: number, r: Ritmo): void {
    const tremula = 0.9 + Math.sin(t * 7.3) * 0.04 + Math.sin(t * 3.1) * 0.05
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = Math.min(1, 0.8 * tremula * r.lampiao)
    ctx.drawImage(luz, w * 0.1, 0, w * 0.8, h * 0.55)
    ctx.globalCompositeOperation = 'source-over'
  }

  function passaFaiscas(dt: number, r: Ritmo): void {
    if (!faiscas.length) return
    proximaFaisca -= dt * r.faiscas
    if (proximaFaisca <= 0) {
      proximaFaisca = 5 + Math.random() * 7
      const ox = w * 0.86
      const oy = h * 0.82
      for (const f of faiscas) {
        f.x = ox
        f.y = oy
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6
        const v = 120 + Math.random() * 180
        f.vx = Math.cos(a) * v
        f.vy = Math.sin(a) * v
        f.vida = 0.5 + Math.random() * 0.6
      }
    }
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = corFaisca
    ctx.lineWidth = 1.4
    for (const f of faiscas) {
      if (f.vida <= 0) continue
      f.vida -= dt
      f.vy += 420 * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      ctx.globalAlpha = Math.max(0, Math.min(1, f.vida * 2))
      ctx.beginPath()
      ctx.moveTo(f.x, f.y)
      ctx.lineTo(f.x - f.vx * 0.025, f.y - f.vy * 0.025)
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      monta()
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      if (densa <= 0) return
      const r = RITMO[c.clima()]
      if (!shader) {
        passaLuz(t, r)
        passaRodas(dt, r)
        passaVapor(dt, t, r)
      }
      passaJato(dt, t, r)
      passaFaiscas(dt, r)
      ctx.globalAlpha = 1
    },
    fim() {
      nuvens.length = 0
      jato.length = 0
      faiscas.length = 0
      rodas.length = 0
    },
  }
}

const ambiente: Ambiente = { fundo: comCeu(CEU, comPassagem(fundo, maquinas)), miniatura: comCeu(CEU, fundo) }

export default ambiente
