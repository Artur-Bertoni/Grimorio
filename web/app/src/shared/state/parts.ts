import { useMemo } from 'react'
import { t } from '@/shared/i18n/i18n'
import type { Vocab } from '@/shared/lib/vocab'
import type { View } from '@/shared/navigation/routes'
import { lojaApp } from './app-store'
import { gravarLocal, lerLocal } from './store'
import { salvarMesa, useApp } from './state'

/* ---------- PARTES DA CAMPANHA ---------- */

export type Parte = 'biblioteca' | 'visao' | 'trilha' | 'iniciativa' | 'momentos'

export const PARTES: readonly Parte[] = ['biblioteca', 'visao', 'trilha', 'iniciativa', 'momentos']

const DA_TELA: Partial<Record<View, Parte>> = { biblioteca: 'biblioteca', mesa: 'visao' }

export const parteDaTela = (v: View): Parte | undefined => DA_TELA[v]

export function nomeDaParte(p: Parte, vmin: Vocab): string {
  const R: Record<Parte, string> = {
    biblioteca: t('Biblioteca'),
    visao: t('Visão dos {{jogadores}}', { jogadores: vmin('jogadores') }),
    trilha: t('Trilha sonora'),
    iniciativa: t('Iniciativa'),
    momentos: t('Momentos da {{mesa}}', { mesa: vmin('mesa') }),
  }
  return R[p]
}

export function fraseDaParte(p: Parte, vmin: Vocab): string {
  const R: Record<Parte, string> = {
    biblioteca: t('Livros em PDF com busca, imagens e músicas.'),
    visao: t('Tudo o que os {{jogadores}} veem: resumos, evidências, mural e regras.', {
      jogadores: vmin('jogadores'),
    }),
    trilha: t('Música de fundo, só para você ou para a {{mesa}} toda.', { mesa: vmin('mesa') }),
    iniciativa: t('A ordem de quem age no combate, na {{sessao}} e no {{mapa}}.', {
      sessao: vmin('sessao'),
      mapa: vmin('mapa'),
    }),
    momentos: t('Efeitos na tela de todos: começo de combate, descanso, uma mensagem sua.'),
  }
  return R[p]
}

/* ---------- LER E GRAVAR ---------- */

const ehParte = (x: unknown): x is Parte => PARTES.includes(x as Parte)

export function lePartes(v: unknown): Parte[] {
  return Array.isArray(v) ? v.filter(ehParte) : []
}

const chave = (cid: number): string => 'grim_partes_' + cid
const chaveNova = (cid: number): string => 'grim_partes_nova_' + cid

function guardadas(k: string): Parte[] {
  try {
    return lePartes(JSON.parse(lerLocal(k) || '[]'))
  } catch {
    return []
  }
}

export function comecaEssencial(cid: number): void {
  gravarLocal(chave(cid), JSON.stringify(PARTES))
  gravarLocal(chaveNova(cid), JSON.stringify(PARTES))
}

export function aplicaPartesNovas(cid: number): void {
  if (!lerLocal(chaveNova(cid)) || !lojaApp.get().mesaBruta || lojaApp.get().papel !== 'MESTRE') return
  const l = guardadas(chaveNova(cid))
  gravarLocal(chaveNova(cid), '')
  salvarMesa({ partesDesligadas: l })
}

export function partesDesligadas(): Parte[] {
  const { cid, papel, mesaBruta } = lojaApp.get()
  if (cid === null || papel !== 'MESTRE') return []
  return mesaBruta ? lePartes(mesaBruta.partesDesligadas) : guardadas(chave(cid))
}

export function mudaPartes(l: readonly Parte[]): void {
  const { cid } = lojaApp.get()
  if (cid === null) return
  const nova = PARTES.filter((p) => l.includes(p))
  gravarLocal(chave(cid), JSON.stringify(nova))
  salvarMesa({ partesDesligadas: nova })
}

export function ligaParte(p: Parte): boolean {
  const l = partesDesligadas()
  if (!l.includes(p)) return false
  mudaPartes(l.filter((x) => x !== p))
  return true
}

export function usePartesDesligadas(): readonly Parte[] {
  const cid = useApp((e) => e.cid)
  const mestre = useApp((e) => e.papel === 'MESTRE')
  const carregou = useApp((e) => !!e.mesaBruta)
  const bruta = useApp((e) => e.mesaBruta?.partesDesligadas)
  return useMemo(() => {
    if (!mestre || cid === null) return []
    return carregou ? lePartes(bruta) : guardadas(chave(cid))
  }, [cid, mestre, carregou, bruta])
}

export function useParte(p: Parte): boolean {
  return !usePartesDesligadas().includes(p)
}
