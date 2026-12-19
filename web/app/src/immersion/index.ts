import type { Direcao } from '../app/routes'
import { intensidadeAgora } from '../motion/level'
import { iniciaMotor } from './engine'
import { iniciaPrefs } from './prefs'
import { iniciaReacoes } from './reactions'
import { iniciaRegistro, manifestoAgora, movimentoAgora } from './registry'
import type { ContextoJanela, ContextoTransicao } from './types'

export { emite, ouve, imersao } from './bus'
export { ativaTema, manifestoAgora, movimentoAgora, useManifesto, preCarrega } from './registry'

export function iniciaImersao(): void {
  iniciaPrefs()
  iniciaRegistro()
  iniciaReacoes()
}

export function ligaAmbiente(): void {
  iniciaMotor()
}

/* ---------- TRANSICOES DO TEMA ---------- */

const PARADO: Direcao = { tipo: 'nenhuma' }

function rico(): boolean {
  const i = intensidadeAgora()
  return i === 'epico' || i === 'equilibrado'
}

export function contextoTransicao(dir: Direcao = PARADO, atraso = 0): ContextoTransicao {
  return { intensidade: intensidadeAgora(), dir, mov: movimentoAgora(), ms: (s: number) => Math.round(s * 1000), atraso }
}

function seguro<T>(fn: () => T): T | null {
  try {
    return fn()
  } catch {
    return null
  }
}

export function entraTela(el: HTMLElement, dir: Direcao, atraso = 0): boolean {
  const t = manifestoAgora().transicoes.tela
  if (!rico() || !t) return false
  const c = contextoTransicao(dir, atraso)
  if (t.cortina) {
    const veu = cortinaDaTela()
    seguro(() => t.cortina?.(veu, c))
  }
  return t.entra ? !!seguro(() => t.entra?.(el, c) ?? null) : false
}

export function saiTela(el: HTMLElement, dir: Direcao): Promise<unknown> | null {
  const t = manifestoAgora().transicoes.tela
  if (!rico() || !t?.sai) return null
  const a = seguro(() => t.sai?.(el, contextoTransicao(dir)) ?? null)
  return a ? a.finished : null
}

function cortinaDaTela(): HTMLElement {
  let v = document.getElementById('veuTela')
  if (!v) {
    v = document.createElement('div')
    v.id = 'veuTela'
    v.setAttribute('aria-hidden', 'true')
    document.body.appendChild(v)
  }
  v.getAnimations().forEach((a) => a.cancel())
  for (const k of Object.keys(v.dataset)) delete v.dataset[k]
  return v
}

function contextoJanela(origem: DOMRect | null, documento: boolean): ContextoJanela {
  return { ...contextoTransicao(), origem, documento }
}

export function entraJanela(caixa: HTMLElement, origem: DOMRect | null, documento: boolean): boolean {
  const t = manifestoAgora().transicoes.janela
  if (!rico() || !t?.entra) return false
  return !!seguro(() => t.entra?.(caixa, contextoJanela(origem, documento)) ?? null)
}

export function saiJanela(caixa: HTMLElement, origem: DOMRect | null, documento: boolean): Promise<unknown> | null {
  const t = manifestoAgora().transicoes.janela
  if (!rico() || !t?.sai) return null
  const a = seguro(() => t.sai?.(caixa, contextoJanela(origem, documento)) ?? null)
  return a ? a.finished : null
}

export function entraAviso(el: HTMLElement): boolean {
  const t = manifestoAgora().transicoes.aviso
  if (!rico() || !t?.entra) return false
  return !!seguro(() => t.entra?.(el, contextoTransicao()) ?? null)
}

export function saiAviso(el: HTMLElement): Promise<unknown> | null {
  const t = manifestoAgora().transicoes.aviso
  if (!rico() || !t?.entra) return null
  const a = seguro(() => t.entra?.(el, contextoTransicao()) ?? null)
  if (!a) return null
  a.effect?.updateTiming({ fill: 'both' })
  a.reverse()
  return a.finished
}

/* ---------- PALAVRAS DO TEMA ---------- */

export function dicaDoTema(semente = Math.random()): string {
  const d = manifestoAgora().dicas
  return d[Math.floor(semente * d.length) % d.length] ?? ''
}

export function frasesDoVazio(chave: string): string {
  const v = manifestoAgora().vazio
  let h = 0
  for (const ch of chave) h = (h * 31 + (ch.codePointAt(0) ?? 0)) % 9973
  return v[h % v.length] ?? ''
}

export function temAvisoDoTema(): boolean {
  return rico() && !!manifestoAgora().transicoes.aviso?.entra
}
