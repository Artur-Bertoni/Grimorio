import type { ContextoAmbiente, FabricaBloco, PintorDeBloco } from './types'

const BLOCOS =
  '.ccard:not(.dccard),.cad,.pc,.seccols>.sec-wrap,.caixa,.sbody>.blk,.cv .card,.evcard,.qcard,.post,.resitem,.guia-cartao,.cartao'
const PIXELS = 1_400_000
const ABRE = 1.1
const FECHA = 0.7
const DEMORA = 260
const RITMO = 0.7
const FORCA = 0.62

/* ---------- O MUNDO DENTRO DO BLOCO SOB O MOUSE ---------- */

type Cena = {
  bloco: HTMLElement
  cv: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  pinta: PintorDeBloco
  w: number
  h: number
  p: number
  t: number
  sai: boolean
  cortado: boolean
}

type Palco = {
  fabrica: () => FabricaBloco | null
  contexto: (ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number) => ContextoAmbiente
}

export function iniciaBlocos(palco: Palco): void {
  if (!matchMedia('(hover: hover)').matches) return
  let cenas: Cena[] = []
  let atual: HTMLElement | null = null
  let espera = 0
  let raf = 0
  let antes = 0

  const laco = (agora: number) => {
    raf = 0
    const dt = antes ? Math.min(0.05, (agora - antes) / 1000) : 0
    antes = agora
    const quieto = document.documentElement.classList.contains('quieto')
    for (const s of cenas) {
      s.p = Math.max(0, Math.min(1, s.p + (s.sai ? -dt / FECHA : dt / ABRE)))
      if (quieto && !s.sai) continue
      s.t += dt * RITMO
      s.ctx.globalAlpha = 1
      s.ctx.globalCompositeOperation = 'source-over'
      s.ctx.clearRect(0, 0, s.w, s.h)
      const p = s.p * s.p * (3 - 2 * s.p)
      s.cv.style.opacity = String(p * FORCA)
      s.pinta({ ctx: s.ctx, w: s.w, h: s.h, dt: dt * RITMO, t: s.t, p })
    }
    cenas = cenas.filter((s) => {
      const fica = s.bloco.isConnected && !(s.sai && s.p <= 0)
      if (!fica) s.cv.remove()
      return fica
    })
    if (cenas.length && !document.hidden) raf = requestAnimationFrame(laco)
    else antes = 0
  }
  const anda = () => {
    raf ||= requestAnimationFrame(laco)
  }

  function abre(bloco: HTMLElement): void {
    const volta = cenas.find((s) => s.bloco === bloco)
    if (volta) {
      volta.sai = false
      return
    }
    const fabrica = palco.fabrica()
    const caixa = bloco.getBoundingClientRect()
    const w = bloco.clientWidth
    const capa = bloco.querySelector(':scope > .ccimg')?.getBoundingClientRect()
    const cima = Math.max(0, -caixa.top, capa && capa.width > w * 0.9 ? capa.bottom - caixa.top : 0)
    const h = Math.min(bloco.clientHeight, innerHeight - caixa.top) - cima
    if (!fabrica || w < 120 || h < 44) return
    const cv = document.createElement('canvas')
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(PIXELS / (w * h)))
    cv.className = 'blocovivo'
    cv.setAttribute('aria-hidden', 'true')
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
    cv.style.cssText = `top:${cima}px;width:${w}px;height:${h}px;opacity:0`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const pinta = fabrica(palco.contexto(ctx, w, h, dpr))
    bloco.appendChild(cv)
    cenas.push({ bloco, cv, ctx, pinta, w, h, p: 0, t: 0, sai: false, cortado: h < bloco.clientHeight - 2 })
    anda()
  }

  function solta(): void {
    for (const s of cenas) s.sai = true
    anda()
  }

  function visita(alvo: EventTarget | null): void {
    const bloco = alvo instanceof Element ? alvo.closest<HTMLElement>(BLOCOS) : null
    if (bloco === atual) return
    atual = bloco
    clearTimeout(espera)
    solta()
    if (bloco) espera = setTimeout(() => abre(bloco), DEMORA)
  }

  document.addEventListener('pointerover', (e) => e.pointerType === 'mouse' && visita(e.target), { passive: true })
  document.documentElement.addEventListener('pointerleave', () => visita(null))
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && cenas.length) anda()
  })
  addEventListener(
    'scroll',
    () => {
      if (!cenas.some((s) => s.cortado && !s.sai)) return
      atual = null
      solta()
    },
    { passive: true, capture: true },
  )
  new MutationObserver(() => {
    atual = null
    for (const s of cenas) s.cv.remove()
    cenas = []
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema', 'data-esquema', 'data-int'] })
}
