import { abrirPessoa } from '@/features/sheets/sheet-window'
import type { ItemElenco } from '@/shared/state/guide'
import { ehPessoa } from './cast-people'
import type { TipoElenco } from './cast-state'
import { abrirItem, type OpcoesItem } from './viewer'

export function abreDoElenco(tp: TipoElenco, x: ItemElenco, o: OpcoesItem = {}): void {
  if (ehPessoa(tp)) abrirPessoa(tp, x, { origem: o.origem, tiraDaSessao: o.tiraDaSessao })
  else abrirItem(tp, x, o)
}
