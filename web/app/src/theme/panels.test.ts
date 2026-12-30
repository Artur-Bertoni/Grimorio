import { describe, expect, it } from 'vitest'
import { encaixa } from './panels'

const GRUPOS = [6, 3, 3, 2, 3, 2, 4]

describe('encaixa', () => {
  it('poe cada grupo uma vez so, em qualquer largura', () => {
    for (let cabem = 1; cabem <= 14; cabem++) {
      const todos = encaixa(GRUPOS, cabem)
        .flat()
        .map((p) => p.i)
        .toSorted((a, b) => a - b)
      expect(todos).toEqual([0, 1, 2, 3, 4, 5, 6])
    }
  })
  it('nunca passa da largura, e a mesma fila tem a mesma altura', () => {
    for (let cabem = 1; cabem <= 14; cabem++)
      for (const f of encaixa(GRUPOS, cabem)) {
        expect(f.reduce((s, p) => s + p.colunas, 0)).toBeLessThanOrEqual(cabem)
        expect(new Set(f.map((p) => p.linhas)).size).toBe(1)
      }
  })
  it('todo cartao cabe no painel, e a sobra e menor que uma linha', () => {
    for (const f of encaixa(GRUPOS, 5))
      for (const p of f) {
        expect(p.colunas * p.linhas - p.sobra).toBe(GRUPOS[p.i])
        expect(p.sobra).toBeLessThan(p.colunas)
      }
  })
})
