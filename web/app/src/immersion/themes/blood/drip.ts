import {
  cor01,
  criaBolhas,
  engrossa,
  escorreFio,
  fluidoDisponivel,
  novoFio,
  pintaFluido,
  poeBolha,
  poeFio,
  type Fio,
  type Fisica,
  type Material,
} from '@/immersion/fluid'
import { corDoToken } from '@/immersion/colors'

/* ---------- ONDE ESCORRE ---------- */

const BLOCOS =
  '.ccard, .cad, .pc, .seccols > .sec-wrap, .caixa, .sbody > .blk, .cv .card, .evcard, .qcard, .post, .resitem'
const PEQUENOS = '.cv .card, .qcard, .post, .resitem'

const FISICA: Fisica = { peso: 1.7, segura: 0.27, perde: 0.34, fino: 0.5, seca: 0.35, passo: 0.42 }
const MAX = 3000
const ALTO = 640

const acaso = (a: number, b: number) => a + Math.random() * (b - a)

type Pulso = { f: Fio; i: number; r: number }
type Poca = {
  bloco: HTMLElement
  cv: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  k: number
  t: number
  borda: { x: number; r: number; em: number }[]
  fios: Fio[]
  pulsos: Pulso[]
  proximo: number
  sai: boolean
}

let bolhas: ReturnType<typeof criaBolhas> | null = null
let material: Material | null = null
let corDe = ''
let quadro = 0
let antes = 0
const pocas = new Set<Poca>()

function tinta(): Material {
  const chave = document.documentElement.dataset.esquema ?? ''
  if (material && corDe === chave) return material
  corDe = chave
  const c = cor01(corDoToken('blood', 1))
  material = {
    cor: c,
    fundo: [c[0] * 0.24, c[1] * 0.12, c[2] * 0.12],
    brilho: [1, 0.86, 0.84],
    agua: false,
  }
  return material
}

/* ---------- UM BLOCO SANGRA ---------- */

function abre(bloco: HTMLElement): void {
  for (const p of pocas) {
    if (p.bloco === bloco && !p.sai) return
    fecha(p)
  }
  const w = bloco.clientWidth
  const capa = bloco.querySelector(':scope > .ccimg')?.getBoundingClientRect()
  const cima = capa && capa.width > w * 0.9 ? Math.round(capa.bottom - bloco.getBoundingClientRect().top) : 0
  const h = Math.min(ALTO, bloco.clientHeight - cima)
  if (w < 40 || h < 24) return
  const cv = document.createElement('canvas')
  cv.className = 'escorrido'
  cv.setAttribute('aria-hidden', 'true')
  const dpr = Math.min(1.5, devicePixelRatio || 1)
  cv.width = Math.round(w * dpr)
  cv.height = Math.round(h * dpr)
  if (cima) cv.style.top = cima + 'px'
  cv.style.width = w + 'px'
  cv.style.height = h + 'px'
  const ctx = cv.getContext('2d')
  if (!ctx) return
  ctx.scale(dpr, dpr)
  const k = bloco.matches(PEQUENOS) ? 0.6 : 1
  const borda: Poca['borda'] = []
  const passo = 5 * k
  const f1 = acaso(0, 9)
  const f2 = acaso(0, 9)
  for (let x = -passo; x <= w + passo; x += passo) {
    const onda = 0.5 + 0.3 * Math.sin(x * 0.021 + f1) + 0.2 * Math.sin(x * 0.067 + f2)
    borda.push({ x, r: (2.6 + onda * 3.6) * k, em: acaso(0, 0.25) + (1 - onda) * 0.5 })
  }
  const n = Math.max(2, Math.min(18, Math.round(w / (52 * k))))
  const vao = w / n
  const fios: Fio[] = []
  for (let i = 0; i < n; i++) {
    const cheio = (Math.random() < 0.3 ? acaso(5, 6.6) : acaso(2.5, 4.6)) * k
    const x = vao * (i + 0.5) + acaso(-0.42, 0.42) * vao
    fios.push(novoFio(x, 1.5 * k, cheio, acaso(0.1, 1) + (i % 3) * acaso(0.2, 1.5)))
  }
  const poca: Poca = { bloco, cv, ctx, w, h, k, t: 0, borda, fios, pulsos: [], proximo: 3.2, sai: false }
  bloco.append(cv)
  pocas.add(poca)
  if (!quadro) {
    antes = performance.now()
    quadro = requestAnimationFrame(anda)
  }
}

function fecha(p: Poca): void {
  if (p.sai) return
  p.sai = true
  p.cv.classList.add('sai')
  setTimeout(() => {
    p.cv.remove()
    pocas.delete(p)
  }, 420)
}

function pulsa(p: Poca, dt: number): void {
  p.proximo -= dt
  if (p.proximo <= 0) {
    p.proximo = acaso(0.9, 2.4)
    const f = p.fios[Math.floor(Math.random() * p.fios.length)]
    if (f?.parado && f.rastro.length > 4 && f.y < p.h + 20) p.pulsos.push({ f, i: 0, r: f.cheio * acaso(0.6, 0.85) })
  }
  p.pulsos = p.pulsos.filter((u) => {
    u.i += dt * (26 + u.r * 9)
    if (u.i < u.f.rastro.length - 1) return true
    engrossa(u.f, u.r)
    return false
  })
}

function desenha(p: Poca, dt: number): void {
  bolhas ??= criaBolhas(MAX)
  bolhas.n = 0
  p.t += dt
  for (const b of p.borda) {
    const q = Math.min(1, Math.max(0, (p.t - b.em) / 0.9))
    poeBolha(bolhas, b.x, 0, b.r * (1 - (1 - q) ** 3), 0.72)
  }
  pulsa(p, dt)
  for (const f of p.fios) {
    if (f.y < p.h + 30) escorreFio(f, dt, FISICA)
    poeFio(bolhas, f)
  }
  for (const u of p.pulsos) {
    const a = u.f.rastro[Math.floor(u.i)]
    if (a) poeBolha(bolhas, a.x, a.y, u.r, 0.7)
  }
  p.ctx.clearRect(0, 0, p.w, p.h)
  pintaFluido(p.ctx, bolhas, p.w, p.h, p.cv.width / p.w, tinta())
}

function anda(agora: number): void {
  const dt = Math.min(0.05, (agora - antes) / 1000)
  antes = agora
  if (!document.documentElement.classList.contains('quieto')) for (const p of pocas) desenha(p, dt)
  for (const p of pocas) if (!p.bloco.isConnected) pocas.delete(p)
  quadro = pocas.size ? requestAnimationFrame(anda) : 0
}

/* ---------- LIGA E DESLIGA ---------- */

function vale(): boolean {
  const h = document.documentElement
  return h.dataset.tema === 'sangue' && (h.dataset.int === 'epico' || h.dataset.int === 'equilibrado')
}

function entra(e: PointerEvent): void {
  if (e.pointerType === 'touch') return
  const alvo = e.target instanceof Element ? e.target.closest<HTMLElement>(BLOCOS) : null
  const liga = vale() && !!alvo && fluidoDisponivel()
  document.documentElement.classList.toggle('escorre-vivo', vale() && fluidoDisponivel())
  if (liga && alvo) abre(alvo)
  else for (const p of pocas) fecha(p)
}

let ligado = false

export function ligaEscorrido(): void {
  if (ligado) return
  ligado = true
  addEventListener('pointerover', entra, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => {
    for (const p of pocas) fecha(p)
  })
}
