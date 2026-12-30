import { describe, expect, it } from 'vitest'
import { porSessao, sessaoVigente } from './evidence-sessions'

const sessoes = [
  { id: 'a', numero: 1, status: 'encerrada' },
  { id: 'b', numero: 2, status: 'planejada' },
  { id: 'c', numero: 3, status: 'planejada' },
]

describe('sessaoVigente', () => {
  it('a aberta na tela, senao a proxima, senao a ultima', () => {
    expect(sessaoVigente(sessoes, 'c')).toEqual({ id: 'c', n: 3 })
    expect(sessaoVigente(sessoes)).toEqual({ id: 'b', n: 2 })
    expect(sessaoVigente([{ id: 'a', numero: 4, status: 'encerrada' }])).toEqual({ id: 'a', n: 4 })
    expect(sessaoVigente([])).toBeNull()
  })
})

describe('porSessao', () => {
  it('a mais nova primeiro, e as sem sessao por ultimo', () => {
    const l = [
      { nome: 'velha' },
      { nome: 'x', ses: { id: 'a', n: 1 } },
      { nome: 'y', ses: { id: 'b', n: 2 } },
      { nome: 'z', ses: { id: 'a', n: 1 } },
    ]
    expect(porSessao(l).map((g) => [g.n, g.itens.map((x) => x.nome)])).toEqual([
      [2, ['y']],
      [1, ['x', 'z']],
      [null, ['velha']],
    ])
  })
})
