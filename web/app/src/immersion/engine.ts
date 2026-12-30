import { t as traduz } from '@/shared/i18n/i18n'
import { lerLocal, gravarLocal } from '@/shared/state/store'
import { avisoAcao } from '@/shared/layers/layers'
import { abaixo, intensidadeAgora, intensidadeEscolhida, limitaIntensidade, sugereIntensidade } from '@/motion/level'
import { iniciaBlocos } from './block-scene'
import { corDoToken, esquemaClaro } from './colors'
import { carregaAmbiente, ehTema, lojaManifesto } from './registry'
import { aoMudarImersao, densidade } from './prefs'
import type {
  Ambiente,
  Clima,
  ContextoAmbiente,
  FabricaPintor,
  Mouse,
  Origem,
  Particula,
  PintorAmbiente,
  Rajada,
  TokenCor,
} from './types'

/* ---------- CAMADAS ---------- */

type Camada = {
  cv: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  pintor: PintorAmbiente | null
  w: number
  h: number
}

const mouse: Mouse = { x: -1, y: -1, ativo: false }
let clima: Clima = 'normal'
let fundo: Camada | null = null
let frente: Camada | null = null
let efeitos: Camada | null = null
let ambiente: Ambiente | null = null
let temaDoAmbiente = ''
let esquemaDoAmbiente = ''
let quadro = 0
let antes = 0
let t0 = 0
let maxDpr = 1.5

function cria(id: string, classe: string, pai: HTMLElement): Camada | null {
  const cv = document.createElement('canvas')
  cv.id = id
  cv.className = classe
  cv.setAttribute('aria-hidden', 'true')
  const ctx = cv.getContext('2d')
  if (!ctx) return null
  pai.appendChild(cv)
  return { cv, ctx, pintor: null, w: 0, h: 0 }
}

function mede(c: Camada): void {
  const dpr = Math.min(devicePixelRatio || 1, maxDpr)
  const w = innerWidth
  const h = innerHeight
  if (c.w === w && c.h === h && c.cv.width === Math.round(w * dpr)) return
  c.w = w
  c.h = h
  c.cv.width = Math.round(w * dpr)
  c.cv.height = Math.round(h * dpr)
  c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.pintor?.redimensiona?.(w, h)
}

function contextoDe(ctx: CanvasRenderingContext2D, w: number, h: number, d = densidade()): ContextoAmbiente {
  return {
    ctx,
    w,
    h,
    dpr: Math.min(devicePixelRatio || 1, maxDpr),
    intensidade: intensidadeAgora(),
    densidade: d,
    claro: esquemaClaro(),
    cor: (t: TokenCor, a = 1) => corDoToken(t, a),
    mouse,
    clima: () => clima,
  }
}

function monta(c: Camada | null, f: FabricaPintor | undefined): void {
  if (!c) return
  c.pintor?.fim?.()
  c.pintor = null
  c.ctx.clearRect(0, 0, c.w, c.h)
  if (!f) return
  mede(c)
  try {
    c.pintor = f(contextoDe(c.ctx, c.w, c.h))
  } catch {
    c.pintor = null
  }
}

function ativo(): boolean {
  return densidade() > 0 && !!ambiente
}

function remonta(): void {
  const liga = ativo()
  document.documentElement.classList.toggle('amb-vivo', liga)
  monta(fundo, liga ? ambiente?.fundo : undefined)
  monta(frente, liga ? ambiente?.frente : undefined)
  agenda()
}

async function trocaAmbiente(id: string): Promise<void> {
  if (!ehTema(id) || id === temaDoAmbiente) return
  temaDoAmbiente = id
  const a = await carregaAmbiente(id).catch(() => null)
  if (temaDoAmbiente !== id) return
  ambiente = a
  remonta()
}

/* ---------- PARTICULAS DE EFEITO ---------- */

const vivas: { p: Particula; r: Rajada }[] = []
const MAX_EFEITO = 420

