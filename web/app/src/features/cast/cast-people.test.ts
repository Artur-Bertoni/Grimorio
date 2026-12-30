import { describe, expect, it } from 'vitest'
import type { FichaResumo } from '@/features/sheets/sheets'
import type { ItemElenco } from '@/shared/state/guide'
import { achaPessoa, fichasLivres, filtraPessoas, itemNoOutroGrupo, pessoasDoElenco } from './cast-people'

const ficha = (id: number, nome: string, jogador = false, dono = 'Bia'): FichaResumo => ({ id, nome, jogador, dono })
const item = (id: string, nome: string, mais: Record<string, unknown> = {}): ItemElenco => ({ id, nome, ...mais })

const elenco = {
  personagens: [item('p1', 'Aria', { fichaId: '7', etiquetas: 'elfa' }), item('p2', 'Bram')],
  npcs: [item('n1', 'Corvo', { fichaId: 9 }), item('n2', 'Dália', { fichaId: '99' })],
}
const fichas = [ficha(7, 'Aria', true), ficha(8, 'Solta', true), ficha(9, 'Corvo'), ficha(10, 'Lobo')]

describe('pessoasDoElenco', () => {
  it('junta a historia com a ficha pelo vinculo e mostra a ficha sozinha no grupo dela', () => {
    const r = pessoasDoElenco(elenco, fichas)
    expect(r.personagens.map((p) => [p.nome, p.ficha?.id ?? 0, !!p.item])).toEqual([
      ['Aria', 7, true],
      ['Bram', 0, true],
      ['Solta', 8, false],
    ])
    expect(r.npcs.map((p) => [p.nome, p.ficha?.id ?? 0])).toEqual([
      ['Corvo', 9],
      ['Dália', 0],
      ['Lobo', 10],
    ])
  })
  it('acha pelo id e pela ficha', () => {
    expect(achaPessoa(elenco, { fichaId: 9 })?.item?.id).toBe('n1')
    expect(achaPessoa(elenco, { id: 'p2' })?.tp).toBe('personagens')
    expect(achaPessoa(elenco, { fichaId: 8 })).toBeNull()
    expect(achaPessoa(undefined, { id: 'p2' })).toBeNull()
  })
})

describe('filtraPessoas', () => {
  it('procura no nome, nas etiquetas e em quem joga, sem acento', () => {
    const r = pessoasDoElenco(elenco, fichas)
    expect(filtraPessoas(r.npcs, 'dalia').map((p) => p.nome)).toEqual(['Dália'])
    expect(filtraPessoas(r.personagens, 'ELFA').map((p) => p.nome)).toEqual(['Aria'])
    expect(filtraPessoas(r.personagens, 'bia').map((p) => p.nome)).toEqual(['Aria', 'Solta'])
    expect(filtraPessoas(r.npcs, 'bia')).toEqual([])
  })
})

describe('fichasLivres', () => {
  it('so as do grupo que ninguem usa, mais a de agora', () => {
    expect(fichasLivres(elenco, fichas, 'personagens').map((f) => f.id)).toEqual([8])
    expect(fichasLivres(elenco, fichas, 'npcs').map((f) => f.id)).toEqual([10])
    expect(fichasLivres(elenco, fichas, 'npcs', 9).map((f) => f.id)).toEqual([9, 10])
  })
})

describe('itemNoOutroGrupo', () => {
  it('leva os textos sem perder o que ja tinha', () => {
    const n = item('n1', 'Corvo', { desc: 'Um corvo', segredo: 'Fala' })
    expect(itemNoOutroGrupo(n, 'personagens').notas).toBe('Um corvo\n\nFala')
    const volta = itemNoOutroGrupo(itemNoOutroGrupo(n, 'personagens'), 'npcs')
    expect(volta).toMatchObject({ desc: 'Um corvo', segredo: 'Fala' })
  })
})
