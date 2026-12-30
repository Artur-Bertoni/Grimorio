import { useEffect } from 'react'
import { api } from '@/shared/lib/api'
import { useAoVivo } from '@/shared/state/live-status'
import { criaLoja, useLoja } from '@/shared/state/store'
import type { Pessoa } from '@/shared/ui/avatar'

/* ---------- AGENDA DA CAMPANHA ---------- */

export type Resposta = 'vou' | 'talvez' | 'nao' | ''

export type PessoaDoEncontro = Pessoa & { mestre: boolean; resposta: Resposta }

export type Encontro = {
  id: number
  campanhaId: number
  titulo: string
  quando: string
  minutos: number
  nota: string
  sessaoId: string
  passou: boolean
  minha: Resposta
  pessoas: PessoaDoEncontro[]
}

type Estado = { cid: number | null; lista: Encontro[]; carregado: boolean }

export const lojaMinhaAgenda = criaLoja<{ por: Record<number, string> }>({ por: {} })

const VAZIA: Encontro[] = []

const loja = criaLoja<Estado>({ cid: null, lista: VAZIA, carregado: false })

let vez = 0

export async function carregaAgenda(cid: number): Promise<void> {
  if (loja.get().cid !== cid) loja.set({ cid, lista: VAZIA, carregado: false })
  vez += 1
  const esta = vez
  const l = await api<Encontro[]>('/api/c/' + cid + '/agenda')
  if (esta === vez && loja.get().cid === cid) loja.set({ lista: Array.isArray(l) ? l : VAZIA, carregado: true })
}

export function useAgenda(cid: number): { lista: Encontro[]; carregado: boolean } {
  const mudou = useAoVivo((e) => e.agenda)
  const lista = useLoja(loja, (e) => (e.cid === cid ? e.lista : VAZIA))
  const carregado = useLoja(loja, (e) => e.cid === cid && e.carregado)
  useEffect(() => {
    carregaAgenda(cid).catch(() => undefined)
  }, [cid, mudou])
  return { lista, carregado }
}

export const proximosEncontros = (lista: readonly Encontro[]): Encontro[] => lista.filter((e) => !e.passou)

export async function respondeEncontro(e: Encontro, eu: number, resposta: Resposta): Promise<void> {
  const nova = e.minha === resposta ? '' : resposta
  loja.set((s) => ({
    lista: s.lista.map((x) =>
      x.id === e.id
        ? { ...x, minha: nova, pessoas: x.pessoas.map((p) => (p.id === eu ? { ...p, resposta: nova } : p)) }
        : x,
    ),
  }))
  try {
    await api('/api/c/' + e.campanhaId + '/agenda/' + e.id + '/presenca', { method: 'PUT', body: { resposta: nova } })
  } finally {
    await carregaAgenda(e.campanhaId)
  }
}