function entre(a: [number, number] | undefined, padrao: [number, number]): number {
  const [x, y] = a ?? padrao
  return x + Math.random() * (y - x)
}

function pontoDeOrigem(o: Origem, w: number, h: number): () => [number, number] {
  if (typeof o === 'object') return () => [o.x, o.y]
  if (o === 'topo') return () => [Math.random() * w, -10]
  if (o === 'base') return () => [Math.random() * w, h + 10]
  if (o === 'bordas') {
    return () => {
      const lado = Math.floor(Math.random() * 4)
      if (lado === 0) return [Math.random() * w, 0]
      if (lado === 1) return [w, Math.random() * h]
      if (lado === 2) return [Math.random() * w, h]
      return [0, Math.random() * h]
    }
  }
  return () => [w / 2, h / 2]
}

export function rajada(r: Rajada, onde: Origem = 'centro'): void {
  const d = densidade()
  if (!efeitos || d <= 0) return
  mede(efeitos)
  const n = Math.min(Math.round(r.n * Math.min(d, 1.6)), MAX_EFEITO - vivas.length)
  const ponto = pontoDeOrigem(onde, efeitos.w, efeitos.h)
  const cores = r.cores.map((c) => corDoToken(c))
  for (let i = 0; i < n; i++) {
    const [x, y] = ponto()
    const espalha = r.espalha ?? Math.PI * 2
    const ang = (r.direcao ?? -Math.PI / 2) + (Math.random() - 0.5) * espalha
    const v = entre(r.velocidade, [60, 200])
    const vida = entre(r.vida, [0.6, 1.2])
    vivas.push({
      r,
      p: {
        x,
        y,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v,
        vida,
        total: vida,
        tam: entre(r.tamanho, [2, 4]),
        giro: (Math.random() - 0.5) * 8,
        ang: Math.random() * Math.PI * 2,
        cor: cores[i % cores.length] ?? 'white',
        semente: Math.random(),
      },
    })
  }
  agenda()
}

const halos = new Map<string, HTMLCanvasElement>()

function halo(cor: string): HTMLCanvasElement {
  let h = halos.get(cor)
  if (h) return h
  h = document.createElement('canvas')
  h.width = 32
  h.height = 32
  const x = h.getContext('2d')
  if (x) {
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16)
    g.addColorStop(0, cor)
    g.addColorStop(1, cor.replace(/\/\s*[\d.]+\)$/, '/ 0)'))
    x.fillStyle = g
    x.fillRect(0, 0, 32, 32)
  }
  if (halos.size > 48) halos.clear()
  halos.set(cor, h)
  return h
}

