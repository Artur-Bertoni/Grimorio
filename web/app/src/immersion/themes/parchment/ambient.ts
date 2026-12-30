import { comPassagem } from '@/immersion/kit/passage'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, FabricaPintor, PintorAmbiente, TokenCor } from '@/immersion/types'
import { acontece } from './passes'
import { bloco } from './block'
import CEU from './sky'

/* ---------- ESBOCOS PRE-DESENHADOS ---------- */

const CORES_GRAO: TokenCor[] = ['gold2', 'gold', 'blood2', 'fg3']
const ANGULO = 0.62

function criaCanvas(w: number, h: number): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  return cv
}

function grao(c: ContextoAmbiente, cor: TokenCor): HTMLCanvasElement {
  const lado = 24
  const cv = criaCanvas(lado, lado)
  const x = cv.getContext('2d')
  if (x) pintaGrao(x, c, cor, lado)
  return cv
}

function pintaGrao(x: CanvasRenderingContext2D, c: ContextoAmbiente, cor: TokenCor, lado: number): void {
  const g = x.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2)
  g.addColorStop(0, c.cor(cor, 1))
  g.addColorStop(0.28, c.cor(cor, 0.75))
  g.addColorStop(1, c.cor(cor, 0))
  x.fillStyle = g
  x.fillRect(0, 0, lado, lado)
}

type Raio = { cv: HTMLCanvasElement; px: number; py: number; nx: number; ny: number; meia: number }

function desenhaRaio(c: ContextoAmbiente, w: number, h: number, rico: boolean): Raio {
  const k = 0.25
  const cv = criaCanvas(w * k, h * k)
  const x = cv.getContext('2d')
  const dx = Math.cos(ANGULO)
  const dy = Math.sin(ANGULO)
  const nx = -dy
  const ny = dx
  const px = w * 0.18
  const py = 0
  const meia = Math.max(w, h) * 0.13
  if (!x) return { cv, px, py, nx, ny, meia }
  x.scale(k, k)
  const d = Math.max(w, h) * 1.2
  const g = x.createLinearGradient(px - nx * d, py - ny * d, px + nx * d, py + ny * d)
  const sombra = c.cor('fg3', 0.085)
  const meiaSombra = c.cor('fg3', 0.035)
  const morno = c.cor('gold2', 0.045)
  const rel = meia / (2 * d)
  g.addColorStop(0, sombra)
  g.addColorStop(Math.max(0, 0.5 - rel * 2.6), meiaSombra)
  g.addColorStop(0.5 - rel, c.cor('gold2', 0.012))
  g.addColorStop(0.5, morno)
  g.addColorStop(0.5 + rel, c.cor('gold2', 0.012))
  g.addColorStop(Math.min(1, 0.5 + rel * 2.6), meiaSombra)
  g.addColorStop(1, sombra)
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
  if (rico) {
    const ox = px + nx * meia * 2.3
    const oy = py + ny * meia * 2.3
    const g2 = x.createLinearGradient(ox - nx * meia, oy - ny * meia, ox + nx * meia, oy + ny * meia)
    g2.addColorStop(0, c.cor('gold2', 0))
    g2.addColorStop(0.5, c.cor('gold2', 0.03))
    g2.addColorStop(1, c.cor('gold2', 0))
    x.fillStyle = g2
    x.fillRect(0, 0, w, h)
  }
  let s = 7
  const sorte = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  for (let i = 0; i < 9; i++) {
    const mx = sorte() * w
    const my = sorte() * h
    const r = 40 + sorte() * Math.min(w, h) * 0.18
    const m = x.createRadialGradient(mx, my, 0, mx, my, r)
    m.addColorStop(0, c.cor(i % 3 ? 'warn' : 'line2', 0.05))
    m.addColorStop(0.7, c.cor('warn', 0.018))
    m.addColorStop(1, c.cor('warn', 0))
    x.fillStyle = m
    x.beginPath()
    x.arc(mx, my, r, 0, Math.PI * 2)
    x.fill()
  }
  return { cv, px, py, nx, ny, meia }
}

/* ---------- PINTOR ---------- */

type Ritmo = { vel: number; fracao: number; luz: number; cores: number }

const RITMO: Record<Clima, Ritmo> = {
  normal: { vel: 1, fracao: 1, luz: 1, cores: 0 },
  combate: { vel: 2.1, fracao: 1, luz: 0.7, cores: 1 },
  descanso: { vel: 0.55, fracao: 0.85, luz: 1.15, cores: 0 },
  luto: { vel: 0.4, fracao: 0.35, luz: 0.45, cores: 2 },
}

const DX = Math.cos(ANGULO) * 6
const DY = Math.sin(ANGULO) * 6

function contaGraos(max: number, mini: boolean, rico: boolean, densidade: number): number {
  if (mini) return Math.min(max, 18)
  return Math.min(max, Math.round((rico ? 40 : 44) * densidade))
}

function qualSprite(i: number, cores: number): number {
  if (cores === 2) return 3
  if (cores === 1 && i % 3 === 0) return 2
  return i % 4 === 0 ? 1 : 0
}

