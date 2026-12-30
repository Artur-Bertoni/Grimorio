import { describe, expect, it } from 'vitest'
import { emLinhas, enderecoDaRede, nomeDoArquivo, REDES } from './share-text'

const mede = (s: string): number => [...s].length

describe('emLinhas', () => {
  it('quebra por palavra dentro da largura', () => {
    expect(emLinhas('uma torre que some', 9, mede, 5)).toEqual(['uma torre', 'que some'])
  })
  it('corta na última linha com reticências', () => {
    const l = emLinhas('uma torre que some ao amanhecer', 9, mede, 2)
    expect(l).toHaveLength(2)
    expect(l[1]?.endsWith('…')).toBe(true)
    expect(l.every((x) => mede(x) <= 9)).toBe(true)
  })
  it('parte a palavra que não cabe sozinha e não parte o emoji', () => {
    expect(emLinhas('abcdefgh', 3, mede, 5)).toEqual(['abc', 'def', 'gh'])
    expect(emLinhas('🐉🐉🐉🐉', 3, mede, 5)).toEqual(['🐉🐉🐉', '🐉'])
  })
  it('texto vazio não tem linha', () => {
    expect(emLinhas('  \n ', 9, mede, 3)).toEqual([])
  })
})

describe('enderecoDaRede', () => {
  const url = 'https://rpggrimorio.com.br/campanha/12'
  it('leva o link e o texto escapados', () => {
    for (const r of REDES) {
      const e = enderecoDaRede(r.id, 'Venha & jogue #1', url)
      if (r.id === 'instagram' || r.id === 'discord') {
        expect(e).toBe('')
        continue
      }
      const p = new URL(e)
      expect(p.protocol).toBe('https:')
      expect([...p.searchParams.values()].join(' ')).toContain(url)
      if (r.id !== 'facebook') expect([...p.searchParams.values()].join(' ')).toContain('Venha & jogue #1')
    }
  })
})

describe('nomeDoArquivo', () => {
  it('sai sem acento nem espaço', () => {
    expect(nomeDoArquivo('Maré Baixa: o fim!', 'story')).toBe('grimorio-mare-baixa-o-fim-story.jpg')
    expect(nomeDoArquivo('冒険', 'feed')).toBe('grimorio-feed.jpg')
  })
})
