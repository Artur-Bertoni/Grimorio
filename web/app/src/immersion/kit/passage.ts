import type { ContextoAmbiente, FabricaPintor, Sintetizador } from '@/immersion/types'
import { sorte, tela } from './paint'

/* ---------- O QUE PASSA AO FUNDO DE TEMPOS EM TEMPOS ---------- */

export type Cruzando = {
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  t: number
  dt: number
  p: number
  lado: 1 | -1
  sorteio: number
}

type SomDaPassagem = { em: number; vol?: number; faz: (s: Sintetizador, k: number) => void }

export type Passagem = {
  dura: number
  som?: SomDaPassagem | readonly SomDaPassagem[]
  espera?: readonly [number, number]
  primeira?: readonly [number, number]
  forca?: (p: number) => number
  comeca?: (w: number, h: number) => void
  desenha: (q: Cruzando) => void
}

type Passa = (dt: number, w: number, h: number, t: number) => void

const RITMO = { normal: 0.5, combate: 0.64, descanso: 0.42, luto: 0.38 } as const
const LENTO = 0.64
const ESPERA = [110, 240] as const
const PRIMEIRA = [50, 110] as const
const APAGA = 0.42
const FORCA = { epico: 0.55, equilibrado: 0.42 } as const

/* ---------- NAO PASSA NADA COM A PESSOA OCUPADA ---------- */

function ocupada(): boolean {
  return !!document.querySelector('.ov, dialog[open]') || !!document.activeElement?.matches('input,textarea,select')
}

/* ---------- AS CORES DELAS, MAIS APAGADAS QUE AS DO TEMA ---------- */

export function apaga(cor: string, quanto = APAGA): string {
  const n = cor.match(/[\d.]+/g)?.map(Number) ?? []
  const [r, g, b, a] = n
  if (!cor.startsWith('rgb') || r === undefined || g === undefined || b === undefined) return cor
  const cinza = r * 0.3 + g * 0.59 + b * 0.11
  const [x, y, z] = [r, g, b].map((v) => Math.round(v + (cinza - v) * quanto))
  return `rgb(${x} ${y} ${z} / ${a ?? 1})`
}

/* ---------- CHAMAR AGORA (BESTIARIO) ---------- */

type Chamado = { em?: number; qual?: number }
const EVENTO = 'grim:passagem'
let chamado: Chamado = {}
let chamadas = 0

globalThis.addEventListener?.(EVENTO, (e) => {
  chamado = (e as CustomEvent<Chamado | null>).detail ?? {}
  chamadas++
})

export function chamaPassagem(o: Chamado = {}): void {
  dispatchEvent(new CustomEvent(EVENTO, { detail: o }))
}

/* ---------- O SOM DELAS, SO COM A TRILHA DO MUNDO ---------- */

type Ouvinte = (faz: SomDaPassagem['faz'], vol: number) => void
let ouvinte: Ouvinte | null = null

export function ouveAsPassagens(fn: Ouvinte): void {
  ouvinte = fn
}

function toca(o: Passagem, antes: number, agora: number): void {
  if (!ouvinte || !o.som) return
  for (const s of [o.som].flat() as SomDaPassagem[]) if (s.em > antes && s.em <= agora) ouvinte(s.faz, s.vol ?? 0.12)
}

/* ---------- UMA, OU VARIAS QUE SE REVEZAM ---------- */

export function passagem(c: ContextoAmbiente, ...lista: [Passagem, ...Passagem[]]): Passa {
  const [de, ate] = lista[0].primeira ?? PRIMEIRA
  let falta = sorte(de, ate)
  let andou = -1
  let relogio = 0
  let lado: 1 | -1 = 1
  let sorteio = 0
  let vistas = chamadas
  let qual = Math.floor(sorte(0, lista.length))
  let folha: HTMLCanvasElement | null = null

  function comeca(w: number, h: number, em = 0): void {
    const o = lista[qual] ?? lista[0]
    andou = em * o.dura
    lado = sorte() < 0.5 ? 1 : -1
    sorteio = sorte()
    o.comeca?.(w, h)
  }

  return (dt, w, h) => {
    if (c.intensidade === 'minimo' || c.densidade <= 0 || w < Math.min(480, innerWidth * 0.8)) return
    if (vistas !== chamadas) {
      vistas = chamadas
      qual = (chamado.qual ?? (andou < 0 ? qual : qual + 1)) % lista.length
      comeca(w, h, chamado.em)
    }
    if (andou < 0) {
      falta -= dt
      if (falta > 0) return
      if (ocupada()) {
        falta = 6
        return
      }
      comeca(w, h)
      return
    }
    const o = lista[qual] ?? lista[0]
    const devagar = dt * LENTO
    relogio += devagar
    const antes = andou / o.dura || -1
    andou += dt * RITMO[c.clima()]
    const p = andou / o.dura
    toca(o, antes, p)
    if (p >= 1) {
      andou = -1
      folha = null
      const [a, b] = o.espera ?? ESPERA
      falta = sorte(a, b)
      qual = (qual + 1) % lista.length
      return
    }
    const larg = Math.round(w * c.dpr)
    const alt = Math.round(h * c.dpr)
    if (folha?.width !== larg || folha.height !== alt) folha = tela(larg, alt, () => {})
    const g = folha.getContext('2d')
    if (!g) return
    g.setTransform(c.dpr, 0, 0, c.dpr, 0, 0)
    g.clearRect(0, 0, w, h)
    g.save()
    o.desenha({ ctx: g, w, h, t: relogio, dt: devagar, p, lado, sorteio })
    g.restore()
    c.ctx.save()
    c.ctx.globalAlpha = o.forca?.(p) ?? (c.intensidade === 'epico' ? FORCA.epico : FORCA.equilibrado)
    c.ctx.globalCompositeOperation = 'source-over'
    c.ctx.drawImage(folha, 0, 0, w, h)
    c.ctx.restore()
  }
}

/* ---------- NUM AMBIENTE QUE JA EXISTE ---------- */

export function comPassagem(
  fabrica: FabricaPintor,
  monta: (c: ContextoAmbiente) => Passa,
  o: { limpa?: boolean } = {},
): FabricaPintor {
  return (c) => {
    const pintor = fabrica(c)
    if (c.densidade <= 0 || c.intensidade === 'minimo') return pintor
    const passa = monta({ ...c, cor: (token, a) => apaga(c.cor(token, a)) })
    let w = c.w
    let h = c.h
    return {
      redimensiona(nw, nh) {
        w = nw
        h = nh
        pintor.redimensiona?.(nw, nh)
      },
      quadro(dt, t) {
        if (o.limpa) c.ctx.clearRect(0, 0, w, h)
        pintor.quadro(dt, t)
        passa(dt, w, h, t)
        c.ctx.globalAlpha = 1
        c.ctx.globalCompositeOperation = 'source-over'
      },
      fim() {
        pintor.fim?.()
      },
    }
  }
}

export const entre = (p: number, a: number, b: number): number => {
  const k = Math.max(0, Math.min(1, (p - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

export const ida = (p: number, a: number, b: number, fim = 1): number => entre(p, 0, a) * entre(p, fim, b)
