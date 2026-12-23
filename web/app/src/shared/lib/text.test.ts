import { describe, expect, it } from 'vitest'
import { corta, fatia, inicial, juntaLista, norm, plural, primeiraLetra, txt } from './text'

describe('norm', () => {
  it('tira acento e caixa', () => {
    expect(norm('Ação É Ü')).toBe('acao e u')
  })

  it('aceita o que não é texto', () => {
    expect(norm(null)).toBe('')
    expect(norm(42)).toBe('42')
  })
})

describe('txt e plural', () => {
  it('só texto e número viram texto', () => {
    expect(txt(3)).toBe('3')
    expect(txt('a')).toBe('a')
    expect(txt(null)).toBe('')
    expect(txt({})).toBe('')
  })

  it('escolhe singular ou plural pelo número', () => {
    expect(plural(1, 'casa', 'casas')).toBe('1 casa')
    expect(plural(0, 'casa', 'casas')).toBe('0 casas')
    expect(plural(2, 'casa', 'casas')).toBe('2 casas')
  })
})

describe('juntaLista', () => {
  it('junta com vírgula e "e" no fim', () => {
    expect(juntaLista([])).toBe('')
    expect(juntaLista(['a'])).toBe('a')
    expect(juntaLista(['a', 'b'])).toBe('a e b')
    expect(juntaLista(['a', 'b', 'c'])).toBe('a, b e c')
  })
})

describe('corta e fatia', () => {
  it('corta sem partir emoji no limite', () => {
    expect(corta('abc', 5)).toBe('abc')
    expect(corta('abcdef', 3)).toBe('abc')
    expect(corta('ab😀', 3)).toBe('ab')
    expect(corta('ab😀c', 4)).toBe('ab😀')
  })

  it('fatia sem deixar meia letra nas pontas', () => {
    expect(fatia('😀abc', 1, 3)).toBe('😀a')
    expect(fatia('ab😀', 0, 3)).toBe('ab😀')
    expect(fatia('abcdef', 2, 4)).toBe('cd')
  })
})

describe('primeiraLetra e inicial', () => {
  it('pega a primeira letra inteira', () => {
    expect(primeiraLetra('😀x')).toBe('😀')
    expect(primeiraLetra('')).toBe('')
  })

  it('a inicial é maiúscula e tem um padrão', () => {
    expect(inicial('  maria')).toBe('M')
    expect(inicial('élvio')).toBe('É')
    expect(inicial(null)).toBe('?')
    expect(inicial('   ')).toBe('?')
  })
})
