import { fichaDaLista, mudaFicha } from '@/features/sheets/sheets'
import { uid } from '@/shared/lib/paths'
import { lojaGuia, mudaGuia, type ItemElenco } from '@/shared/state/guide'
import { lojaApp, salvarMesa } from '@/shared/state/state'
import { lojaNav } from '@/shared/navigation/navigation'
import { sessaoVigente, type SessaoDaEvidencia } from '@/shared/lib/evidence-sessions'
import { achaPessoa, ehPessoa, fichaDoItem, itemNoOutroGrupo, type TipoPessoa } from './cast-people'

export type TipoElenco = 'personagens' | 'npcs' | 'locais' | 'pistas'

type Config = {
  ids?: 'npcIds' | 'localIds' | 'pistaIds'
  lib?: 'npcs' | 'locais' | 'ev'
  pre: string
  voc: string
  vocs: string
}

export const EL: Record<TipoElenco, Config> = {
  personagens: { pre: 'p', voc: 'personagem', vocs: 'personagens' },
  npcs: { ids: 'npcIds', lib: 'npcs', pre: 'n', voc: 'npc', vocs: 'npcs' },
  locais: { ids: 'localIds', lib: 'locais', pre: 'l', voc: 'local', vocs: 'locais' },
  pistas: { ids: 'pistaIds', lib: 'ev', pre: 'k', voc: 'evidencia', vocs: 'evidencias' },
}

const TIPOS_ELENCO: TipoElenco[] = ['personagens', 'npcs', 'locais', 'pistas']

export function ehTipoElenco(x: string): x is TipoElenco {
  return (TIPOS_ELENCO as string[]).includes(x)
}

/* ---------- LIBERAR PARA A MESA ---------- */

type Retrato = {
  id?: string
  nome: string
  img?: string
  desc?: string
  texto?: string
  ses?: SessaoDaEvidencia
}

function listaLib(tp: TipoElenco, mesa: Record<string, unknown> | null = lojaApp.get().mesaBruta): Retrato[] {
  const k = EL[tp].lib
  const v = k && mesa ? mesa[k] : null
  return Array.isArray(v) ? (v as Retrato[]) : []
}

function achaLib(lista: Retrato[], x: ItemElenco): number {
  return lista.findIndex((y) => (y.id ? y.id === x.id : y.nome === x.nome))
}

function retrato(tp: TipoElenco, x: ItemElenco): Retrato {
  const img = typeof x.img === 'string' ? x.img : ''
  if (tp === 'pistas') return { id: x.id, nome: x.nome, img, texto: typeof x.texto === 'string' ? x.texto : '' }
  return { id: x.id, nome: x.nome, img, desc: typeof x.desc === 'string' ? x.desc : '' }
}

function comSessao(r: Retrato, ses: SessaoDaEvidencia | null | undefined): Retrato {
  return ses ? { ...r, ses } : r
}

function vigente(): SessaoDaEvidencia | null {
  const r = lojaNav.get().rota
  const aberta = r.tela === 'campanha' && r.view === 'sessao' ? r.sub : ''
  return sessaoVigente(lojaGuia.get().guia?.sessoes ?? [], aberta)
}

export function jaLib(tp: TipoElenco, x: ItemElenco | null, mesa?: Record<string, unknown> | null): boolean {
  return !!x && !!EL[tp].lib && achaLib(listaLib(tp, mesa === undefined ? lojaApp.get().mesaBruta : mesa), x) >= 0
}

export function alternaLib(tp: TipoElenco, x: ItemElenco): boolean {
  const k = EL[tp].lib
  if (!k) return false
  const lista = listaLib(tp)
  const i = achaLib(lista, x)
  const novo = () => comSessao(retrato(tp, x), tp === 'pistas' ? vigente() : null)
  salvarMesa({ [k]: i >= 0 ? lista.filter((_, j) => j !== i) : [...lista, novo()] })
  return i < 0
}

function sincLib(tp: TipoElenco, x: ItemElenco): void {
  const k = EL[tp].lib
  if (!k) return
  const lista = listaLib(tp)
  const i = achaLib(lista, x)
  if (i >= 0) salvarMesa({ [k]: lista.map((y, j) => (j === i ? comSessao(retrato(tp, x), y.ses) : y)) })
}

function tiraLib(tp: TipoElenco, x: ItemElenco): void {
  const k = EL[tp].lib
  if (!k) return
  const lista = listaLib(tp)
  const i = achaLib(lista, x)
  if (i >= 0) salvarMesa({ [k]: lista.filter((_, j) => j !== i) })
}

/* ---------- ELENCO ---------- */

export function novoElenco(tp: TipoElenco): Omit<ItemElenco, 'id'> {
  if (tp === 'personagens')
    return {
      nome: '',
      subtitulo: '',
      img: '',
      imgAlt: '',
      etiquetas: '',
      notas: '',
      ref: '',
      fichaId: '',
      fichas: [],
    }
  if (tp === 'npcs') return { nome: '', img: '', desc: '', segredo: '', fichaId: '' }
  if (tp === 'locais') return { nome: '', img: '', desc: '', mapaId: '' }
  return { nome: '', img: '', texto: '' }
}

export function removerElenco(tp: TipoElenco, x: ItemElenco): void {
  const ids = EL[tp].ids
  mudaGuia((g) => ({
    ...g,
    elenco: { ...g.elenco, [tp]: g.elenco[tp].filter((y) => y.id !== x.id) },
    sessoes: ids
      ? g.sessoes.map((s) => ({ ...s, [ids]: ((s[ids] as string[] | undefined) ?? []).filter((i) => i !== x.id) }))
      : g.sessoes,
  }))
  tiraLib(tp, x)
}

export function gravaElenco(tp: TipoElenco, x: ItemElenco): void {
  mudaGuia((g) => {
    const lista = g.elenco[tp]
    const existe = lista.some((y) => y.id === x.id)
    return { ...g, elenco: { ...g.elenco, [tp]: existe ? lista.map((y) => (y.id === x.id ? x : y)) : [...lista, x] } }
  })
  sincLib(tp, x)
  if (ehPessoa(tp)) poeNomeNaFicha(x)
}

/* ---------- PERSONAGENS E NPCS ---------- */

function poeNomeNaFicha(x: ItemElenco): void {
  const f = fichaDaLista(fichaDoItem(x))
  if (f && x.nome && f.nome !== x.nome) mudaFicha(f.id, { nome: x.nome })
}

export function pessoaDaFicha(fichaId: number) {
  return achaPessoa(lojaGuia.get().guia?.elenco, { fichaId })
}

export function renomeiaPessoa(fichaId: number, nome: string): void {
  const p = pessoaDaFicha(fichaId)
  if (p?.item && nome.trim() && p.item.nome !== nome) gravaElenco(p.tp, { ...p.item, nome })
}

export function novaPessoa(tp: TipoPessoa, nome: string, fichaId = 0, img = ''): ItemElenco {
  const item = { ...novoElenco(tp), id: uid(EL[tp].pre), nome, img, fichaId: fichaId ? String(fichaId) : '' }
  gravaElenco(tp, item)
  return item
}

export function passaPara(x: ItemElenco, para: TipoPessoa): ItemElenco {
  const de: TipoPessoa = para === 'npcs' ? 'personagens' : 'npcs'
  const item = itemNoOutroGrupo(x, para)
  removerElenco(de, x)
  gravaElenco(para, item)
  return item
}
