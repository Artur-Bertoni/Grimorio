import { criaLoja, gravarLocal, lerLocal, useLoja } from '../core/store'

export type Nivel = 'completo' | 'suave' | 'desligado'

const CHAVE = 'grim_fx'
const PEDE_MENOS = '(prefers-reduced-motion: reduce)'

function sistemaPedeMenos(): boolean {
  return globalThis.matchMedia?.(PEDE_MENOS).matches ?? false
}

export function nivelEscolhido(): Nivel | null {
  const v = lerLocal(CHAVE)
  if (v === '0') return 'desligado'
  if (v === 'suave') return 'suave'
  if (v === '1') return 'completo'
  return null
}

function resolve(): Nivel {
  return nivelEscolhido() ?? (sistemaPedeMenos() ? 'suave' : 'completo')
}

const VALOR_DO_HTML: Record<Nivel, string> = { completo: 'on', suave: 'suave', desligado: 'off' }

export const lojaNivel = criaLoja({ nivel: resolve() })

function aplica(nivel: Nivel): void {
  document.documentElement.dataset.fx = VALOR_DO_HTML[nivel]
}

export function escolherNivel(nivel: Nivel | null): void {
  gravarLocal(CHAVE, nivel === null ? '' : { completo: '1', suave: 'suave', desligado: '0' }[nivel])
  const n = resolve()
  aplica(n)
  lojaNivel.set({ nivel: n })
}

export function iniciaNivel(): void {
  aplica(lojaNivel.get().nivel)
  globalThis.matchMedia?.(PEDE_MENOS).addEventListener('change', () => {
    const n = resolve()
    aplica(n)
    lojaNivel.set({ nivel: n })
  })
}

export function nivelAgora(): Nivel {
  return lojaNivel.get().nivel
}

export function useNivel(): Nivel {
  return useLoja(lojaNivel, (e) => e.nivel)
}
