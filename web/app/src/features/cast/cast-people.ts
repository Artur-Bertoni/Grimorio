import type { FichaResumo } from '@/features/sheets/sheets'
import { norm } from '@/shared/lib/text'
import type { Guia, ItemElenco } from '@/shared/state/guide'

export type TipoPessoa = 'personagens' | 'npcs'

export type Pessoa = {
  chave: string
  tp: TipoPessoa
  nome: string
  item: ItemElenco | null
  ficha: FichaResumo | null
}

type Elenco = Pick<Guia['elenco'], TipoPessoa>

export function ehPessoa(tp: string): tp is TipoPessoa {
  return tp === 'personagens' || tp === 'npcs'
}

export function fichaDoItem(x: ItemElenco | null | undefined): number {
  return Number(x?.fichaId) || 0
}

function texto(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

/* ---------- PESSOA: HISTORIA E FICHA NUM ITEM SO ---------- */

export function achaPessoa(elenco: Elenco | undefined, o: { id?: string; fichaId?: number }): Pessoa | null {
  if (!elenco) return null
  for (const tp of ['personagens', 'npcs'] as const) {
    const item = elenco[tp].find((x) => (o.id ? x.id === o.id : !!o.fichaId && fichaDoItem(x) === o.fichaId))
    if (item) return { chave: item.id, tp, nome: item.nome, item, ficha: null }
  }
  return null
}

export function pessoasDoElenco(elenco: Elenco, fichas: readonly FichaResumo[]): Record<TipoPessoa, Pessoa[]> {
  const porId = new Map(fichas.map((f) => [f.id, f]))
  const ligadas = new Set<number>()
  const doTipo = (tp: TipoPessoa): Pessoa[] =>
    elenco[tp].map((item) => {
      const ficha = porId.get(fichaDoItem(item)) ?? null
      if (ficha) ligadas.add(ficha.id)
      return { chave: item.id, tp, nome: item.nome, item, ficha }
    })
  const r = { personagens: doTipo('personagens'), npcs: doTipo('npcs') }
  for (const f of fichas) {
    if (ligadas.has(f.id)) continue
    const tp = f.jogador ? 'personagens' : 'npcs'
    r[tp].push({ chave: 'f' + f.id, tp, nome: f.nome, item: null, ficha: f })
  }
  return r
}

export function filtraPessoas(lista: readonly Pessoa[], busca: string): Pessoa[] {
  const q = norm(busca.trim())
  if (!q) return [...lista]
  return lista.filter((p) =>
    norm(
      [p.nome, p.item?.subtitulo, p.item?.etiquetas, p.ficha?.nome, p.ficha?.jogador ? p.ficha.dono : '']
        .map(texto)
        .join(' '),
    ).includes(q),
  )
}

/* ---------- FICHAS QUE PODEM SER LIGADAS ---------- */

export function fichasLivres(elenco: Elenco, fichas: readonly FichaResumo[], tp: TipoPessoa, atual = 0): FichaResumo[] {
  const usadas = new Set([...elenco.personagens, ...elenco.npcs].map(fichaDoItem))
  return fichas.filter((f) => f.id === atual || (!usadas.has(f.id) && !!f.jogador === (tp === 'personagens')))
}

/* ---------- TROCAR DE GRUPO ---------- */

function junta(...partes: unknown[]): string {
  return partes.map(texto).filter(Boolean).join('\n\n')
}

export function itemNoOutroGrupo(x: ItemElenco, para: TipoPessoa): ItemElenco {
  if (para === 'personagens') return { ...x, notas: texto(x.notas) || junta(x.desc, x.segredo) }
  return { ...x, desc: texto(x.desc) || texto(x.subtitulo), segredo: texto(x.segredo) || texto(x.notas) }
}
