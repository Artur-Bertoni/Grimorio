import { api } from '@/shared/lib/api'
import { criaLoja, useLoja } from '@/shared/state/store'
import type { InsigniaDoPerfil } from '@/shared/ui/badges'
import type { Selo } from '@/shared/ui/seals'

export type Conquista = { id: string; valor: number; nivel: number; limiares: number[] }

export type MinhasConquistas = {
  conquistas: Conquista[]
  selos?: { id: Selo; tem: boolean }[]
  mostraApoio?: boolean
  insignias: string[]
  esconde: boolean
  maximo: number
  novas: { id: string; nivel: number }[]
}

export type EscolhaDeConquistas = { insignias?: string[]; esconde?: boolean; mostraApoio?: boolean }

const loja = criaLoja<{ r: MinhasConquistas | null }>({ r: null })

export function useConquistas(): MinhasConquistas | null {
  return useLoja(loja, (e) => e.r)
}

export async function carregaConquistas(): Promise<MinhasConquistas> {
  const r = await api<MinhasConquistas>('/api/eu/conquistas')
  loja.set({ r })
  return r
}

export async function gravaConquistas(corpo: EscolhaDeConquistas): Promise<void> {
  const antes = loja.get().r
  if (antes) loja.set({ r: { ...antes, ...corpo } })
  try {
    loja.set({ r: await api<MinhasConquistas>('/api/eu/conquistas', { method: 'PUT', body: corpo }) })
  } catch (e) {
    loja.set({ r: antes })
    throw e
  }
}

export function insigniasEscolhidas(r: MinhasConquistas | null): InsigniaDoPerfil[] {
  if (!r || r.esconde) return []
  const nivel = new Map(r.conquistas.map((c) => [c.id, c.nivel]))
  return r.insignias.map((id) => ({ id, nivel: nivel.get(id) ?? 0 })).filter((i) => i.nivel > 0)
}
