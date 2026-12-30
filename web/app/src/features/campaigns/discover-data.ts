import { t } from '@/shared/i18n/i18n'
import { lojaApp } from '@/shared/state/state'
import type { Pessoa } from '@/shared/ui/avatar'

/* ---------- CAMPANHA PÚBLICA ---------- */

export type CampanhaPublica = {
  id: number
  nome: string
  sistema: string
  resumo: string
  frequencia: string
  capa: boolean
  tema: string
  vagas: number
  jogadores: number
  lotada: boolean
  mestre: Pessoa | null
  situacao: '' | 'membro' | 'pedido'
  convidado?: boolean
  aberta?: boolean
  k?: string
}

export function rotaDoDescobrir(): string {
  return lojaApp.get().visitante ? '/api/publico/descobrir' : '/api/descobrir'
}

export function capaPublica(c: Pick<CampanhaPublica, 'id' | 'capa' | 'k'>, mini = true): string {
  if (!c.capa) return ''
  const q = new URLSearchParams()
  if (mini) q.set('mini', '1')
  if (c.k) q.set('k', c.k)
  const s = q.toString()
  return rotaDoDescobrir() + '/' + c.id + '/capa' + (s ? '?' + s : '')
}

export function textoDasVagas(c: Pick<CampanhaPublica, 'vagas' | 'jogadores' | 'lotada'>): string {
  if (c.lotada) return t('Sem vagas')
  if (c.vagas < 1) return t('Vagas abertas')
  const livres = Math.max(0, c.vagas - c.jogadores)
  return livres === 1 ? t('1 vaga') : t('{{n}} vagas', { n: livres })
}
