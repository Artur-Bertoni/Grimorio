import { criaLoja } from './store'

type EstadoSalvo = 'vazio' | 'salvando' | 'salvo' | 'erro'

export const lojaSalvo = criaLoja({ estado: 'vazio' as EstadoSalvo, n: 0 })

export function marcaSalvando(): void {
  lojaSalvo.set((e) => ({ estado: 'salvando', n: e.n + 1 }))
}
export function marcaSalvo(): void {
  lojaSalvo.set((e) => ({ estado: 'salvo', n: e.n + 1 }))
}
export function marcaErro(): void {
  lojaSalvo.set((e) => ({ estado: 'erro', n: e.n + 1 }))
}
export function limpaSalvo(): void {
  lojaSalvo.set((e) => ({ estado: 'vazio', n: e.n + 1 }))
}