function criaPintor(c: ContextoAmbiente, mini: boolean): PintorAmbiente {
  const shader = !!c.ceu
  const { ctx } = c
  const rico = c.intensidade === 'epico' && !mini
  const max = Math.min(132, Math.round(60 * c.densidade))
  const nGraos = contaGraos(max, mini, rico, c.densidade)
  const nFibras = rico ? Math.min(max - nGraos, 8) : 0
  const sprites = CORES_GRAO.map((t) => grao(c, t))
  const gx = new Float32Array(nGraos)
  const gy = new Float32Array(nGraos)
  const gt = new Float32Array(nGraos)
  const gf = new Float32Array(nGraos)
  const gv = new Float32Array(nGraos)
  const fx = new Float32Array(nFibras)
  const fy = new Float32Array(nFibras)
  const fa = new Float32Array(nFibras)
  const fl = new Float32Array(nFibras)
  let w = c.w
  let h = c.h
  let raio = desenhaRaio(c, w, h, rico)
  let luz = 1
  let ritmoVel = 1
  let fracao = 1

  const espalha = () => {
    for (let i = 0; i < nGraos; i++) {
      gx[i] = Math.random() * w
      gy[i] = Math.random() * h
      gt[i] = (mini ? 0.6 : 0.8) + Math.random() * (mini ? 1 : 1.8)
      gf[i] = Math.random() * Math.PI * 2
      gv[i] = 0.4 + Math.random() * 0.9
    }
    for (let i = 0; i < nFibras; i++) {
      fx[i] = Math.random() * w
      fy[i] = Math.random() * h
      fa[i] = Math.random() * Math.PI
      fl[i] = 6 + Math.random() * 9
    }
  }
  espalha()

  const naLuz = (x: number, y: number) => {
    const d = Math.abs((x - raio.px) * raio.nx + (y - raio.py) * raio.ny)
    const k = 1 - d / (raio.meia * 1.25)
    return k > 0 ? k * k : 0
  }

  let ax = 0
  let ay = 0

  const repele = (dt: number) => {
    const mx = ax - c.mouse.x
    const my = ay - c.mouse.y
    const d2 = mx * mx + my * my
    if (d2 < 8100 && d2 > 1) {
      const k = (1 - d2 / 8100) * 40 * dt
      const d = Math.sqrt(d2)
      ax += (mx / d) * k
      ay += (my / d) * k
    }
  }

  const envolve = () => {
    if (ax < -10) ax = w + 10
    else if (ax > w + 10) ax = -10
    if (ay < -10) ay = h + 10
    else if (ay > h + 10) ay = -10
  }

  const moveGrao = (i: number, dt: number, t: number, empurra: boolean) => {
    ax = gx[i] ?? 0
    ay = gy[i] ?? 0
    const f = gf[i] ?? 0
    const v = (gv[i] ?? 1) * ritmoVel
    ax += (DX * 0.6 + Math.sin(t * 0.35 + f) * 7) * v * dt
    ay += (DY * 0.35 + Math.cos(t * 0.27 + f * 1.3) * 5 - 1.5) * v * dt
    if (empurra) repele(dt)
    envolve()
    gx[i] = ax
    gy[i] = ay
  }

  const desenhaGrao = (i: number, t: number, cores: number) => {
    const s = gt[i] ?? 1
    const f = gf[i] ?? 0
    const luzAqui = naLuz(ax, ay)
    const pulso = 0.75 + Math.sin(t * 0.6 + f * 3) * 0.25
    ctx.globalAlpha = (0.14 + luzAqui * 0.7) * pulso * (cores === 2 ? 0.6 : 1)
    const sp = sprites[qualSprite(i, cores)]
    if (sp) ctx.drawImage(sp, ax - s * 2, ay - s * 2, s * 4, s * 4)
  }

  const desenhaFibra = (i: number, dt: number, t: number) => {
    let x = fx[i] ?? 0
    let y = fy[i] ?? 0
    const a = (fa[i] ?? 0) + dt * 0.25 * ritmoVel * (i % 2 ? 1 : -1)
    x += (4 + Math.sin(t * 0.2 + i) * 6) * ritmoVel * dt
    y += (9 + Math.cos(t * 0.17 + i) * 3) * ritmoVel * dt
    if (y > h + 20) {
      y = -20
      x = Math.random() * w
    }
    if (x > w + 20) x = -20
    fx[i] = x
    fy[i] = y
    fa[i] = a
    const l = fl[i] ?? 8
    ctx.globalAlpha = 0.18 * fracao
    ctx.beginPath()
    ctx.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l)
    ctx.quadraticCurveTo(x + Math.sin(a) * 2.5, y - Math.cos(a) * 2.5, x + Math.cos(a) * l, y + Math.sin(a) * l)
    ctx.stroke()
  }

  const desenhaFibras = (dt: number, t: number) => {
    ctx.strokeStyle = c.cor('fg3', 1)
    ctx.lineWidth = 0.7
    ctx.lineCap = 'round'
    for (let i = 0; i < nFibras; i++) desenhaFibra(i, dt, t)
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      raio = desenhaRaio(c, w, h, rico)
      espalha()
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      if (c.densidade <= 0) return
      const r = RITMO[c.clima()]
      luz += (r.luz - luz) * Math.min(1, dt * 0.8)
      ritmoVel += (r.vel - ritmoVel) * Math.min(1, dt * 1.2)
      fracao += (r.fracao - fracao) * Math.min(1, dt * 0.6)
      if (!shader) {
        ctx.globalAlpha = Math.min(1, luz * (0.9 + Math.sin(t * 0.21) * 0.1))
        ctx.drawImage(raio.cv, 0, 0, w, h)
      }
      const vivos = Math.round(nGraos * fracao)
      const empurra = rico && c.mouse.ativo
      for (let i = 0; i < nGraos; i++) {
        moveGrao(i, dt, t, empurra)
        if (i < vivos) desenhaGrao(i, t, r.cores)
      }
      if (nFibras) desenhaFibras(dt, t)
      ctx.globalAlpha = 1
    },
  }
}

const fundo: FabricaPintor = comCeu(CEU, (c) => criaPintor(c, false))
const miniatura: FabricaPintor = comCeu(CEU, (c) => criaPintor(c, true))

const ambiente: Ambiente = { fundo: comPassagem(fundo, acontece), miniatura }

export default { ...ambiente, bloco }
