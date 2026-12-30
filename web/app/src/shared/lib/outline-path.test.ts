import { describe, expect, it } from 'vitest'
import { caminhoDoContorno } from './outline-path'

describe('caminhoDoContorno', () => {
  it('sem canto, é um retângulo por dentro da borda', () => {
    expect(caminhoDoContorno(100, 40, [0, 0, 0, 0], false)).toBe('M1 1H99V39H1V1Z')
  })
  it('canto redondo vira arco e chanfro vira reta', () => {
    expect(caminhoDoContorno(100, 40, [9, 9, 9, 9], false)).toContain('A8 8 0 0 1 99 9')
    const c = caminhoDoContorno(100, 40, [10, 2, 10, 2], true)
    expect(c).not.toContain('A')
    expect(c.startsWith('M10.4 1H97.6L99 2.4')).toBe(true)
  })
  it('o canto nunca passa da metade do bloco', () => {
    expect(caminhoDoContorno(100, 40, [992, 992, 992, 992], false)).toContain('A19 19')
  })
  it('bloco sem tamanho não desenha nada', () => {
    expect(caminhoDoContorno(0, 0, [4, 4, 4, 4], false)).toBe('')
  })
})
