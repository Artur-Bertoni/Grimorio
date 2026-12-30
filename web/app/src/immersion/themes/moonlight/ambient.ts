import { comPassagem } from '@/immersion/kit/passage'
import { noite } from './passes'
import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente } from '@/immersion/types'
import { bloco } from './block'
import CEU from './sky'
import { desenhaLua, faseDaLua } from './moon'

/* ---------- AJUDAS ---------- */

type Tela = HTMLCanvasElement

function tela(w: number, h: number): { cv: Tela; g: CanvasRenderingContext2D | null } {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.ceil(w))
  cv.height = Math.max(1, Math.ceil(h))
  return { cv, g: cv.getContext('2d') }
}

function semente(n: number): () => number {
  let s = n >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function pinta(w: number, h: number, desenho: (g: CanvasRenderingContext2D) => void): Tela {
  const { cv, g } = tela(w, h)
  if (g) desenho(g)
  return cv
}

function pintaBrilho(
  g: CanvasRenderingContext2D,
  c: ContextoAmbiente,
  tam: number,
  cor: 'gold2' | 'warn' | 'blood2',
  forca: number,
): void {
  const r = tam / 2
  const gr = g.createRadialGradient(r, r, 0, r, r, r)
  gr.addColorStop(0, c.cor(cor, forca))
  gr.addColorStop(0.25, c.cor(cor, forca * 0.45))
  gr.addColorStop(1, c.cor(cor, 0))
  g.fillStyle = gr
  g.fillRect(0, 0, tam, tam)
}

function brilho(c: ContextoAmbiente, tam: number, cor: 'gold2' | 'warn' | 'blood2', forca: number): Tela {
  return pinta(tam, tam, (g) => pintaBrilho(g, c, tam, cor, forca))
}

function cruz(c: ContextoAmbiente, tam: number): Tela {
  return pinta(tam, tam, (g) => {
    pintaBrilho(g, c, tam, 'gold2', 0.95)
    const m = tam / 2
    const h = g.createLinearGradient(0, 0, tam, 0)
    h.addColorStop(0, c.cor('gold2', 0))
    h.addColorStop(0.5, c.cor('gold2', 0.7))
    h.addColorStop(1, c.cor('gold2', 0))
    g.fillStyle = h
    g.fillRect(0, m - 0.5, tam, 1)
    const v = g.createLinearGradient(0, 0, 0, tam)
    v.addColorStop(0, c.cor('gold2', 0))
    v.addColorStop(0.5, c.cor('gold2', 0.7))
    v.addColorStop(1, c.cor('gold2', 0))
    g.fillStyle = v
    g.fillRect(m - 0.5, 0, 1, tam)
  })
}

function nuvem(c: ContextoAmbiente, n: number): Tela {
  const w = 360
  const h = 130
  return pinta(w, h, (g) => {
    const aleat = semente(97 + n * 31)
    for (let i = 0; i < 9; i++) {
      const x = 50 + aleat() * (w - 100)
      const y = 50 + aleat() * 40 - Math.abs(x - w / 2) * 0.08
      const r = 30 + aleat() * 42
      const gr = g.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, c.cor('line', 0.5))
      gr.addColorStop(0.6, c.cor('line', 0.22))
      gr.addColorStop(1, c.cor('line', 0))
      g.fillStyle = gr
      g.fillRect(x - r, y - r, r * 2, r * 2)
      const t = g.createRadialGradient(x, y - r * 0.35, 0, x, y - r * 0.35, r * 0.7)
      t.addColorStop(0, c.cor('gold2', 0.05))
      t.addColorStop(1, c.cor('gold2', 0))
      g.fillStyle = t
      g.fillRect(x - r, y - r * 1.05, r * 2, r * 1.4)
    }
  })
}

function rastro(c: ContextoAmbiente): Tela {
  return pinta(180, 4, (g) => {
    const gr = g.createLinearGradient(0, 0, 180, 0)
    gr.addColorStop(0, c.cor('gold2', 0))
    gr.addColorStop(0.85, c.cor('gold2', 0.55))
    gr.addColorStop(1, c.cor('gold2', 0.95))
    g.fillStyle = gr
    g.fillRect(0, 1, 180, 2)
  })
}

