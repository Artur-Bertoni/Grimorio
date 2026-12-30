import { comPassagem } from '@/immersion/kit/passage'
import { sangra } from './passes'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente } from '@/immersion/types'
import CEU from './sky'

/* ---------- RITMO DO CORACAO ---------- */

type Ritmo = { periodo: number; forca: number; gotas: number; vel: number; poeira: number; veias: number }

const RITMOS: Record<Clima, Ritmo> = {
  normal: { periodo: 1.15, forca: 1, gotas: 0.7, vel: 1, poeira: 1, veias: 1 },
  combate: { periodo: 0.8, forca: 1.35, gotas: 1, vel: 1.6, poeira: 1.4, veias: 1.45 },
  descanso: { periodo: 1.7, forca: 0.6, gotas: 0.35, vel: 0.6, poeira: 0.8, veias: 0.6 },
  luto: { periodo: 2.2, forca: 0.35, gotas: 0, vel: 0.5, poeira: 0.4, veias: 0.35 },
}

function lombada(x: number, c: number, l: number): number {
  const d = (x - c) / l
  return d >= 1 || d <= -1 ? 0 : (1 - d * d) ** 2
}

export function batida(fase: number): number {
  return lombada(fase, 0.09, 0.09) + 0.6 * lombada(fase, 0.28, 0.1)
}

/* ---------- VEIAS (EPICO) ---------- */

const MAX_SEG = 720
const ESCALA_VEIA = 0.5

type Veias = {
  cv: HTMLCanvasElement
  ctx: CanvasRenderingContext2D | null
  seg: Float32Array
  n: number
  fim: number
  desenhado: number
  t: number
}

function criaVeias(): Veias {
  return {
    cv: document.createElement('canvas'),
    ctx: null,
    seg: new Float32Array(MAX_SEG * 6),
    n: 0,
    fim: 0,
    desenhado: -1,
    t: 0,
  }
}

type Broto = { x: number; y: number; ang: number; larg: number; prof: number; t: number; passo: number }

function ramo(v: Veias, b: Broto, centro: [number, number]): void {
  const { prof, passo } = b
  let { x, y, ang, larg, t } = b
  const passos = 9 + Math.floor(Math.random() * (prof ? 8 : 16))
  for (let i = 0; i < passos && v.n < MAX_SEG; i++) {
    const alvo = Math.atan2(centro[1] - y, centro[0] - x)
    let dif = alvo - ang
    while (dif > Math.PI) dif -= Math.PI * 2
    while (dif < -Math.PI) dif += Math.PI * 2
    ang += (Math.random() - 0.5) * 0.7 + dif * 0.04
    const l = passo * (0.6 + Math.random() * 0.8)
    const nx = x + Math.cos(ang) * l
    const ny = y + Math.sin(ang) * l
    t += l / 55
    const k = v.n * 6
    v.seg[k] = x
    v.seg[k + 1] = y
    v.seg[k + 2] = nx
    v.seg[k + 3] = ny
    v.seg[k + 4] = larg
    v.seg[k + 5] = t
    v.n++
    v.fim = Math.max(v.fim, t)
    x = nx
    y = ny
    larg = Math.max(0.6, larg * 0.92)
    if (prof < 3 && Math.random() < 0.16) {
      const desvio = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5)
      ramo(v, { x, y, ang: ang + desvio, larg: larg * 0.7, prof: prof + 1, t, passo: passo * 0.85 }, centro)
    }
  }
}

function geraVeias(v: Veias, w: number, h: number): void {
  v.n = 0
  v.fim = 0
  v.desenhado = -1
  v.t = 0
  v.cv.width = Math.max(1, Math.round(w * ESCALA_VEIA))
  v.cv.height = Math.max(1, Math.round(h * ESCALA_VEIA))
  v.ctx = v.cv.getContext('2d')
  v.ctx?.clearRect(0, 0, v.cv.width, v.cv.height)
  const raizes = Math.max(8, Math.min(22, Math.round((w + h) / 160)))
  const passo = Math.max(6, Math.min(w, h) / 70)
  const centro: [number, number] = [w / 2, h / 2]
  for (let i = 0; i < raizes; i++) {
    const lado = i % 4
    const s = Math.random()
    const atraso = Math.random() * 2.4
    const larg = 2.2 + Math.random() * 2.4
    const base = { larg, prof: 0, t: atraso, passo }
    if (lado === 0) ramo(v, { ...base, x: s * w, y: -4, ang: Math.PI / 2 }, centro)
    else if (lado === 1) ramo(v, { ...base, x: w + 4, y: s * h, ang: Math.PI }, centro)
    else if (lado === 2) ramo(v, { ...base, x: s * w, y: h + 4, ang: -Math.PI / 2 }, centro)
    else ramo(v, { ...base, x: -4, y: s * h, ang: 0 }, centro)
  }
}

