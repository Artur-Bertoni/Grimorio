import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import { ceuAlheio } from './passes'
import CEU from './sky'

/* ---------- RITMO POR CLIMA ---------- */

type Ritmo = { vel: number; esporos: number; pulso: number; brilho: number; tinta: TokenCor; nevoa: TokenCor }

const RITMO: Record<Clima, Ritmo> = {
  normal: { vel: 1, esporos: 1, pulso: 1, brilho: 1, tinta: 'gold2', nevoa: 'blood' },
  combate: { vel: 1.8, esporos: 1, pulso: 1.7, brilho: 1.25, tinta: 'blood2', nevoa: 'blood' },
  descanso: { vel: 0.45, esporos: 0.6, pulso: 0.5, brilho: 0.85, tinta: 'ok', nevoa: 'gold' },
  luto: { vel: 0.3, esporos: 0.3, pulso: 0.25, brilho: 0.45, tinta: 'fg3', nevoa: 'fg3' },
}

const ESPOROS_BASE = 22
const MAX = 60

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
    r.addColorStop(0, c.cor('fg', 0.8))
    r.addColorStop(0.16, c.cor(cor, 0.9))
    r.addColorStop(0.45, c.cor(cor, 0.22))
    r.addColorStop(1, c.cor(cor, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
  })
}

function nevoa(c: ContextoAmbiente, cor: TokenCor): HTMLCanvasElement {
  return tela(96, 96, (g) => {
    const r = g.createRadialGradient(48, 48, 0, 48, 48, 48)
    r.addColorStop(0, c.cor(cor, 0.18))
    r.addColorStop(0.55, c.cor(cor, 0.06))
    r.addColorStop(1, c.cor(cor, 0))
    g.fillStyle = r
    g.fillRect(0, 0, 96, 96)
  })
}

type Galho = { x: number; y: number; ang: number; comp: number; esp: number }

function ramo(g: CanvasRenderingContext2D, r: () => number, o: Galho, nivel: number): void {
  const { comp, esp } = o
  let px = o.x
  let py = o.y
  let a = o.ang
  const passos = 8
  g.lineWidth = esp
  g.beginPath()
  g.moveTo(px, py)
  for (let i = 0; i < passos; i++) {
    a += (r() - 0.5) * 0.5
    px += Math.cos(a) * (comp / passos)
    py += Math.sin(a) * (comp / passos)
    g.lineTo(px, py)
  }
  g.stroke()
  if (nivel <= 0) return
  const filhos = 1 + Math.round(r() * 1.4)
  for (let i = 0; i < filhos; i++)
    ramo(g, r, { x: px, y: py, ang: a + (r() - 0.5) * 1.6, comp: comp * 0.66, esp: esp * 0.66 }, nivel - 1)
}

function veias(c: ContextoAmbiente, w: number, h: number): HTMLCanvasElement {
  let s = 2654435761
  const r = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  return tela(w, h, (g) => {
    g.lineCap = 'round'
    g.lineJoin = 'round'
    const n = Math.max(4, Math.round(w / 260))
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * (w / n) + (r() - 0.5) * 80
      g.strokeStyle = c.cor(i % 3 === 2 ? 'blood2' : 'gold', 0.5)
      ramo(g, r, { x, y: h + 10, ang: -Math.PI / 2 + (r() - 0.5) * 0.8, comp: h * (0.28 + r() * 0.2), esp: 2.2 }, 4)
    }
  })
}

/* ---------- PINTOR ---------- */

