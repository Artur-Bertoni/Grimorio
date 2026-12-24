import { useSyncExternalStore } from 'react'

export const CELULAR = '(max-width: 600px)'
export const ESTREITA = '(max-width: 900px)'
export const NOTEBOOK = '(max-width: 1280px)'

function consulta(q: string): MediaQueryList | null {
  return globalThis.matchMedia?.(q) ?? null
}

function casa(q: string): boolean {
  return consulta(q)?.matches ?? false
}

export function useMedia(q: string): boolean {
  return useSyncExternalStore(
    (ouvinte) => {
      const m = consulta(q)
      m?.addEventListener('change', ouvinte)
      return () => m?.removeEventListener('change', ouvinte)
    },
    () => casa(q),
  )
}
