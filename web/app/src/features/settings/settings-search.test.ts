import { describe, expect, it } from 'vitest'
import { normalizaIgual, partesDoTexto, procuraNasSecoes, trechosAchados } from './settings-search'

describe('normalizaIgual', () => {
  it('tira acento e maiúscula sem mudar o tamanho', () => {
    const s = 'Imersão Épica'
    expect(normalizaIgual(s)).toBe('imersao epica')
    expect(normalizaIgual(s).length).toBe(s.length)
  })

  it('emoji não desloca o texto', () => {
    const s = 'a🎲b'
    expect(normalizaIgual(s).length).toBe(s.length)
  })
})

describe('trechosAchados', () => {
  it('acha cada ocorrência sem olhar acento nem maiúscula', () => {
    expect(trechosAchados('Notificações e notificacao', 'notificac')).toEqual([
      [0, 9],
      [15, 24],
    ])
  })

  it('busca vazia não acha nada', () => {
    expect(trechosAchados('Tema', '   ')).toEqual([])
  })

  it('espaços repetidos na busca valem um só', () => {
    expect(trechosAchados('Claro ou escuro', 'claro   ou')).toEqual([[0, 8]])
  })
})

describe('partesDoTexto', () => {
  it('marca só o trecho achado e guarda o texto de verdade', () => {
    expect(partesDoTexto('Tema das campanhas', 'CAMPA')).toEqual([
      { t: 'Tema das ', m: false, ini: 0 },
      { t: 'campa', m: true, ini: 9 },
      { t: 'nhas', m: false, ini: 14 },
    ])
  })
})

describe('procuraNasSecoes', () => {
  const SECOES = [
    { id: 'aparencia', rotulo: 'Aparência', termos: ['Claro ou escuro', 'Tema'] },
    { id: 'movimento', rotulo: 'Imersão', termos: ['Intensidade', 'Sons do mundo', 'Tema'] },
    { id: 'conta', rotulo: 'Conta', termos: ['Senha nova', 'E-mail'] },
  ]

  it('acha pelo nome da seção e pelas opções dela', () => {
    expect(procuraNasSecoes(SECOES, 'tema')).toEqual([
      { id: 'aparencia', rotulo: false, termos: ['Tema'] },
      { id: 'movimento', rotulo: false, termos: ['Tema'] },
    ])
    expect(procuraNasSecoes(SECOES, 'imersao')).toEqual([{ id: 'movimento', rotulo: true, termos: [] }])
  })

  it('limita as opções mostradas', () => {
    expect(procuraNasSecoes(SECOES, 'o', 1).find((a) => a.id === 'aparencia')?.termos).toEqual(['Claro ou escuro'])
  })

  it('sem nada parecido não devolve seção', () => {
    expect(procuraNasSecoes(SECOES, 'xyz')).toEqual([])
  })
})
