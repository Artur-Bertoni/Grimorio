import { abafaTrilha } from '@/features/soundtrack/player'
import { criaLoja, useLoja } from '@/shared/state/store'
import { anunciar } from '@/shared/layers/layers'
import { intensidadeAgora } from '@/motion/level'
import { som, usaReceitasDoTema } from '@/motion/sounds'
import { ouve } from './bus'
import { corDoToken } from './colors'
import { mudaClima, rajada } from './engine'
import { cinemaLigado, forcaDoClarao, forcaDoTremor } from './prefs'
import { lojaManifesto, manifestoAgora, movimentoAgora } from './registry'
import { revelaTexto } from './text-reveal'
import type {
  Banner,
  Cinema,
  Clima,
  DadosEvento,
  EventoJogo,
  Intensidade,
  KitEfeitos,
  Origem,
  PontoDeSaida,
  ReacaoEvento,
  RevelaTexto,
  TokenCor,
} from './types'

/* ---------- FAIXAS E CENAS ---------- */

export type FaixaViva = Banner & { id: number; evento: EventoJogo; de?: PontoDeSaida }
export type CenaViva = { id: number; evento: EventoJogo; d: DadosEvento; reacao: ReacaoEvento; de?: PontoDeSaida }

const lojaPalco = criaLoja<{ faixas: FaixaViva[]; cena: CenaViva | null }>({ faixas: [], cena: null })

let seq = 0

export function usePalco<S>(sel: (e: { faixas: FaixaViva[]; cena: CenaViva | null }) => S): S {
  return useLoja(lojaPalco, sel)
}

export function tiraFaixa(id: number): void {
  lojaPalco.set((e) => ({ faixas: e.faixas.filter((f) => f.id !== id) }))
}

export function tiraCena(): void {
  lojaPalco.set({ cena: null })
}

function poeFaixa(b: Banner, evento: EventoJogo, de?: PontoDeSaida): void {
  const id = ++seq
  lojaPalco.set((e) => ({ faixas: [...e.faixas.slice(-2), { ...b, id, evento, de }] }))
  setTimeout(() => tiraFaixa(id), Math.max(900, b.ms ?? 2000))
}

/* ---------- CLARAO E TREMOR ---------- */

let ultimoClarao = 0

