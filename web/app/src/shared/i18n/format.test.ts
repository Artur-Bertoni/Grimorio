import { afterEach, describe, expect, it } from 'vitest'
import {
  compara,
  dataDoIdioma,
  duracaoCurta,
  editaNumero,
  hora12,
  horaCurta,
  leNumero,
  medidaPadrao,
  numero,
  numeroNoComeco,
  dataCurta,
} from './format'
import { iniciaIdioma, type Idioma } from './i18n'

const g = globalThis as { GRIM_TEXTOS?: Partial<Record<Idioma, Record<string, string>>> }
g.GRIM_TEXTOS = { en: { x: 'x' }, es: { x: 'x' } }
const em = (i: Idioma) => void iniciaIdioma(i)

afterEach(() => em('pt'))

describe('números por idioma', () => {
  it('escreve com o separador do idioma', () => {
    expect([numero(1.5), numero(1234.5), editaNumero(1.5)]).toEqual(['1,5', '1.234,5', '1,5'])
    em('en')
    expect([numero(1.5), numero(1234.5), editaNumero(1.5)]).toEqual(['1.5', '1,234.5', '1.5'])
  })

  it('lê a vírgula e o ponto nos dois idiomas', () => {
    expect([leNumero('1,5'), leNumero('1.5'), leNumero('1.500'), leNumero('1.234,5')]).toEqual([1.5, 1.5, 1500, 1234.5])
    em('en')
    expect([leNumero('1,5'), leNumero('1.5'), leNumero('1,500'), leNumero('1,234.5')]).toEqual([1.5, 1.5, 1500, 1234.5])
    expect([leNumero('0.125'), leNumero('-3')]).toEqual([0.125, -3])
  })

  it('recusa o que não é número e lê o começo de um valor de ficha', () => {
    expect(['', 'abc', '1d6', null].map(leNumero)).toEqual([Number.NaN, Number.NaN, Number.NaN, Number.NaN])
    expect([numeroNoComeco('12 de 20'), numeroNoComeco('1.000 PO'), numeroNoComeco('+3')]).toEqual([12, 1000, 3])
    expect(numeroNoComeco('nada')).toBeNaN()
  })
})

describe('datas, horas e medidas por idioma', () => {
  const d = new Date(2026, 11, 29, 19, 5)

  it('troca o dia e o mês só no inglês', () => {
    expect([dataCurta(d), dataDoIdioma('29/12/2026'), horaCurta(d)]).toEqual(['29/12/2026', '29/12/2026', '19:05'])
    em('es')
    expect([dataCurta(d), dataDoIdioma('29/12/2026'), hora12()]).toEqual(['29/12/2026', '29/12/2026', false])
    em('en')
    expect([dataCurta(d), dataDoIdioma('29/12/2026'), dataDoIdioma('29/1'), hora12()]).toEqual([
      '12/29/2026',
      '12/29/2026',
      '1/29',
      true,
    ])
    expect(horaCurta(d)).toMatch(/^7:05\sPM$/)
    expect(dataDoIdioma('no outono')).toBe('no outono')
  })

  it('mede em pés no inglês e em metros nos outros', () => {
    expect(medidaPadrao()).toEqual({ escala: 1.5, unidade: 'm' })
    expect([duracaoCurta(90), duracaoCurta(120)]).toEqual(['1h30', '2h'])
    em('en')
    expect(medidaPadrao()).toEqual({ escala: 5, unidade: 'ft' })
    expect([duracaoCurta(90), duracaoCurta(120)]).toEqual(['1 h 30 min', '2 h'])
  })

  it('ordena com acento e com número', () => {
    expect(['Zé', 'Ávila', 'Sala 10', 'Sala 2'].sort(compara)).toEqual(['Ávila', 'Sala 2', 'Sala 10', 'Zé'])
  })
})
