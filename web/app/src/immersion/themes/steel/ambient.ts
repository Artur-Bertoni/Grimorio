import { comCeu } from '@/immersion/sky'
import type { Ambiente, Clima, ContextoAmbiente, PintorAmbiente, TokenCor } from '@/immersion/types'
import CEU from './sky'

/* ---------- TIPOS ---------- */

type Grao = { x: number; y: number; vx: number; vy: number; tam: number; fase: number; giro: number; vivo: boolean }

type Led = {
  x: number
  y: number
  cor: number
  periodo: number
  acesos: readonly (readonly [number, number])[]
  desloca: number
}

type Ritmo = { velocidade: number; fracao: number; brilho: number; alerta: number }

const RITMO: Record<Clima, Ritmo> = {
  normal: { velocidade: 1, fracao: 0.8, brilho: 1, alerta: 0 },
  combate: { velocidade: 2.1, fracao: 1, brilho: 1.15, alerta: 1 },
  descanso: { velocidade: 0.45, fracao: 0.6, brilho: 0.85, alerta: 0 },
  luto: { velocidade: 0.3, fracao: 0.3, brilho: 0.45, alerta: 0 },
}

const PADROES: readonly { periodo: number; acesos: readonly (readonly [number, number])[] }[] = [
  { periodo: 2.6, acesos: [[0, 0.22]] },
  {
    periodo: 3.4,
    acesos: [
      [0, 0.14],
      [0.42, 0.56],
    ],
  },
  { periodo: 1.8, acesos: [[0, 0.9]] },
  { periodo: 4.2, acesos: [[0, 0.3]] },
  { periodo: 5, acesos: [[0, 2.6]] },
]

const CORES_LED: TokenCor[] = ['ok', 'blood2', 'warn', 'fg2']
const CANTOS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const
const ALERTA = 1
const AVISO = 2

/* ---------- SPRITES ---------- */

function tela(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w))
  cv.height = Math.max(1, Math.round(h))
  return [cv, cv.getContext('2d')]
}

function brilhoLed(c: ContextoAmbiente, token: TokenCor): HTMLCanvasElement {
  const [cv, g] = tela(24, 24)
  if (g) {
    const rad = g.createRadialGradient(12, 12, 0, 12, 12, 12)
    rad.addColorStop(0, c.cor(token, 0.75))
    rad.addColorStop(0.25, c.cor(token, 0.35))
    rad.addColorStop(1, c.cor(token, 0))
    g.fillStyle = rad
    g.fillRect(0, 0, 24, 24)
    g.fillStyle = c.cor(token, 1)
    g.fillRect(10.5, 10.5, 3, 3)
  }
  return cv
}

function faixaAlerta(c: ContextoAmbiente): HTMLCanvasElement {
  const [cv, g] = tela(96, 4)
  if (g) {
    const lin = g.createLinearGradient(0, 0, 96, 0)
    lin.addColorStop(0, c.cor('blood', 0.28))
    lin.addColorStop(0.35, c.cor('blood', 0.1))
    lin.addColorStop(1, c.cor('blood', 0))
    g.fillStyle = lin
    g.fillRect(0, 0, 96, 4)
  }
  return cv
}

function pintaReticuloNaTela(g: CanvasRenderingContext2D, c: ContextoAmbiente, r: number, lado: number): void {
  const m = lado / 2
  g.strokeStyle = c.cor('blood2', 0.22)
  g.lineWidth = 1
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    g.beginPath()
    g.arc(m, m, r, a + 0.18, a + Math.PI / 2 - 0.18)
    g.stroke()
  }
  g.strokeStyle = c.cor('fg3', 0.2)
  g.beginPath()
  g.arc(m, m, r * 0.72, 0, Math.PI * 2)
  g.stroke()
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18
    const k = i % 9 === 0 ? 0.84 : 0.92
    g.beginPath()
    g.moveTo(m + Math.cos(a) * r * k, m + Math.sin(a) * r * k)
    g.lineTo(m + Math.cos(a) * r * 0.98, m + Math.sin(a) * r * 0.98)
    g.stroke()
  }
}

function reticulo(c: ContextoAmbiente, r: number): HTMLCanvasElement {
  const lado = r * 2 + 8
  const [cv, g] = tela(lado, lado)
  if (g) pintaReticuloNaTela(g, c, r, lado)
  return cv
}

/* ---------- FUNDO PRE-DESENHADO ---------- */

function semFlashes(): boolean {
  return document.documentElement.classList.contains('imx-sem-flashes')
}

