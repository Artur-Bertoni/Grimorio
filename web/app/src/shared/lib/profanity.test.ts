import { describe, expect, it, vi } from 'vitest'
import { cobreOfensas } from './profanity'

vi.mock('@/shared/state/store', () => ({ lerLocal: () => '' }))

describe('palavras cobertas', () => {
  it('cobre a palavra e deixa a primeira letra', () => {
    expect(cobreOfensas('Que merda, hein?')).toBe('Que m****, hein?')
    expect(cobreOfensas('CARALHO!')).toBe('C******!')
  })
  it('cobre expressão de mais de uma palavra', () => {
    expect(cobreOfensas('seu filho da puta')).toBe('seu f**** d* p***')
  })
  it('não toca em palavra que só contém o trecho', () => {
    const limpas = 'O escudo, a cutelaria, o computador, a disputa, o reputado, a deputada e o acusado'
    expect(cobreOfensas(limpas)).toBe(limpas)
  })
  it('deixa o texto sem ofensa como está', () => {
    expect(cobreOfensas('Rolei um 20! 🎲')).toBe('Rolei um 20! 🎲')
  })
})
