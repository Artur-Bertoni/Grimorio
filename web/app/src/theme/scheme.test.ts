import { describe, expect, it } from 'vitest'
import { esquemaDe } from './scheme'
import { TEMAS } from './themes'

const escuro = TEMAS.sangue!
const claro = TEMAS.pergaminho!

describe('esquemaDe', () => {
  it('sem escolha, vale o esquema do tema', () => {
    expect(esquemaDe(escuro, '')).toBe('dark')
    expect(esquemaDe(claro, '')).toBe('light')
  })

  it('a escolha da pessoa vale para qualquer tema', () => {
    expect(esquemaDe(escuro, 'claro')).toBe('light')
    expect(esquemaDe(claro, 'escuro')).toBe('dark')
  })

  it('cada tema tem a outra paleta com os mesmos tokens', () => {
    for (const t of Object.values(TEMAS)) expect(Object.keys(t.alt).sort()).toEqual(Object.keys(t.v).sort())
  })
})