function desenhaPlaca(g: CanvasRenderingContext2D, c: ContextoAmbiente, w: number, h: number, passo: number): void {
  g.clearRect(0, 0, w, h)
  g.fillStyle = c.cor('fg', 0.022)
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1)
  g.strokeStyle = c.cor('fg3', 0.16)
  g.lineWidth = 1
  const braco = Math.max(3, passo * 0.07)
  g.beginPath()
  for (let x = passo; x < w; x += passo) {
    for (let y = passo; y < h; y += passo) {
      g.moveTo(x - braco, y + 0.5)
      g.lineTo(x + braco, y + 0.5)
      g.moveTo(x + 0.5, y - braco)
      g.lineTo(x + 0.5, y + braco)
    }
  }
  g.stroke()
  g.strokeStyle = c.cor('fg3', 0.2)
  g.beginPath()
  const regua = passo / 4
  for (let y = 0, i = 0; y < h; y += regua, i++) {
    const t = i % 4 === 0 ? 9 : 4
    g.moveTo(0, y + 0.5)
    g.lineTo(t, y + 0.5)
    g.moveTo(w, y + 0.5)
    g.lineTo(w - t, y + 0.5)
  }
  for (let x = 0, i = 0; x < w; x += regua, i++) {
    const t = i % 4 === 0 ? 9 : 4
    g.moveTo(x + 0.5, h)
    g.lineTo(x + 0.5, h - t)
  }
  g.stroke()
  const m = Math.max(12, passo * 0.4)
  const l = Math.max(14, passo * 0.5)
  g.strokeStyle = c.cor('blood2', 0.32)
  g.lineWidth = 1.5
  g.beginPath()
  for (const [x, y, sx, sy] of [
    [m, m, 1, 1],
    [w - m, m, -1, 1],
    [m, h - m, 1, -1],
    [w - m, h - m, -1, -1],
  ] as const) {
    g.moveTo(x, y + sy * l)
    g.lineTo(x, y)
    g.lineTo(x + sx * l, y)
  }
  g.stroke()
}

/* ---------- PINTOR ---------- */