/* ---------- CLIMA ---------- */

type Ritmo = { nuvem: number; cintila: number; ceu: number; veu: number; lua: number; quente: number; cadente: number }

const RITMOS: Record<Clima, Ritmo> = {
  normal: { nuvem: 1, cintila: 1, ceu: 1, veu: 1, lua: 1, quente: 0, cadente: 1 },
  combate: { nuvem: 2.6, cintila: 1.7, ceu: 0.8, veu: 1.45, lua: 0.75, quente: 0, cadente: 2.4 },
  descanso: { nuvem: 0.5, cintila: 0.6, ceu: 1.05, veu: 0.7, lua: 1.15, quente: 1, cadente: 0.6 },
  luto: { nuvem: 0.7, cintila: 0.45, ceu: 0.45, veu: 1.5, lua: 0.45, quente: 0, cadente: 0 },
}

/* ---------- CEU ---------- */

const MARGEM = 28
const MAX_CINTILA = 60
const MAX_NUVEM = 8
const MAX_CADENTE = 2
const NOS = 5

function ceu(c: ContextoAmbiente, mini: boolean): PintorAmbiente {
  const d = c.densidade
  if (d <= 0) return { quadro: () => undefined }
  const { ctx } = c
  const epico = c.intensidade === 'epico'
  const shader = !!c.ceu
  let w = c.w
  let h = c.h

  const sBrilho = brilho(c, 24, 'gold2', 0.9)
  const sCruz = cruz(c, 32)
  const sHalo = brilho(c, 256, 'gold2', 0.32)
  const sQuente = brilho(c, 256, 'warn', 0.3)
  const sFrio = brilho(c, 256, 'blood2', 0.28)
  const sRastro = rastro(c)
  const sNuvens = [nuvem(c, 0), nuvem(c, 1), nuvem(c, 2)]
  const corLinha = c.cor('gold2', 1)

  let longe: Tela | null = null
  let meio: Tela | null = null

  const nC = Math.min(MAX_CINTILA, Math.round((mini ? 10 : 26) * d))
  const cx = new Float32Array(nC)
  const cy = new Float32Array(nC)
  const cTam = new Float32Array(nC)
  const cBase = new Float32Array(nC)
  const cFase = new Float32Array(nC)
  const cVel = new Float32Array(nC)
  const cCam = new Float32Array(nC)

  const nN = Math.min(MAX_NUVEM, mini ? 2 : Math.round(3 * d) + 1)
  const nx = new Float32Array(nN)
  const ny = new Float32Array(nN)
  const nVel = new Float32Array(nN)
  const nEsc = new Float32Array(nN)
  const nAlfa = new Float32Array(nN)
  const nSprite = new Uint8Array(nN)

  const mCad = !mini && epico ? Math.min(MAX_CADENTE, 2) : 1
  const kx = new Float32Array(MAX_CADENTE)
  const ky = new Float32Array(MAX_CADENTE)
  const kAng = new Float32Array(MAX_CADENTE)
  const kVel = new Float32Array(MAX_CADENTE)
  const kVida = new Float32Array(MAX_CADENTE)
  const kTotal = new Float32Array(MAX_CADENTE)
  let proximaCadente = 6 + Math.random() * 14

  const nos = new Int16Array(NOS)
  let nNos = 0
  let constT = -1
  let proximaConst = epico ? 5 : 14

  const r: Ritmo = { ...RITMOS.normal }
  let px = 0
  let py = 0
  let faseReal = faseDaLua()
  let desvio = 0
  let ultimaFase = -1
  let relogioFase = 0
  let raio = 0
  let lua: Tela | null = null

  function camada(dens: number, t0: number, t1: number, a0: number, a1: number, seed: number): Tela | null {
    const lw = w + MARGEM * 2
    const lh = h + MARGEM * 2
    const { cv, g } = tela(lw, lh)
    if (!g) return null
    const aleat = semente(seed)
    const n = Math.round(((lw * lh) / dens) * Math.min(1.5, Math.max(0.6, d)))
    g.fillStyle = c.cor('gold2', 1)
    for (let i = 0; i < n; i++) {
      const x = aleat() * lw
      const y = aleat() * lh
      g.globalAlpha = a0 + aleat() * (a1 - a0)
      const s = t0 + aleat() * (t1 - t0)
      g.beginPath()
      g.arc(x, y, s, 0, Math.PI * 2)
      g.fill()
    }
    g.globalAlpha = 1
    return cv
  }

  function monta(): void {
    longe = camada(mini ? 900 : 2400, 0.35, 0.8, 0.18, 0.5, 11)
    meio = mini ? null : camada(9000, 0.6, 1.15, 0.35, 0.7, 23)
    const aleat = semente(41)
    for (let i = 0; i < nC; i++) {
      cx[i] = aleat()
      cy[i] = Math.pow(aleat(), 1.25)
      cTam[i] = 3 + aleat() * 5
      cBase[i] = 0.35 + aleat() * 0.5
      cFase[i] = aleat() * Math.PI * 2
      cVel[i] = (Math.PI * 2) / (3.5 + aleat() * 5)
      cCam[i] = aleat() < 0.5 ? 1 : 2
    }
    for (let i = 0; i < nN; i++) {
      nEsc[i] = mini ? 0.5 : 0.7 + aleat() * 0.8
      nx[i] = aleat() * (w + 360 * nEsc[i]!) - 360 * nEsc[i]!
      ny[i] = h * (0.04 + aleat() * 0.55)
      nVel[i] = mini ? 4 : 5 + aleat() * 9
      nAlfa[i] = 0.55 + aleat() * 0.45
      nSprite[i] = i % sNuvens.length
    }
    raio = mini ? Math.max(6, Math.min(w, h) * 0.14) : Math.max(18, Math.min(46, Math.min(w, h) * 0.045))
    lua = tela((raio * 2 + 4) * c.dpr, (raio * 2 + 4) * c.dpr).cv
    ultimaFase = -1
  }

  monta()

  function jaUsado(i: number): boolean {
    for (let k = 0; k < nNos; k++) if (nos[k] === i) return true
    return false
  }

  function proximoNo(sx: number, sy: number): number {
    let melhor = -1
    let dist = 1e12
    const u = nos[nNos - 1]!
    const ux = cx[u]! * w
    const uy = cy[u]! * h
    for (let i = 0; i < nC; i++) {
      if (jaUsado(i)) continue
      const ddx = cx[i]! * w - ux
      const ddy = cy[i]! * h - uy
      const dd = ddx * ddx + ddy * ddy
      const ds = (cx[i]! * w - sx) ** 2 + (cy[i]! * h - sy) ** 2
      if (dd < dist && ds < 260 * 260) {
        dist = dd
        melhor = i
      }
    }
    return melhor
  }

  function escolheConstelacao(): void {
    if (nC < NOS) return
    const s = Math.floor(Math.random() * nC)
    nos[0] = s
    nNos = 1
    const sx = cx[s]! * w
    const sy = cy[s]! * h
    while (nNos < NOS) {
      const melhor = proximoNo(sx, sy)
      if (melhor < 0) break
      nos[nNos++] = melhor
    }
    constT = nNos >= 3 ? 0 : -1
  }

  function suaviza(dt: number, clima: Clima): void {
    const alvo = RITMOS[clima]
    const k = 1 - Math.exp(-dt * 0.8)
    r.nuvem += (alvo.nuvem - r.nuvem) * k
    r.cintila += (alvo.cintila - r.cintila) * k
    r.ceu += (alvo.ceu - r.ceu) * k
    r.veu += (alvo.veu - r.veu) * k
    r.lua += (alvo.lua - r.lua) * k
    r.quente += (alvo.quente - r.quente) * k
    r.cadente = alvo.cadente
  }

  function passaFase(dt: number, clima: Clima): number {
    relogioFase += dt
    if (relogioFase > 60) {
      relogioFase = 0
      faseReal = faseDaLua()
    }
    if (clima === 'descanso') desvio += dt * 0.2
    else if (desvio > 0) {
      const alvo = Math.ceil(desvio - 1e-4)
      desvio = Math.min(alvo, desvio + dt * 0.35)
      if (desvio >= alvo) desvio = 0
    }
    const f = faseReal + desvio
    return f - Math.floor(f)
  }

  function lancaCadente(): void {
    proximaCadente = 14 + Math.random() * 22
    for (let i = 0; i < mCad; i++) {
      if (kVida[i]! > 0) continue
      kx[i] = w * (0.1 + Math.random() * 0.7)
      ky[i] = h * (0.04 + Math.random() * 0.3)
      kAng[i] = 0.3 + Math.random() * 0.35
      kVel[i] = mini ? 160 : 520 + Math.random() * 320
      kTotal[i] = 0.7 + Math.random() * 0.5
      kVida[i] = kTotal[i]!
      return
    }
  }

  function desenhaCadente(i: number, dt: number): void {
    const v = kVida[i]!
    if (v <= 0) return
    kVida[i] = v - dt
    const a = kAng[i]!
    kx[i] = kx[i]! + Math.cos(a) * kVel[i]! * dt
    ky[i] = ky[i]! + Math.sin(a) * kVel[i]! * dt
    const f = v / kTotal[i]!
    ctx.globalAlpha = Math.min(1, f * 2, (1 - f) * 4) * 0.8 * r.ceu
    ctx.save()
    ctx.translate(kx[i]!, ky[i]!)
    ctx.rotate(a)
    ctx.drawImage(sRastro, mini ? -60 : -180, -2, mini ? 60 : 180, 4)
    ctx.restore()
  }

  function desenhaCadentes(dt: number): void {
    proximaCadente -= dt * r.cadente
    if (proximaCadente <= 0 && r.cadente > 0) lancaCadente()
    for (let i = 0; i < mCad; i++) desenhaCadente(i, dt)
  }

  function desenhaConstelacao(dt: number, ox: number, oy: number): void {
    if (constT < 0) {
      proximaConst -= dt
      if (proximaConst <= 0) {
        proximaConst = epico ? 12 + Math.random() * 10 : 26 + Math.random() * 18
        escolheConstelacao()
      }
      return
    }
    constT += dt
    const forma = 2.6
    const fica = 2.2
    const some = 1.8
    if (constT > forma + fica + some) {
      constT = -1
      return
    }
    const fade = constT > forma + fica ? 1 - (constT - forma - fica) / some : 1
    const avanco = Math.min(1, constT / forma) * (nNos - 1)
    ctx.strokeStyle = corLinha
    ctx.lineWidth = 0.8
    ctx.globalAlpha = 0.28 * fade * r.ceu
    ctx.beginPath()
    for (let k = 0; k < nNos - 1; k++) {
      const p = Math.min(1, avanco - k)
      if (p <= 0) break
      const a = nos[k]!
      const b = nos[k + 1]!
      const par = cCam[a]! * 6
      const ax = cx[a]! * w + ox * par
      const ay = cy[a]! * h + oy * par
      const bx = cx[b]! * w + ox * cCam[b]! * 6
      const by = cy[b]! * h + oy * cCam[b]! * 6
      ctx.moveTo(ax, ay)
      ctx.lineTo(ax + (bx - ax) * p, ay + (by - ay) * p)
    }
    ctx.stroke()
  }

  function seguePonteiro(dt: number): void {
    const m = c.mouse
    const segue = m.ativo && !mini
    const ax = segue ? (m.x / w - 0.5) * 2 : 0
    const ay = segue ? (m.y / h - 0.5) * 2 : 0
    const kp = 1 - Math.exp(-dt * 2.4)
    px += (ax - px) * kp
    py += (ay - py) * kp
  }

  function desenhaFundo(ox: number, oy: number): void {
    ctx.globalAlpha = r.ceu
    if (longe) ctx.drawImage(longe, -MARGEM + ox * 5, -MARGEM + oy * 5, w + MARGEM * 2, h + MARGEM * 2)
    if (meio) ctx.drawImage(meio, -MARGEM + ox * 11, -MARGEM + oy * 11, w + MARGEM * 2, h + MARGEM * 2)
  }

  function desenhaCintilas(t: number, ox: number, oy: number): void {
    for (let i = 0; i < nC; i++) {
      const par = cCam[i]! * 6
      const x = cx[i]! * w + ox * par
      const y = cy[i]! * h + oy * par
      const s = Math.sin(t * cVel[i]! * r.cintila + cFase[i]!)
      const a = cBase[i]! * (0.55 + 0.45 * s) * r.ceu
      const tam = cTam[i]!
      ctx.globalAlpha = a
      if (tam > 6.6) ctx.drawImage(sCruz, x - tam * 1.6, y - tam * 1.6, tam * 3.2, tam * 3.2)
      else ctx.drawImage(sBrilho, x - tam, y - tam, tam * 2, tam * 2)
    }
  }

  function desenhaHalos(lx: number, ly: number, luz: number): void {
    const hh = raio * 8
    ctx.globalAlpha = Math.min(1, 0.85 * luz * (1 - r.quente * 0.5))
    ctx.drawImage(sHalo, lx - hh / 2, ly - hh / 2, hh, hh)
    if (r.quente > 0.02) {
      ctx.globalAlpha = 0.6 * r.quente * luz
      ctx.drawImage(sQuente, lx - hh / 2, ly - hh / 2, hh, hh)
    }
    if (r.veu > 1.1) {
      ctx.globalAlpha = Math.min(0.6, (r.veu - 1.1) * 1.2) * (1 - r.quente)
      ctx.drawImage(sFrio, lx - hh * 0.7, ly - hh * 0.7, hh * 1.4, hh * 1.4)
    }
  }

  function desenhaLuaNoCeu(fase: number, ox: number, oy: number): void {
    if (lua && Math.abs(fase - ultimaFase) > 0.0015) {
      desenhaLua(lua, raio, fase, c)
      ultimaFase = fase
    }
    const lx = (mini ? w * 0.72 : w - raio - Math.max(24, w * 0.04)) + ox * 3
    const ly = (mini ? h * 0.3 : Math.max(raio + 70, h * 0.13)) + oy * 3
    const luz = Math.max(0.15, (1 - Math.cos(fase * Math.PI * 2)) / 2) * r.lua
    desenhaHalos(lx, ly, luz)
    if (lua) {
      ctx.globalAlpha = Math.min(1, 0.4 + 0.6 * r.lua) * (w < 900 && !mini ? 0.45 : 0.9)
      const lr = raio + 2
      ctx.drawImage(lua, lx - lr, ly - lr, lr * 2, lr * 2)
    }
  }

  function desenhaNuvens(dt: number, ox: number, oy: number): void {
    for (let i = 0; i < nN; i++) {
      const e = nEsc[i]!
      const nw = 360 * e
      nx[i] = nx[i]! + nVel[i]! * r.nuvem * dt
      if (nx[i]! > w + 20) nx[i] = -nw - Math.random() * 120
      ctx.globalAlpha = Math.min(1, nAlfa[i]! * r.veu)
      ctx.drawImage(sNuvens[nSprite[i]!]!, nx[i]! + ox * 8, ny[i]! + oy * 8, nw, 130 * e)
    }
  }

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      monta()
    },
    quadro(dt, t) {
      const clima = c.clima()
      suaviza(dt, clima)
      ctx.clearRect(0, 0, w, h)
      seguePonteiro(dt)
      const ox = -px
      const oy = -py
      if (!shader) {
        desenhaFundo(ox, oy)
        desenhaCintilas(t, ox, oy)
        desenhaConstelacao(dt, ox, oy)
        desenhaLuaNoCeu(passaFase(dt, clima), ox, oy)
      }
      desenhaCadentes(dt)
      if (!shader) desenhaNuvens(dt, ox, oy)
      ctx.globalAlpha = 1
    },
    fim() {
      longe = null
      meio = null
      lua = null
    },
  }
}

const ambiente: Ambiente = {
  fundo: comCeu(
    CEU,
    comPassagem((c) => ceu(c, false), noite),
  ),
  miniatura: comCeu(CEU, (c) => ceu(c, true)),
}

export default { ...ambiente, bloco }
