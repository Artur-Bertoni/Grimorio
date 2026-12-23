import { criaLoja, gravarLocal, useLoja } from '@/shared/state/store'
import { ouveOSistema } from './scheme'

const lojaTema = criaLoja({ previa: null as string | null, n: 0 })

export function useTema(): { previa: string | null; n: number } {
  return useLoja(lojaTema, (e) => e)
}

export function mostraPrevia(id: string | null): void {
  lojaTema.set({ previa: id })
}

ouveOSistema(() => lojaTema.set((e) => ({ n: e.n + 1 })))

export function gravaPreferencia(chave: string, valor: string): void {
  gravarLocal(chave, valor)
  lojaTema.set((e) => ({ n: e.n + 1 }))
}