function criaPintor(c: ContextoAmbiente, escala: number): PintorAmbiente {
  const shader = !!c.ceu
  const { ctx } = c
  let w = c.w
  let h = c.h
  const passo = 96 * escala
  const dpr = c.dpr
  const [placa, gPlaca] = tela(w * dpr, h * dpr)
  const sprites = CORES_LED.map((t) => brilhoLed(c, t))
  const spriteLuto = brilhoLed(c, 'fg3')
  const alerta = faixaAlerta(c)
  const epico = c.intensidade === 'epico'
  const anel = epico ? reticulo(c, Math.round(88 * escala)) : null
  const anelMenor = epico ? reticulo(c, Math.round(46 * escala)) : null
  const corPoeira = c.cor('fg2', 0.5)
  const corBrilho = c.cor('gold2', 0.9)
  const corMira = c.cor('blood2', 0.55)

  const total = Math.min(132, Math.round(40 * c.densidade * (escala < 1 ? 0.5 : 1)))
  const poeira: Grao[] = []
  for (let i = 0; i < total; i++) poeira.push({ x: 0, y: 0, vx: 0, vy: 0, tam: 1, fase: 0, giro: 0, vivo: true })

  const leds: Led[] = []
  const nLeds = epico ? 10 : 6
  for (let i = 0; i < nLeds; i++) {
    const p = PADROES[i % PADROES.length] ?? { periodo: 3, acesos: [[0, 0.2]] }
    leds.push({
      x: 0,
      y: 0,
      cor: i % CORES_LED.length,
      periodo: p.periodo,
      acesos: p.acesos,
      desloca: (i * 0.37) % p.periodo,
    })
  }

  let alertaK = 0
  let fracaoK = RITMO.normal.fracao
  let brilhoK = 1
  let velK = 1
  let miraX = -1
  let miraY = -1
  let miraK = 0

  function semeia(gr: Grao, emQualquerLugar: boolean): void {
    gr.x = Math.random() * w
    gr.y = emQualquerLugar ? Math.random() * h : -4
    gr.vx = (Math.random() - 0.5) * 10 * escala
    gr.vy = (3 + Math.random() * 8) * escala
    gr.tam = (Math.random() < 0.2 ? 2 : 1) * Math.max(0.6, escala)
    gr.fase = Math.random() * Math.PI * 2
    gr.giro = 0.25 + Math.random() * 0.55
  }

  function posicionaLeds(): void {
    const e = 14 * escala
    const baixo = h - 22 * escala
    leds.forEach((l, i) => {
      if (i < 4) {
        l.x = w - 40 * escala - i * e
        l.y = baixo
      } else if (i < 6) {
        l.x = 18 * escala
        l.y = h * 0.5 + (i - 4) * e
      } else {
        l.x = 40 * escala + (i - 6) * e
        l.y = baixo
      }
    })
  }

  function redesenhaPlaca(): void {
    placa.width = Math.max(1, Math.round(w * dpr))
    placa.height = Math.max(1, Math.round(h * dpr))
    if (!gPlaca) return
    gPlaca.setTransform(dpr, 0, 0, dpr, 0, 0)
    desenhaPlaca(gPlaca, c, w, h, passo)
  }

  function luzDoLed(l: Led, t: number, calmo: boolean): number {
    if (calmo) return 0.45 + 0.35 * Math.sin(((t + l.desloca) / l.periodo) * Math.PI * 2)
    const fase = (t + l.desloca) % l.periodo
    for (const [a, b] of l.acesos) if (fase >= a && fase < b) return 1
    return 0.12
  }

  function spriteDoLed(l: Led, i: number, clima: Clima): HTMLCanvasElement | undefined {
    if (clima === 'luto') return spriteLuto
    if (clima === 'combate') return sprites[i % 2 ? AVISO : ALERTA]
    if (clima === 'descanso') return sprites[0]
    return sprites[l.cor]
  }

  function pintaLeds(t: number, clima: Clima): void {
    const calmo = semFlashes()
    const tl = t * (clima === 'combate' ? 1.4 : 1)
    let i = 0
    for (const l of leds) {
      if (clima === 'luto' && i > 0) break
      const s = spriteDoLed(l, i, clima)
      i++
      if (!s) continue
      ctx.globalAlpha = Math.min(1, luzDoLed(l, tl, calmo) * brilhoK)
      ctx.drawImage(s, l.x - 12 * escala, l.y - 12 * escala, 24 * escala, 24 * escala)
    }
  }

  function pintaPoeira(dt: number, t: number): void {
    const vivos = Math.round(poeira.length * fracaoK)
    ctx.fillStyle = corPoeira
    let i = 0
    for (const gr of poeira) {
      gr.vivo = i++ < vivos
      if (!gr.vivo) continue
      gr.x += gr.vx * velK * dt
      gr.y += gr.vy * velK * dt
      if (gr.y > h + 4 || gr.x < -4 || gr.x > w + 4) semeia(gr, false)
      ctx.globalAlpha = 0.5 * brilhoK
      ctx.fillRect(gr.x, gr.y, gr.tam, gr.tam)
    }
    ctx.fillStyle = corBrilho
    for (const gr of poeira) {
      if (!gr.vivo) continue
      const s = Math.sin(gr.fase + t * gr.giro)
      if (s < 0.92) continue
      ctx.globalAlpha = ((s - 0.92) / 0.08) * 0.8 * brilhoK
      ctx.fillRect(gr.x - gr.tam * 0.5, gr.y - gr.tam * 0.5, gr.tam * 2, gr.tam * 2)
    }
  }

  function pintaMira(dt: number): void {
    const m = c.mouse
    const alvo = m.ativo && escala >= 1 ? 1 : 0
    miraK += (alvo - miraK) * Math.min(1, dt * 8)
    if (m.ativo) {
      miraX = Math.round(m.x / passo) * passo
      miraY = Math.round(m.y / passo) * passo
    }
    if (miraK < 0.02 || miraX <= 0 || miraY <= 0) return
    const r = passo * 0.18
    const l = r * 0.5
    ctx.globalAlpha = Math.min(1, miraK * brilhoK)
    ctx.strokeStyle = corMira
    ctx.lineWidth = 1
    ctx.beginPath()
    for (const [sx, sy] of CANTOS) {
      const x = miraX + sx * r
      const y = miraY + sy * r
      ctx.moveTo(x, y - sy * l)
      ctx.lineTo(x, y)
      ctx.lineTo(x - sx * l, y)
    }
    ctx.stroke()
  }

  function pintaAlerta(t: number): void {
    if (alertaK < 0.01) return
    const pulso = 0.55 + 0.45 * Math.sin(t * Math.PI * 0.8)
    ctx.globalAlpha = alertaK * pulso
    ctx.drawImage(alerta, 0, 0, 96 * escala, h)
    ctx.save()
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(alerta, 0, 0, 96 * escala, h)
    ctx.restore()
  }

  function pintaReticulo(t: number): void {
    if (!anel || !anelMenor) return
    const x = w * 0.84
    const y = h * 0.7
    ctx.globalAlpha = Math.min(1, 0.9 * brilhoK)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(t * 0.05 * velK)
    ctx.drawImage(anel, -anel.width / 2, -anel.height / 2)
    ctx.rotate(-t * 0.13 * velK)
    ctx.drawImage(anelMenor, -anelMenor.width / 2, -anelMenor.height / 2)
    ctx.restore()
  }

  for (const gr of poeira) semeia(gr, true)
  posicionaLeds()
  redesenhaPlaca()

  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
      posicionaLeds()
      redesenhaPlaca()
      for (const gr of poeira) if (gr.x > w || gr.y > h) semeia(gr, true)
    },
    quadro(dt, t) {
      ctx.clearRect(0, 0, w, h)
      if (c.densidade <= 0) return
      const clima = c.clima()
      const r = RITMO[clima]
      const k = Math.min(1, dt * 1.5)
      alertaK += (r.alerta - alertaK) * k
      fracaoK += (r.fracao - fracaoK) * k
      brilhoK += (r.brilho - brilhoK) * k
      velK += (r.velocidade - velK) * k
      if (!shader) {
        ctx.globalAlpha = Math.min(1, brilhoK)
        ctx.drawImage(placa, 0, 0, w, h)
        pintaReticulo(t)
        pintaAlerta(t)
      }
      pintaPoeira(dt, t)
      pintaLeds(t, clima)
      pintaMira(dt)
      ctx.globalAlpha = 1
    },
  }
}

const ambiente: Ambiente = {
  fundo: comCeu(CEU, (c) => criaPintor(c, 1)),
  miniatura: comCeu(CEU, (c) => criaPintor(c, 0.4)),
}

export default ambiente
