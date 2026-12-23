import { useSyncExternalStore } from 'react'

export type Loja<T> = {
  get: () => T
  set: (parte: Partial<T> | ((atual: T) => Partial<T>)) => void
  assina: (ouvinte: () => void) => () => void
}

export function criaLoja<T extends object>(inicial: T): Loja<T> {
  let estado = inicial
  const ouvintes = new Set<() => void>()
  return {
    get: () => estado,
    set(parte) {
      const p = typeof parte === 'function' ? parte(estado) : parte
      estado = { ...estado, ...p }
      ouvintes.forEach((o) => o())
    },
    assina(ouvinte) {
      ouvintes.add(ouvinte)
      return () => ouvintes.delete(ouvinte)
    },
  }
}

export function useLoja<T extends object, S>(loja: Loja<T>, seletor: (estado: T) => S): S {
  return useSyncExternalStore(loja.assina, () => seletor(loja.get()))
}

export function lerLocal(chave: string): string {
  try {
    return localStorage.getItem(chave) ?? ''
  } catch {
    return ''
  }
}

export function gravarLocal(chave: string, valor: string): void {
  try {
    if (valor) localStorage.setItem(chave, valor)
    else localStorage.removeItem(chave)
  } catch {
    return
  }
}
