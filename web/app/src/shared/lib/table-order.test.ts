import { describe, expect, it } from 'vitest'
import { ordena, proximaOrdem, type ColunaOrdenavel } from './table-order'

type Linha = { nome: string; n?: number | null; ok?: boolean }

const LISTA: Linha[] = [
  { nome: 'Élio', n: 3, ok: true },
  { nome: 'ana', n: null, ok: false },
  { nome: 'Bruno', n: 10, ok: true },
  { nome: 'carla', n: 2 },
]

const COLUNAS: ColunaOrdenavel<Linha>[] = [
  { id: 'nome', rotulo: 'Nome', valor: (l) => l.nome },
  { id: 'n', rotulo: 'Número', valor: (l) => l.n },
  { id: 'ok', rotulo: 'Ok', valor: (l) => l.ok },
]

const nomes = (l: Linha[]) => l.map((x) => x.nome)

describe('ordena', () => {
  it('sem ordem devolve a ordem de antes, numa cópia', () => {
    const r = ordena(LISTA, COLUNAS, null)
    expect(nomes(r)).toEqual(['Élio', 'ana', 'Bruno', 'carla'])
    expect(r).not.toBe(LISTA)
  })

  it('texto ignora maiúsculas e acentos', () => {
    expect(nomes(ordena(LISTA, COLUNAS, { col: 'nome', dir: 'asc' }))).toEqual(['ana', 'Bruno', 'carla', 'Élio'])
    expect(nomes(ordena(LISTA, COLUNAS, { col: 'nome', dir: 'desc' }))).toEqual(['Élio', 'carla', 'Bruno', 'ana'])
  })

  it('número compara como número e o vazio vai para o fim nos dois sentidos', () => {
    expect(nomes(ordena(LISTA, COLUNAS, { col: 'n', dir: 'asc' }))).toEqual(['carla', 'Élio', 'Bruno', 'ana'])
    expect(nomes(ordena(LISTA, COLUNAS, { col: 'n', dir: 'desc' }))).toEqual(['Bruno', 'Élio', 'carla', 'ana'])
  })

  it('empate mantém a ordem de antes', () => {
    expect(nomes(ordena(LISTA, COLUNAS, { col: 'ok', dir: 'desc' }))).toEqual(['Élio', 'Bruno', 'ana', 'carla'])
  })

  it('coluna que não existe não muda nada', () => {
    expect(nomes(ordena(LISTA, COLUNAS, { col: 'x', dir: 'asc' }))).toEqual(nomes(LISTA))
  })
})

describe('proximaOrdem', () => {
  it('crescente, decrescente e de volta ao padrão', () => {
    const a = proximaOrdem(null, 'nome')
    expect(a).toEqual({ col: 'nome', dir: 'asc' })
    const b = proximaOrdem(a, 'nome')
    expect(b).toEqual({ col: 'nome', dir: 'desc' })
    expect(proximaOrdem(b, 'nome')).toBeNull()
  })

  it('outra coluna começa crescente', () => {
    expect(proximaOrdem({ col: 'nome', dir: 'desc' }, 'n')).toEqual({ col: 'n', dir: 'asc' })
  })
})
