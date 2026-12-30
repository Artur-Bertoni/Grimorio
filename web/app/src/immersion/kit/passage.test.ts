import { describe, expect, it } from 'vitest'
import { apaga } from './passage'

describe('as cores das passagens', () => {
  it('ficam menos saturadas, com a mesma luz e a mesma transparência', () => {
    const [r = 0, g = 0, b = 0, a] = (apaga('rgb(200 20 20 / 0.5)').match(/[\d.]+/g) ?? []).map(Number)
    expect(r - g).toBeLessThan(180 * 0.65)
    expect(r).toBeGreaterThan(g)
    expect(a).toBe(0.5)
    expect(Math.abs(r * 0.3 + g * 0.59 + b * 0.11 - (200 * 0.3 + 20 * 0.7))).toBeLessThan(1.5)
  })
  it('cinza não muda, e o que não é rgb passa como veio', () => {
    expect(apaga('rgb(90 90 90 / 1)')).toBe('rgb(90 90 90 / 1)')
    expect(apaga('transparent')).toBe('transparent')
  })
})