function cresceVeias(v: Veias, dt: number, cor: string): void {
  const ctx = v.ctx
  if (!ctx || v.desenhado >= v.fim) return
  const antes = v.desenhado
  v.t += dt
  const agora = v.t
  ctx.save()
  ctx.scale(ESCALA_VEIA, ESCALA_VEIA)
  ctx.strokeStyle = cor
  ctx.lineCap = 'round'
  for (let i = 0; i < v.n; i++) {
    const k = i * 6
    const t = v.seg[k + 5] ?? 0
    if (t <= antes || t > agora) continue
    ctx.lineWidth = v.seg[k + 4] ?? 1
    ctx.beginPath()
    ctx.moveTo(v.seg[k] ?? 0, v.seg[k + 1] ?? 0)
    ctx.lineTo(v.seg[k + 2] ?? 0, v.seg[k + 3] ?? 0)
    ctx.stroke()
  }
  ctx.restore()
  v.desenhado = agora
}

/* ---------- O PINTOR ---------- */

const MAX_GOTAS = 10
const MAX_POEIRA = 20

function criaPintor(c: ContextoAmbiente, comVeias: boolean): PintorAmbiente {
  const shader = !!c.ceu
  const ctx = c.ctx
  let w = c.w
  let h = c.h
  const k = c.densidade
  const nG = Math.round(MAX_GOTAS * Math.min(k, 2.2))
  const nP = Math.round(MAX_POEIRA * Math.min(k, 2.2))

  const corGota = c.cor('blood')
  const corRastro = c.cor('blood-dim')
  const corBrilho = c.cor('fg')
  const corPoeira = c.cor('blood2')
  const corPoeira2 = c.cor('blood-dim')
  const corQuente = c.cor('warn')
  const corVeia = c.cor('blood', 0.8)

  const vin = document.createElement('canvas')
  vin.width = 256
  vin.height = 256
  const vctx = vin.getContext('2d')
  if (vctx) {
    const g = vctx.createRadialGradient(128, 128, 40, 128, 128, 182)
    g.addColorStop(0, c.cor('blood-dim', 0))
    g.addColorStop(0.5, c.cor('blood-dim', 0))
    g.addColorStop(0.82, c.cor('blood-dim', 0.5))
    g.addColorStop(1, c.cor('blood', 0.7))
    vctx.fillStyle = g
    vctx.fillRect(0, 0, 256, 256)
  }

  const gx = new Float32Array(nG)
  const gy = new Float32Array(nG)
  const gr = new Float32Array(nG)
  const gv = new Float32Array(nG)
  const gl = new Float32Array(nG)
  const gt = new Float32Array(nG)
  const ge = new Float32Array(nG)
  const gf = new Float32Array(nG)
  const ga = new Float32Array(nG)

  const px = new Float32Array(nP)
  const py = new Float32Array(nP)
  const pv = new Float32Array(nP)
  const pr = new Float32Array(nP)
  const pa = new Float32Array(nP)
  const pf = new Float32Array(nP)

  function novaGota(i: number, espera: number): void {
    gx[i] = 8 + Math.random() * Math.max(1, w - 16)
    gy[i] = 0
    gr[i] = 1.8 + Math.random() * 2.6
    gv[i] = 12 + Math.random() * 26
    gl[i] = h * (0.12 + Math.random() * 0.45)
    gt[i] = 0
    ge[i] = espera
    gf[i] = Math.random() * Math.PI * 2
    ga[i] = 0.35 + Math.random() * 0.3
  }

  function novaPoeira(i: number, base: boolean): void {
    px[i] = Math.random() * w
    py[i] = base ? h + 8 : Math.random() * h
    pv[i] = 5 + Math.random() * 12
    pr[i] = 0.6 + Math.random() * 1.5
    pa[i] = 0.1 + Math.random() * 0.22
    pf[i] = Math.random() * Math.PI * 2
  }

  for (let i = 0; i < nG; i++) novaGota(i, Math.random() * 6)
  for (let i = 0; i < nP; i++) novaPoeira(i, false)

  const veias = comVeias ? criaVeias() : null
  if (veias) geraVeias(veias, w, h)

  let fase = 0
  const r: Ritmo = { ...RITMOS.normal }

  function suaviza(dt: number): void {
    const alvo = RITMOS[c.clima()]
    const a = Math.min(1, dt * 1.2)
    r.periodo += (alvo.periodo - r.periodo) * a
    r.forca += (alvo.forca - r.forca) * a
    r.gotas += (alvo.gotas - r.gotas) * a
    r.vel += (alvo.vel - r.vel) * a
    r.poeira += (alvo.poeira - r.poeira) * a
    r.veias += (alvo.veias - r.veias) * a
  }

  function vinheta(b: number): void {
    const m = Math.max(w, h) * 0.05 * (1 - b * r.forca * 0.6)
    ctx.globalAlpha = Math.min(0.95, 0.5 + 0.3 * b * r.forca)
    ctx.drawImage(vin, -m, -m, w + 2 * m, h + 2 * m)
  }

  function passaGota(i: number, dt: number, t: number, ativas: number): void {
    if ((ge[i] ?? 0) > 0) {
      ge[i] = (ge[i] ?? 0) - dt
      if ((ge[i] ?? 0) <= 0 && i >= ativas) ge[i] = 1 + Math.random() * 3
      return
    }
    const idade = (gt[i] ?? 0) + dt
    gt[i] = idade
    const raio = gr[i] ?? 2
    const forma = 1.6
    let y = gy[i] ?? 0
    let alfa = ga[i] ?? 0.5
    const lim = gl[i] ?? h
    let tam = raio
    if (idade < forma) {
      tam = raio * (idade / forma)
      y = tam
    } else if (y < lim) {
      const arrasto = 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.3 + (gf[i] ?? 0)))
      y += (gv[i] ?? 20) * r.vel * arrasto * dt
    } else {
      alfa = Math.max(0, alfa - dt * 0.16)
      ga[i] = alfa
      if (alfa <= 0.01) {
        novaGota(i, i < ativas ? 1 + Math.random() * 4 : 3 + Math.random() * 5)
        return
      }
    }
    gy[i] = y
    const x = gx[i] ?? 0
    const topo = Math.max(0.6, raio * 0.45)
    ctx.globalAlpha = alfa * 0.55
    ctx.fillStyle = corRastro
    ctx.beginPath()
    ctx.moveTo(x - topo, 0)
    ctx.lineTo(x - tam * 0.55, y)
    ctx.lineTo(x + tam * 0.55, y)
    ctx.lineTo(x + topo, 0)
    ctx.closePath()
    ctx.fill()
    ctx.globalAlpha = alfa
    ctx.fillStyle = corGota
    ctx.beginPath()
    ctx.arc(x, y, Math.max(0.3, tam), 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = alfa * 0.35
    ctx.fillStyle = corBrilho
    ctx.beginPath()
    ctx.arc(x - tam * 0.35, y - tam * 0.35, Math.max(0.2, tam * 0.28), 0, Math.PI * 2)
    ctx.fill()
  }

  function passaPoeira(dt: number, t: number): void {
    const ativas = Math.min(nP, Math.round(nP * Math.min(1, r.poeira)))
    const quente = c.clima() === 'descanso'
    for (let i = 0; i < ativas; i++) {
      let y = (py[i] ?? 0) - (pv[i] ?? 8) * r.vel * dt
      if (y < -8) {
        novaPoeira(i, true)
        y = py[i] ?? h
      }
      py[i] = y
      const f = pf[i] ?? 0
      const x = (px[i] ?? 0) + Math.sin(t * 0.4 + f) * 6
      ctx.globalAlpha = (pa[i] ?? 0.2) * (0.6 + 0.4 * Math.sin(t * 0.7 + f))
      if (quente && i % 2) ctx.fillStyle = corQuente
      else ctx.fillStyle = i % 3 ? corPoeira2 : corPoeira
      ctx.beginPath()
      ctx.arc(x, y, pr[i] ?? 1, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      for (let i = 0; i < nG; i++) if ((gx[i] ?? 0) > w) gx[i] = Math.random() * w
      for (let i = 0; i < nP; i++) if ((px[i] ?? 0) > w || (py[i] ?? 0) > h + 10) novaPoeira(i, false)
      if (veias) {
        geraVeias(veias, w, h)
        veias.t = veias.fim
        veias.desenhado = -1
        cresceVeias(veias, 0.0001, corVeia)
      }
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      if (k <= 0) return
      suaviza(dt)
      fase = (fase + dt / r.periodo) % 1
      const b = batida(fase)
      if (veias) {
        cresceVeias(veias, dt, corVeia)
        const surge = Math.min(1, veias.t / 3)
        ctx.globalAlpha = Math.min(1, (0.44 + 0.46 * b) * r.veias * surge)
        ctx.drawImage(veias.cv, 0, 0, w, h)
      }
      if (!shader) vinheta(b)
      passaPoeira(dt, t)
      const ativas = Math.min(nG, Math.round(nG * r.gotas))
      for (let i = 0; i < nG; i++) passaGota(i, dt, t, ativas)
      ctx.globalAlpha = 1
    },
  }
}

const ambiente: Ambiente = {
  fundo: comCeu(
    CEU,
    comPassagem((c) => criaPintor(c, true), sangra),
  ),
  miniatura: comCeu(CEU, (c) => criaPintor(c, true)),
}

export default ambiente
