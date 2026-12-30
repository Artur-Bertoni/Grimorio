import { useEffect } from 'react'
import { api } from '@/shared/lib/api'
import { criaLoja, useLoja } from './store'

/* ---------- CANAL DO DISCORD DA CAMPANHA ---------- */

export type AvisoDoCanal = 'agenda' | 'lembrete' | 'resumo'

export type CanalDoDiscord = { ligado: boolean; avisos: AvisoDoCanal[]; falha: string }

const loja = criaLoja<{ cid: number | null; canal: CanalDoDiscord | null }>({ cid: null, canal: null })

export function guardaCanal(cid: number, canal: CanalDoDiscord): void {
  loja.set({ cid, canal })
}

export function useCanalDoDiscord(cid: number, pede = true): CanalDoDiscord | null {
  const canal = useLoja(loja, (e) => (e.cid === cid ? e.canal : null))
  useEffect(() => {
    if (!pede) return
    api<CanalDoDiscord>('/api/c/' + cid + '/discord')
      .then((c) => guardaCanal(cid, c))
      .catch(() => undefined)
  }, [cid, pede])
  return canal
}
