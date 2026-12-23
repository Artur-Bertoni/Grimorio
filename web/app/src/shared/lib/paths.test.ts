import { describe, expect, it } from 'vitest'
import { caminho, grava, ler, moverNaLista, mudaEm, uid } from './paths'

describe('caminho e ler', () => {
  it('número no caminho vira índice', () => {
    expect(caminho('a.0.b')).toEqual(['a', 0, 'b'])
    expect(caminho('')).toEqual([])
  })

  it('lê no fundo e devolve undefined quando o caminho some', () => {
    const o = { a: [{ b: 2 }] }
    expect(ler(o, ['a', 0, 'b'])).toBe(2)
    expect(ler(o, ['a', 3, 'b'])).toBeUndefined()
    expect(ler(null, ['a'])).toBeUndefined()
    expect(ler({ a: 1 }, ['a', 'b'])).toBeUndefined()
  })
})

describe('grava e mudaEm', () => {
  it('troca o objeto sem mutar o original e reaproveita o que não mudou', () => {
    const o = { a: { b: 1 }, c: { d: 1 } }
    const n = grava(o, ['a', 'b'], 2)
    expect(n).not.toBe(o)
    expect(n.a.b).toBe(2)
    expect(o.a.b).toBe(1)
    expect(n.c).toBe(o.c)
  })

  it('cria lista quando o próximo passo é índice', () => {
    expect(grava({}, ['l', 0], 'x')).toEqual({ l: ['x'] })
    expect(grava({}, ['o', 'k'], 1)).toEqual({ o: { k: 1 } })
  })

  it('caminho vazio troca tudo', () => {
    expect(grava({ a: 1 }, [], 5)).toBe(5)
  })

  it('mudaEm aplica a função ao valor atual', () => {
    expect(mudaEm({ n: 1 }, ['n'], (v: number) => v + 1)).toEqual({ n: 2 })
  })
})

describe('moverNaLista', () => {
  it('move para frente e para trás', () => {
    expect(moverNaLista(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(moverNaLista(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
  })

  it('posição fora da lista não estraga nada', () => {
    const l = ['a', 'b', 'c']
    const fora = moverNaLista(l, 5, 0)
    expect(fora).toEqual(l)
    expect(fora).not.toBe(l)
    expect(moverNaLista(l, 0, 10)).toEqual(['b', 'c', 'a'])
    expect(moverNaLista(l, 1, -3)).toEqual(['b', 'a', 'c'])
  })
})

describe('uid', () => {
  it('leva o prefixo e não se repete', () => {
    const a = uid('cena')
    const b = uid('cena')
    expect(a.startsWith('cena')).toBe(true)
    expect(a).not.toBe(b)
  })
})
