import { describe, expect, it } from 'vitest'
import { sorteiaTema } from './draw'

const TODOS = ['a', 'b', 'c', 'd']

describe('sorteiaTema', () => {
  it('passa por todos antes de repetir', () => {
    let atual = 'a'
    let vistos = ['a']
    const saiu: string[] = []
    for (let i = 0; i < 3; i++) {
      const r = sorteiaTema(TODOS, vistos, atual, () => 0.99)
      saiu.push(r.tema)
      atual = r.tema
      vistos = [...r.vistos, r.tema]
    }
    expect([...saiu].sort((x, y) => x.localeCompare(y))).toEqual(['b', 'c', 'd'])
  })

  it('recomeca com todos depois de esgotar, sem repetir o de agora', () => {
    const r = sorteiaTema(TODOS, TODOS, 'b', () => 0)
    expect(r.vistos).toEqual([])
    expect(r.tema).toBe('a')
    const visto = new Set([0, 0.4, 0.99].map((x) => sorteiaTema(TODOS, TODOS, 'b', () => x).tema))
    expect(visto).toEqual(new Set(['a', 'c', 'd']))
  })

  it('com um tema so, fica nele', () => {
    expect(sorteiaTema(['a'], ['a'], 'a', () => 0.5).tema).toBe('a')
  })
})