function desenhaParticula(
  c: CanvasRenderingContext2D,
  p: Particula,
  forma: Rajada['forma'],
  f: number,
  brilho = false,
): void {
  c.globalAlpha = Math.max(0, Math.min(1, f * 1.4))
  c.fillStyle = p.cor
  c.strokeStyle = p.cor
  const s = p.tam
  if (brilho) {
    const r = s * 4
    const a = c.globalAlpha
    c.globalAlpha = a * 0.55
    c.drawImage(halo(p.cor), p.x - r, p.y - r, r * 2, r * 2)
    c.globalAlpha = a
  }
  c.save()
  c.translate(p.x, p.y)
  c.rotate(p.ang)
  switch (forma) {
    case 'faisca':
    case 'traco':
      c.lineWidth = Math.max(1, s * 0.5)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-p.vx * 0.03, -p.vy * 0.03)
      c.stroke()
      break
    case 'folha':
      c.beginPath()
      c.ellipse(0, 0, s * 1.8, s * 0.8, 0, 0, Math.PI * 2)
      c.fill()
      break
    case 'gota':
      c.beginPath()
      c.arc(0, 0, s, 0, Math.PI)
      c.lineTo(0, -s * 2)
      c.closePath()
      c.fill()
      break
    case 'bolha':
    case 'anel':
      c.lineWidth = 1
      c.beginPath()
      c.arc(0, 0, s, 0, Math.PI * 2)
      c.stroke()
      break
    case 'estrela':
      c.beginPath()
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? s * 0.4 : s * 1.6
        const a = (i * Math.PI) / 4
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      c.closePath()
      c.fill()
      break
    case 'pixel':
      c.fillRect(-s / 2, -s / 2, s, s)
      break
    case 'papel':
    case 'cinza':
      c.fillRect(-s, -s * 0.6, s * 2, s * 1.2)
      break
    case 'moeda':
      c.beginPath()
      c.ellipse(0, 0, s * 1.3, s * 1.3 * Math.abs(Math.cos(p.ang * 2)) + 0.5, 0, 0, Math.PI * 2)
      c.fill()
      break
    case 'runa':
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(0, -s * 1.5)
      c.lineTo(0, s * 1.5)
      c.moveTo(0, -s * 0.6)
      c.lineTo(s, -s * 1.3)
      c.moveTo(0, s * 0.2)
      c.lineTo(-s, -s * 0.5)
      c.stroke()
      break
    case 'fumaca':
      c.globalAlpha *= 0.35
      c.beginPath()
      c.arc(0, 0, s * (2.5 - f), 0, Math.PI * 2)
      c.fill()
      break
    default:
      c.beginPath()
      c.arc(0, 0, s, 0, Math.PI * 2)
      c.fill()
  }
  c.restore()
  c.globalAlpha = 1
}

function passaEfeitos(dt: number): void {
  const e = efeitos
  if (!e) return
  e.ctx.clearRect(0, 0, e.w, e.h)
  for (let i = vivas.length - 1; i >= 0; i--) {
    const x = vivas[i]
    if (!x) continue
    const { p, r } = x
    p.vida -= dt
    if (p.vida <= 0) {
      vivas.splice(i, 1)
      continue
    }
    const arrasto = Math.exp(-(r.arrasto ?? 1) * dt)
    p.vx *= arrasto
    p.vy = p.vy * arrasto + (r.gravidade ?? 0) * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.ang += p.giro * dt
    const f = p.vida / p.total
    if (r.desenha) {
      e.ctx.save()
      r.desenha(e.ctx, p, f)
      e.ctx.restore()
    } else desenhaParticula(e.ctx, p, r.forma, f, r.brilho)
  }
}

/* ---------- LACO ---------- */

let parado = false

function agenda(): void {
  if (!quadro) quadro = requestAnimationFrame(passo)
}

function passo(t: number): void {
  quadro = 0
  if (document.hidden || document.documentElement.classList.contains('pausado')) return
  const dt = Math.min(0.05, antes ? (t - antes) / 1000 : 0.016)
  if (antes && t - antes < 15) {
    agenda()
    return
  }
  antes = t
  t0 ||= t
  monitora(t)
  const anda = ativo() && !parado
  if (anda) pintaCamadas(dt, (t - t0) / 1000)
  if (vivas.length || efeitos?.cv.dataset.sujo) {
    passaEfeitos(dt)
    if (efeitos) efeitos.cv.dataset.sujo = vivas.length ? '1' : ''
  }
  if (anda || vivas.length) agenda()
  else antes = 0
}

function pintaCamadas(dt: number, s: number): void {
  for (const c of [fundo, frente]) {
    if (!c?.pintor) continue
    mede(c)
    try {
      c.pintor.quadro(dt, s)
    } catch {
      c.pintor = null
    }
  }
}

/* ---------- MONITOR DE QUADROS ---------- */

const janela: number[] = []
let ultimoQuadro = 0
let inicioMonitor = 0
let ruins = 0
let rebaixou = false

