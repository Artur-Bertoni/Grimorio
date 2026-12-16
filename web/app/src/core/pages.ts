import { criaLoja, useLoja } from './store'

export const lojaPaginas = criaLoja<{ p: Record<string, number> }>({ p: {} })

export function paginaDe(nome: string): number {
  return lojaPaginas.get().p[nome] ?? 0
}

export function vaiParaPagina(nome: string, p: number): void {
  lojaPaginas.set((e) => ({ p: { ...e.p, [nome]: p } }))
}

export function paginaInicial(nome: string): void {
  vaiParaPagina(nome, 0)
}

export function paginaFinal(nome: string): void {
  vaiParaPagina(nome, Infinity)
}

export function zeraPaginas(): void {
  lojaPaginas.set({ p: {} })
}

export function usePagina(nome: string): number | undefined {
  return useLoja(lojaPaginas, (e) => e.p[nome])
}
