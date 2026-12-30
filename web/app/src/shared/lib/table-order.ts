import { porIdioma } from '@/shared/i18n/i18n'
export type Direcao = 'asc' | 'desc'

export type Ordem = { col: string; dir: Direcao } | null

export type ValorDeColuna = string | number | boolean | null | undefined

export type ColunaOrdenavel<T> = { id: string; rotulo: string; valor: (item: T) => ValorDeColuna }

const TEXTO = porIdioma((l) => new Intl.Collator(l, { sensitivity: 'base', numeric: true }))

function vazio(v: ValorDeColuna): boolean {
  return v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))
}

export function comparaValores(a: ValorDeColuna, b: ValorDeColuna): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)
  return TEXTO().compare(String(a), String(b))
}

export function ordena<T>(lista: readonly T[], colunas: readonly ColunaOrdenavel<T>[], ordem: Ordem): T[] {
  const col = ordem && colunas.find((c) => c.id === ordem.col)
  if (!ordem || !col) return [...lista]
  const sinal = ordem.dir === 'asc' ? 1 : -1
  return lista
    .map((item, i) => ({ item, i, v: col.valor(item) }))
    .sort((x, y) => {
      const vx = vazio(x.v)
      const vy = vazio(y.v)
      if (vx && vy) return x.i - y.i
      if (vx) return 1
      if (vy) return -1
      return comparaValores(x.v, y.v) * sinal || x.i - y.i
    })
    .map((x) => x.item)
}

export function proximaOrdem(atual: Ordem, col: string): Ordem {
  if (!atual || atual.col !== col) return { col, dir: 'asc' }
  return atual.dir === 'asc' ? { col, dir: 'desc' } : null
}