function monitora(t: number): void {
  if (rebaixou || !ativo() || parado || navigator.webdriver) {
    ultimoQuadro = 0
    return
  }
  inicioMonitor ||= t + 8000
  if (ultimoQuadro) janela.push(t - ultimoQuadro)
  ultimoQuadro = t
  if (t < inicioMonitor || janela.length < 150) return
  const media = janela.reduce((a, b) => a + b, 0) / janela.length
  janela.length = 0
  const fps = 1000 / media
  ruins = fps < 45 ? ruins + 1 : 0
  if (ruins < 2) return
  rebaixou = true
  aliviaImersao()
}

export function aliviaImersao(): void {
  limitaIntensidade(abaixo(intensidadeAgora()))
  avisoAcao(traduz('Deixei a imersão mais leve para tudo correr liso.'), traduz('Desfazer'), () =>
    limitaIntensidade(null),
  )
}

export function avisaComecoLeve(): void {
  avisoAcao(traduz('A imersão começou no Mínimo para tudo correr leve.'), traduz('Mudar'), () =>
    sugereIntensidade(null),
  )
}

function aparelhoFraco(): boolean {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  return (navigator.hardwareConcurrency || 8) <= 2 || (mem !== undefined && mem <= 2)
}

/* ---------- PARTIDA ---------- */

export function mudaClima(c: Clima): void {
  clima = c
  document.documentElement.dataset.clima = c
}

export function acordaMotor(): void {
  antes = 0
  ultimoQuadro = 0
  agenda()
}

export function iniciaMotor(): void {
  const atmo = document.querySelector<HTMLElement>('.atmo')
  if (!atmo || fundo) return
  maxDpr = aparelhoFraco() ? 1 : 1.5
  if (aparelhoFraco() && intensidadeEscolhida() === null) {
    sugereIntensidade('minimo')
    if (!lerLocal('grim_imx_leve')) {
      gravarLocal('grim_imx_leve', '1')
      setTimeout(avisaComecoLeve, 2500)
    }
  }
  fundo = cria('ambFundo', 'amb amb-fundo', atmo)
  frente = cria('ambFrente', 'amb amb-frente', document.body)
  efeitos = cria('ambEfeitos', 'amb amb-efeitos', document.body)
  iniciaBlocos({
    fabrica: () => (ativo() ? (ambiente?.bloco ?? null) : null),
    contexto: (ctx, w, h, dpr) => ({ ...contextoDe(ctx, w, h), dpr }),
  })
  const id = lojaManifesto.get().id || document.documentElement.dataset.tema || ''
  void trocaAmbiente(id)
  lojaManifesto.assina(() => {
    void trocaAmbiente(lojaManifesto.get().id)
  })
  esquemaDoAmbiente = document.documentElement.dataset.esquema ?? ''
  new MutationObserver(() => {
    const t = document.documentElement.dataset.tema ?? ''
    const e = document.documentElement.dataset.esquema ?? ''
    if (t !== temaDoAmbiente) void trocaAmbiente(t)
    else if (e !== esquemaDoAmbiente) remonta()
    esquemaDoAmbiente = e
    const q = document.documentElement.classList.contains('quieto')
    if (q !== parado) {
      parado = q
      agenda()
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema', 'data-esquema', 'class'] })
  aoMudarImersao(() => {
    const vivo = document.documentElement.classList.contains('amb-vivo')
    if (vivo !== ativo() || ativo()) remonta()
  })
  addEventListener(
    'resize',
    () => {
      for (const c of [fundo, frente, efeitos]) if (c) mede(c)
    },
    { passive: true },
  )
  addEventListener(
    'pointermove',
    (e) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
      mouse.ativo = e.pointerType === 'mouse'
    },
    { passive: true },
  )
  document.addEventListener('pointerleave', () => {
    mouse.ativo = false
  })
  document.addEventListener('visibilitychange', () => {
    antes = 0
    ultimoQuadro = 0
    if (!document.hidden) agenda()
  })
}
