import { describe, expect, it } from 'vitest'
import { diaDaPascoa, foraDeEpoca, gruposDeTemas, temporadaDe, trancado } from './seasons'
import { TEMAS } from './themes'

const d = (iso: string): number => Date.parse(iso + 'T00:00:00Z')
const iso = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

describe('datas festivas', () => {
  it('acha a Pascoa de cada ano', () => {
    expect([2024, 2025, 2026, 2027, 2028, 2038].map((a) => iso(diaDaPascoa(a)))).toEqual([
      '2024-03-31',
      '2025-04-20',
      '2026-04-05',
      '2027-03-28',
      '2028-04-16',
      '2038-04-25',
    ])
  })

  it('abre uma semana antes e fecha uma semana depois', () => {
    const aberta = (x: string) => temporadaDe('natal', d(x)).aberta
    expect(['2026-12-17', '2026-12-18', '2026-12-25', '2027-01-01', '2027-01-02'].map(aberta)).toEqual([
      false,
      true,
      true,
      true,
      false,
    ])
  })

  it('o Ano Novo atravessa a virada', () => {
    const s = temporadaDe('anonovo', d('2026-12-29'))
    expect([s.aberta, iso(s.de), iso(s.dia), iso(s.ate)]).toEqual([true, '2026-12-25', '2027-01-01', '2027-01-08'])
    expect(temporadaDe('anonovo', d('2027-01-08')).aberta).toBe(true)
    expect(iso(temporadaDe('anonovo', d('2027-01-09')).de)).toBe('2027-12-25')
  })

  it('depois da data, aponta a do ano seguinte', () => {
    expect(iso(temporadaDe('halloween', d('2026-12-29')).de)).toBe('2027-10-24')
    expect(iso(temporadaDe('pascoa', d('2026-12-29')).dia)).toBe('2027-03-28')
  })
})

describe('trancado', () => {
  const hoje = d('2026-12-29')
  it('so tranca tema festivo fora da epoca', () => {
    expect(trancado('halloween', false, [], hoje)).toBe(true)
    expect(trancado('natal', false, [], hoje)).toBe(false)
    expect(trancado('sangue', false, [], hoje)).toBe(false)
  })
  it('quem ja usa fica com ele, e quem administra tem todos', () => {
    expect(trancado('halloween', false, ['halloween'], hoje)).toBe(false)
    expect(trancado('halloween', true, [], hoje)).toBe(false)
  })
})

describe('gruposDeTemas', () => {
  it('cada tema aparece uma vez, e os festivos ficam no grupo deles', () => {
    const g = gruposDeTemas('Festivos')
    expect(g.flatMap((x) => x.ks).sort((a, b) => a.localeCompare(b))).toEqual(
      Object.keys(TEMAS).sort((a, b) => a.localeCompare(b)),
    )
    expect(g.at(-1)?.ks.every((k) => TEMAS[k]?.festa)).toBe(true)
    expect(g.at(-1)?.ks.length).toBe(4)
    expect(foraDeEpoca('sangue')).toBe(false)
  })
})
