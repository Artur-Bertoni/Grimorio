import { describe, expect, it } from 'vitest'
import { chaveDoDia, deInstante, escreveQuando, gradeDoMes, instante, leQuando, somaDias, somaMeses } from './calendar'

describe('datas do calendário', () => {
  it('a grade começa no domingo e cobre o mês', () => {
    const g = gradeDoMes(2027, 1)
    expect(g.every((s) => s.length === 7)).toBe(true)
    expect(chaveDoDia(g[0]![0]!)).toBe('2026-12-27')
    const doMes = g.flat().filter((d) => d.mes === 1)
    expect(doMes).toHaveLength(31)
  })
  it('fevereiro de quatro semanas não ganha linha à toa', () => {
    expect(gradeDoMes(2026, 2)).toHaveLength(4)
  })
  it('somar mês respeita o último dia', () => {
    expect(chaveDoDia(somaMeses({ ano: 2027, mes: 1, dia: 31 }, 1))).toBe('2027-02-28')
    expect(chaveDoDia(somaDias({ ano: 2026, mes: 12, dia: 31 }, 1))).toBe('2027-01-01')
  })
  it('lê e escreve com e sem hora', () => {
    expect(leQuando('2027-02-30')).toBeNull()
    expect(leQuando('texto livre')).toBeNull()
    const q = leQuando('2027-03-05T19:30')
    expect(q && escreveQuando(q)).toBe('2027-03-05T19:30')
    expect(escreveQuando(leQuando('2027-03-05')!)).toBe('2027-03-05')
  })
  it('vai e volta do instante', () => {
    const ms = instante('2027-03-05T19:30')!
    expect(deInstante(ms, true)).toBe('2027-03-05T19:30')
    expect(deInstante(ms, false)).toBe('2027-03-05')
  })
})
