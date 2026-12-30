import { describe, expect, it, vi } from 'vitest'

vi.mock('@/shared/i18n/i18n', () => ({}))

import { GRUPOS, comRecente, emojiDe, procuraEmojis, soEmoji } from './emojis'

const todos = GRUPOS.flatMap((g) => g.lista)

describe('a lista de emojis', () => {
  it('não repete e tem nome nos três idiomas', () => {
    expect(new Set(todos.map((e) => e[0])).size).toBe(todos.length)
    for (const e of todos) for (const nome of e.slice(1)) expect(nome.trim(), e[0]).not.toBe('')
  })

  it('todo emoji dela sozinho conta como mensagem só de emoji', () => {
    for (const [s] of todos) expect(soEmoji(s), s).toBe(true)
  })
})

describe('a busca', () => {
  it('acha sem acento, pelo começo da palavra e no idioma', () => {
    expect(procuraEmojis('dragao', 'pt').map((e) => e[0])).toContain('🐉')
    expect(procuraEmojis('DRAG', 'en').map((e) => e[0])).toContain('🐉')
    expect(procuraEmojis('taberna', 'es').map((e) => e[0])).toContain('🍺')
    expect(procuraEmojis('   ', 'pt')).toEqual([])
    expect(procuraEmojis('xyzxyz', 'pt')).toEqual([])
  })
})

describe('os recentes', () => {
  it('o último usado vem primeiro, sem repetir e com limite', () => {
    expect(comRecente(['🎲', '🔥'], '🔥')).toEqual(['🔥', '🎲'])
    expect(
      comRecente(
        todos.slice(0, 16).map((e) => e[0]),
        '🐺',
      ),
    ).toHaveLength(16)
    expect(emojiDe('🎲')?.[1]).toBe('dado')
  })
})

describe('mensagem só de emoji', () => {
  it('aceita até seis, com ou sem espaço', () => {
    expect(soEmoji('🎲 🔥')).toBe(true)
    expect(soEmoji('👍🏽')).toBe(true)
    expect(soEmoji('🎲🎲🎲🎲🎲🎲🎲')).toBe(false)
  })
  it('texto, número e vazio não contam', () => {
    for (const s of ['oi 🎲', '20', '#', '', '  ']) expect(soEmoji(s), s).toBe(false)
  })
})