function clarao(cor: TokenCor, forca = 0.5): void {
  const k = forcaDoClarao() * forca
  const agora = performance.now()
  if (k <= 0 || agora - ultimoClarao < 450) return
  ultimoClarao = agora
  let el = document.getElementById('clarao')
  if (!el) {
    el = document.createElement('div')
    el.id = 'clarao'
    el.setAttribute('aria-hidden', 'true')
    document.body.appendChild(el)
  }
  el.style.setProperty('--clarao', corDoToken(cor))
  el.animate([{ opacity: Math.min(0.55, k) }, { opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' })
}

function tremor(px: number, ms = 420): void {
  const k = forcaDoTremor()
  const alvo = document.getElementById('fundo')
  if (!alvo || k <= 0 || px <= 0) return
  const a = px * k
  const quadros: Keyframe[] = []
  for (let i = 0; i <= 8; i++) {
    const f = 1 - i / 8
    quadros.push({
      transform:
        i === 8 ? 'none' : `translate(${(Math.random() - 0.5) * 2 * a * f}px, ${(Math.random() - 0.5) * 2 * a * f}px)`,
    })
  }
  alvo.animate(quadros, { duration: ms, easing: 'linear' })
}

/* ---------- CLIMA ---------- */

let voltaClima: ReturnType<typeof setTimeout> | null = null

function clima(c: Clima, ms = 0): void {
  if (voltaClima) clearTimeout(voltaClima)
  voltaClima = null
  mudaClima(c)
  if (ms > 0) voltaClima = setTimeout(() => mudaClima('normal'), ms)
}

/* ---------- KIT ---------- */

function kit(): KitEfeitos {
  return {
    intensidade: intensidadeAgora(),
    mov: movimentoAgora(),
    flash: clarao,
    tremor,
    rajada,
    banner: (b) => poeFaixa(b, 'mensagem'),
    som,
    abafaTrilha,
    revela: (el: HTMLElement, modo?: RevelaTexto) => revelaTexto(el, modo ?? manifestoAgora().revela),
    clima,
  }
}

/* ---------- REACAO ---------- */

const CLIMA_MS: Partial<Record<Clima, number>> = { descanso: 6000, luto: 7000 }

function textoDoAviso(e: EventoJogo, d: DadosEvento, b: Banner | null): string {
  if (b) return [b.titulo, b.sub].filter(Boolean).join(' · ')
  return d.texto ?? manifestoAgora().rotulos[e === 'mensagem' ? 'mensagem' : 'salvou']
}

function faixaBreve(e: EventoJogo, b: Banner | null): void {
  if (!b?.titulo) return
  const classe = b.classe ?? ''
  if (/capitulo|mensagem/.test(classe))
    poeFaixa({ ...b, ms: classe.includes('mensagem') ? b.ms : Math.min(b.ms ?? 1600, 1600) }, e)
  else poeFaixa({ ...b, ms: Math.min(b.ms ?? 1600, 1600), classe: classe + ' breve' }, e)
}

function saidaDoDado(d: DadosEvento): PontoDeSaida | undefined {
  return d.doDado && d.x !== undefined && d.y !== undefined ? { x: d.x, y: d.y } : undefined
}

function ondeDoEvento(r: ReacaoEvento, d: DadosEvento): Origem {
  if (d.x !== undefined && d.y !== undefined) return { x: d.x, y: d.y }
  return r.onde ?? 'centro'
}

function temCinema(e: EventoJogo, r: ReacaoEvento, i: Intensidade): boolean {
  return !!r.cinema && cinemaLigado() && (i === 'epico' || e !== 'sessao:inicio')
}

function efeitosDoEvento(e: EventoJogo, r: ReacaoEvento, d: DadosEvento, b: Banner | null, i: Intensidade): void {
  if (r.flash) clarao(r.flash.cor, r.flash.forca)
  const px = typeof r.tremor === 'function' ? r.tremor(d) : r.tremor
  if (px && d.minha !== false) tremor(px)
  if (r.rajada) rajada(r.rajada, ondeDoEvento(r, d))
  if (temCinema(e, r, i)) {
    lojaPalco.set({ cena: { id: ++seq, evento: e, d, reacao: r, de: saidaDoDado(d) } })
    return
  }
  if (b?.titulo) poeFaixa(b, e, saidaDoDado(d))
}

function reage(e: EventoJogo, d: DadosEvento): void {
  const r = manifestoAgora().eventos[e]
  if (!r) return
  const i = intensidadeAgora()
  if (r.som) som(r.som)
  if (r.abafa) abafaTrilha(r.abafa)
  if (r.clima) clima(r.clima, CLIMA_MS[r.clima] ?? 0)
  const b = r.banner?.(d) ?? null
  if (b?.titulo || e === 'mensagem') anunciar(textoDoAviso(e, d, b))
  if (i === 'desligado') return
  if (i === 'minimo') faixaBreve(e, b)
  else efeitosDoEvento(e, r, d, b, i)
}

export function rodaCena(palco: HTMLElement, c: CenaViva): Cinema | null {
  try {
    return c.reacao.cinema?.(palco, c.d, kit()) ?? null
  } catch {
    return null
  }
}

let ligado = false

export function iniciaReacoes(): void {
  if (ligado) return
  ligado = true
  ouve(reage)
  usaReceitasDoTema(lojaManifesto.get().m.sons)
  lojaManifesto.assina(() => usaReceitasDoTema(lojaManifesto.get().m.sons))
}
