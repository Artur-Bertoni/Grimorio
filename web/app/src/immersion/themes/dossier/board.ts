import type { ContextoAmbiente, PintorAmbiente } from '@/immersion/types'
import { desenhaAlfinete, desenhaBarbante, type Alfinete, type CoresBarbante } from './red-string'

/* ---------- QUADRO DE PISTAS SOBRE A TELA ---------- */

const SELETOR = '.ccard,.cad,.pc,.seccols>.sec-wrap,.caixa,.sbody>.blk,.ep'
const MAX = 40
const MAX_FIOS = 7
const ALCANCE = 640
const PERTO = 40

type Marca = { fx: number; liga1: boolean; liga2: boolean }

const marcas = new WeakMap<Element, Marca>()
let semente = 7

function proximo(): number {
  semente = (semente * 1103515245 + 12345) % 2147483648
  return semente / 2147483648
}

function marcaDe(el: Element): Marca {
  let m = marcas.get(el)
  if (!m) {
    m = { fx: 0.18 + proximo() * 0.64, liga1: proximo() < 0.55, liga2: proximo() < 0.22 }
    marcas.set(el, m)
  }
  return m
}

const xs = new Float32Array(MAX)
const ys = new Float32Array(MAX)
const liga1 = new Uint8Array(MAX)
const liga2 = new Uint8Array(MAX)
const usado = new Uint8Array(MAX)
let n = 0

function mede(): void {
  pedido = 0
  n = 0
  const altura = innerHeight
  for (const el of document.querySelectorAll(SELETOR)) {
    if (n >= MAX) break
    if (el.closest('.ov,[inert]')) continue
    const r = el.getBoundingClientRect()
    if (r.width < 40 || r.height < 24 || r.bottom < -200 || r.top > altura + 200) continue
    const m = marcaDe(el)
    xs[n] = r.left + r.width * m.fx
    ys[n] = r.top + 7
    liga1[n] = m.liga1 ? 1 : 0
    liga2[n] = m.liga2 ? 1 : 0
    n++
  }
}

/* ---------- QUANDO MEDIR ---------- */

let pedido = 0
let assinantes = 0
let relogio = 0
let observa: MutationObserver | null = null

function agenda(): void {
  if (!pedido) pedido = requestAnimationFrame(mede)
}

function liga(): void {
  assinantes++
  if (assinantes > 1) return
  addEventListener('scroll', agenda, { capture: true, passive: true })
  addEventListener('resize', agenda)
  observa = new MutationObserver(agenda)
  observa.observe(document.getElementById('raiz') ?? document.body, { childList: true, subtree: true })
  relogio = globalThis.setInterval(agenda, 1500)
  agenda()
}

function desliga(): void {
  assinantes = Math.max(0, assinantes - 1)
  if (assinantes > 0) return
  removeEventListener('scroll', agenda, { capture: true })
  removeEventListener('resize', agenda)
  observa?.disconnect()
  observa = null
  globalThis.clearInterval(relogio)
  cancelAnimationFrame(pedido)
  pedido = 0
  n = 0
}

/* ---------- DESENHO ---------- */

const pa: Alfinete = { x: 0, y: 0 }
const pb: Alfinete = { x: 0, y: 0 }

function fio(ctx: CanvasRenderingContext2D, i: number, j: number, cores: CoresBarbante): boolean {
  const ax = xs[i] ?? 0
  const ay = ys[i] ?? 0
  const bx = xs[j] ?? 0
  const by = ys[j] ?? 0
  const d = Math.hypot(bx - ax, by - ay)
  if (d > ALCANCE || d < PERTO) return false
  pa.x = ax
  pa.y = ay
  pb.x = bx
  pb.y = by
  desenhaBarbante(ctx, pa, pb, cores, 0.1, 1.3)
  usado[i] = 1
  usado[j] = 1
  return true
}

function desenhaFios(ctx: CanvasRenderingContext2D, cores: CoresBarbante): void {
  usado.fill(0)
  let fios = 0
  for (let i = 0; i < n && fios < MAX_FIOS; i++) {
    if (liga1[i] && i + 1 < n && fio(ctx, i, i + 1, cores)) fios++
    if (fios < MAX_FIOS && liga2[i] && i + 2 < n && fio(ctx, i, i + 2, cores)) fios++
  }
}

function desenhaPinos(ctx: CanvasRenderingContext2D, cores: CoresBarbante): void {
  for (let i = 0; i < n; i++) {
    if (!usado[i]) continue
    pa.x = xs[i] ?? 0
    pa.y = ys[i] ?? 0
    desenhaAlfinete(ctx, pa, cores, 4)
  }
}

function coresDoQuadro(c: ContextoAmbiente): CoresBarbante {
  return { linha: c.cor('blood', 0.62), sombra: c.cor('fg', 0.14), alfinete: c.cor('blood'), reflexo: c.cor('bg', 0.7) }
}

/* ---------- NA FRENTE DOS BLOCOS ---------- */

export function quadroDePistas(c: ContextoAmbiente): PintorAmbiente {
  const cores = coresDoQuadro(c)
  let w = c.w
  let h = c.h
  liga()
  return {
    redimensiona(nw, nh) {
      w = nw
      h = nh
    },
    quadro() {
      c.ctx.clearRect(0, 0, w, h)
      if (c.densidade <= 0) return
      desenhaFios(c.ctx, cores)
      desenhaPinos(c.ctx, cores)
    },
    fim() {
      desliga()
    },
  }
}