function fundo(c: ContextoAmbiente): PintorAmbiente {
  const { ctx } = c
  let w = c.w
  let h = c.h
  const densa = c.densidade
  const shader = !!c.ceu
  const epico = c.intensidade === 'epico'
  if (densa <= 0) return { quadro: () => ctx.clearRect(0, 0, w, h) }
  const luzes: Partial<Record<TokenCor, HTMLCanvasElement>> = {
    gold2: brilho(c, 'gold2'),
    blood2: brilho(c, 'blood2'),
    ok: brilho(c, 'ok'),
    fg3: brilho(c, 'fg3'),
  }
  const nevoas: Partial<Record<TokenCor, HTMLCanvasElement>> = {
    blood: nevoa(c, 'blood'),
    gold: nevoa(c, 'gold'),
    fg3: nevoa(c, 'fg3'),
  }
  const ovni = ceuAlheio(c)
  let rede = shader ? null : veias(c, w, h)

  const n = Math.min(MAX, Math.round(ESPOROS_BASE * densa))
  const ex = new Float32Array(n)
  const ey = new Float32Array(n)
  const ev = new Float32Array(n)
  const ef = new Float32Array(n)
  const et = new Float32Array(n)
  const ea = new Float32Array(n)
  const eviol = new Uint8Array(n)

  function nasce(i: number, base: boolean): void {
    ex[i] = Math.random() * w
    ey[i] = base ? h + 10 : Math.random() * h
    ev[i] = 8 + Math.random() * 18
    ef[i] = Math.random() * Math.PI * 2
    et[i] = 3 + Math.random() * (epico ? 9 : 6)
    ea[i] = 8 + Math.random() * 26
    eviol[i] = Math.random() < 0.3 ? 1 : 0
  }
  for (let i = 0; i < n; i++) nasce(i, false)

  function passaNevoa(t: number, r: Ritmo): void {
    const img = nevoas[r.nevoa] ?? nevoas.blood
    if (!img) return
    for (let i = 0; i < 3; i++) {
      const x = w * (0.2 + i * 0.3) + Math.sin(t * 0.04 + i * 2.1) * w * 0.12
      const y = h * (0.3 + (i % 2) * 0.4) + Math.cos(t * 0.03 + i) * h * 0.08
      const s = Math.max(w, h) * 0.6
      ctx.globalAlpha = 0.85 * r.brilho
      ctx.drawImage(img, x - s / 2, y - s / 2, s, s)
    }
  }

  function passaVeias(t: number, r: Ritmo): void {
    if (!rede) return
    const bate = 0.5 + 0.5 * Math.sin(t * 0.9 * r.pulso)
    ctx.globalAlpha = (0.1 + 0.1 * bate * bate) * r.brilho
    ctx.drawImage(rede, 0, 0, w, h)
  }

  function passaEsporos(dt: number, t: number, r: Ritmo): void {
    const vivos = Math.round(n * r.esporos)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < n; i++) {
      ey[i] = (ey[i] ?? 0) - (ev[i] ?? 10) * dt * r.vel
      const y = ey[i] ?? 0
      if (y < -20) nasce(i, true)
      if (i >= vivos) continue
      const fase = ef[i] ?? 0
      const x = (ex[i] ?? 0) + Math.sin(t * 0.35 + fase) * (ea[i] ?? 10)
      const pisca = 0.55 + 0.45 * Math.sin(t * 1.3 + fase * 3)
      const img = eviol[i] ? luzes.blood2 : (luzes[r.tinta] ?? luzes.gold2)
      if (!img) continue
      const s = (et[i] ?? 4) * (0.85 + 0.15 * pisca)
      ctx.globalAlpha = pisca * 0.7 * r.brilho
      ctx.drawImage(img, x - s / 2, y - s / 2, s, s)
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  function passaMouse(r: Ritmo): void {
    if (!c.mouse.ativo) return
    const img = luzes.gold2
    if (!img) return
    ctx.globalAlpha = 0.08 * r.brilho
    ctx.drawImage(img, c.mouse.x - 120, c.mouse.y - 120, 240, 240)
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      if (rede) {
        rede.width = 0
        rede = veias(c, w, h)
      }
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      const r = RITMO[c.clima()]
      if (!shader) {
        passaNevoa(t, r)
        passaVeias(t, r)
      }
      ovni(dt, w, h, t)
      passaEsporos(dt, t, r)
      passaMouse(r)
      ctx.globalAlpha = 1
    },
    fim() {
      if (rede) rede.width = 0
    },
  }
}

const ambiente: Ambiente = { fundo: comCeu(CEU, fundo) }

export default ambiente
