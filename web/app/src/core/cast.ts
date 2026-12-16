import { lojaGuia, mudaGuia, type Guia, type ItemElenco } from './guide'
import { lojaApp, salvarMesa } from './state'

export type TipoElenco = 'personagens' | 'npcs' | 'locais' | 'pistas'

type Config = { ids?: 'npcIds' | 'localIds' | 'pistaIds'; lib?: 'npcs' | 'locais' | 'ev'; pre: string; voc: string; vocs: string }

export const EL: Record<TipoElenco, Config> = {
  personagens: { pre: 'p', voc: 'personagem', vocs: 'personagens' },
  npcs: { ids: 'npcIds', lib: 'npcs', pre: 'n', voc: 'npc', vocs: 'npcs' },
  locais: { ids: 'localIds', lib: 'locais', pre: 'l', voc: 'local', vocs: 'locais' },
  pistas: { ids: 'pistaIds', lib: 'ev', pre: 'k', voc: 'evidencia', vocs: 'evidencias' },
}

export const TIPOS_ELENCO: TipoElenco[] = ['personagens', 'npcs', 'locais', 'pistas']

export function ehTipoElenco(x: string): x is TipoElenco {
  return (TIPOS_ELENCO as string[]).includes(x)
}

export function elDe(g: Guia | null, tipo: TipoElenco, id: string): ItemElenco | null {
  return g?.elenco[tipo].find((x) => x.id === id) ?? null
}

/* ---------- LIBERAR PARA A MESA ---------- */

export type Retrato = { id?: string; nome: string; img?: string; desc?: string; texto?: string }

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

export function jaLib(tp: TipoElenco, x: ItemElenco | null, mesa?: Record<string, unknown> | null): boolean {
  return !!x && !!EL[tp].lib && achaLib(listaLib(tp, mesa === undefined ? lojaApp.get().mesaBruta : mesa), x) >= 0
}

export function alternaLib(tp: TipoElenco, x: ItemElenco): boolean {
  const k = EL[tp].lib
  if (!k) return false
  const lista = listaLib(tp)
  const i = achaLib(lista, x)
  salvarMesa({ [k]: i >= 0 ? lista.filter((_, j) => j !== i) : [...lista, retrato(tp, x)] })
  return i < 0
}

export function sincLib(tp: TipoElenco, x: ItemElenco): void {
  const k = EL[tp].lib
  if (!k) return
  const lista = listaLib(tp)
  const i = achaLib(lista, x)
  if (i >= 0) salvarMesa({ [k]: lista.map((y, j) => (j === i ? retrato(tp, x) : y)) })
}

export function tiraLib(tp: TipoElenco, x: ItemElenco): void {
  const k = EL[tp].lib
  if (!k) return
  const lista = listaLib(tp)
  const i = achaLib(lista, x)
  if (i >= 0) salvarMesa({ [k]: lista.filter((_, j) => j !== i) })
}

/* ---------- ELENCO ---------- */

export function novoElenco(tp: TipoElenco): Omit<ItemElenco, 'id'> {
  if (tp === 'personagens') return { nome: '', subtitulo: '', jogador: '', img: '', imgAlt: '', etiquetas: '', notas: '', ref: '', fichaId: '', fichas: [] }
  if (tp === 'npcs') return { nome: '', img: '', desc: '', segredo: '' }
  if (tp === 'locais') return { nome: '', img: '', desc: '' }
  return { nome: '', img: '', texto: '' }
}

export function removerElenco(tp: TipoElenco, x: ItemElenco): void {
  const ids = EL[tp].ids
  mudaGuia((g) => ({
    ...g,
    elenco: { ...g.elenco, [tp]: g.elenco[tp].filter((y) => y.id !== x.id) },
    sessoes: ids ? g.sessoes.map((s) => ({ ...s, [ids]: ((s[ids] as string[] | undefined) ?? []).filter((i) => i !== x.id) })) : g.sessoes,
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
}

export function guiaAgora(): Guia | null {
  return lojaGuia.get().guia
}
