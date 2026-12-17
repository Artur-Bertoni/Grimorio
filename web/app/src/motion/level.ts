import { criaLoja, gravarLocal, lerLocal, useLoja } from '../core/store'
import type { Intensidade } from '../immersion/types'

export type Nivel = 'completo' | 'suave' | 'desligado'

const CHAVE = 'grim_fx'
const PEDE_MENOS = '(prefers-reduced-motion: reduce)'

function sistemaPedeMenos(): boolean {
  return globalThis.matchMedia?.(PEDE_MENOS).matches ?? false
}

const GUARDADO: Record<string, Intensidade> = { 'epico': 'epico', '1': 'equilibrado', 'suave': 'minimo', '0': 'desligado' }
const GRAVA: Record<Intensidade, string> = { epico: 'epico', equilibrado: '1', minimo: 'suave', desligado: '0' }

export function intensidadeEscolhida(): Intensidade | null {
  return GUARDADO[lerLocal(CHAVE)] ?? null
}

let sugerida: Intensidade | null = null
const ORDEM: Intensidade[] = ['desligado', 'minimo', 'equilibrado', 'epico']
let teto: Intensidade | null = null

function resolve(): Intensidade {
  const i = intensidadeEscolhida() ?? (sistemaPedeMenos() ? 'minimo' : sugerida ?? 'equilibrado')
  return teto && ORDEM.indexOf(teto) < ORDEM.indexOf(i) ? teto : i
}

export function nivelDa(i: Intensidade): Nivel {
  if (i === 'desligado') return 'desligado'
  return i === 'minimo' ? 'suave' : 'completo'
}

const VALOR_DO_HTML: Record<Nivel, string> = { completo: 'on', suave: 'suave', desligado: 'off' }

const inicial = resolve()

export const lojaNivel = criaLoja({ nivel: nivelDa(inicial), intensidade: inicial })

function aplica(i: Intensidade): void {
  const r = document.documentElement
  r.dataset.fx = VALOR_DO_HTML[nivelDa(i)]
  r.dataset.int = i
  lojaNivel.set({ nivel: nivelDa(i), intensidade: i })
}

export function escolherIntensidade(i: Intensidade | null): void {
  gravarLocal(CHAVE, i === null ? '' : GRAVA[i])
  aplica(resolve())
}

export function escolherNivel(nivel: Nivel | null): void {
  escolherIntensidade(nivel === null ? null : ({ completo: 'equilibrado', suave: 'minimo', desligado: 'desligado' } as const)[nivel])
}

export function nivelEscolhido(): Nivel | null {
  const i = intensidadeEscolhida()
  return i === null ? null : nivelDa(i)
}

export function sugereIntensidade(i: Intensidade | null): void {
  sugerida = i
  aplica(resolve())
}

export function iniciaNivel(): void {
  aplica(resolve())
  globalThis.matchMedia?.(PEDE_MENOS).addEventListener('change', () => aplica(resolve()))
}

export function nivelAgora(): Nivel {
  return lojaNivel.get().nivel
}

export function intensidadeAgora(): Intensidade {
  return lojaNivel.get().intensidade
}

export function useNivel(): Nivel {
  return useLoja(lojaNivel, (e) => e.nivel)
}

export function useIntensidade(): Intensidade {
  return useLoja(lojaNivel, (e) => e.intensidade)
}


export function limitaIntensidade(i: Intensidade | null): void {
  teto = i
  aplica(resolve())
}

export function tetoDaSessao(): Intensidade | null {
  return teto
}

export function abaixo(i: Intensidade): Intensidade {
  return ORDEM[Math.max(0, ORDEM.indexOf(i) - 1)] ?? 'desligado'
}
