import { describe, expect, it } from 'vitest'
import { faceDeCima, filmeDaMoeda } from './coin'
import { dadosDaRolagem, rotuloDaCasa } from './parse'

describe('d100', () => {
  it('vira dois d10, a dezena e a unidade', () => {
    const d = dadosDaRolagem('1d100', '[57]')
    expect(d.map((x) => [x.lados, x.casa, rotuloDaCasa(x.casa, x.valor)])).toEqual([
      [10, 'dezena', '50'],
      [10, 'unidade', '7'],
    ])
  })

  it('100 é 00 e 0, 10 é 10 e 0, 5 é 00 e 5', () => {
    const rot = (f: string) => dadosDaRolagem('1d100', f).map((x) => rotuloDaCasa(x.casa, x.valor))
    expect(rot('[100]')).toEqual(['00', '0'])
    expect(rot('[10]')).toEqual(['10', '0'])
    expect(rot('[5]')).toEqual(['00', '5'])
  })

  it('guarda o valor de verdade para o crítico', () => {
    const d = dadosDaRolagem('1d100', '[100]')
    expect(d.every((x) => x.de?.valor === 100 && x.de.lados === 100)).toBe(true)
  })
})

describe('moeda', () => {
  it('o d2 entra na rolagem em 3D', () => {
    expect(dadosDaRolagem('1d2', '[2]')).toEqual([{ lados: 2, valor: 2, fora: false }])
  })

  it('cai com a face sorteada para cima, qualquer que seja o número de voltas', () => {
    for (const valor of [1, 2])
      for (const voltas of [5, 6, 7, 8, 9]) {
        const f = filmeDaMoeda({ de: [8, 3, 6], para: [0, 0], lado: 1, valor, voltas, giro: 1.3 })
        expect(faceDeCima(f.quadros.at(-1)!)).toBe(valor)
      }
  })

  it('dura o mesmo que os dados e quica duas vezes', () => {
    const f = filmeDaMoeda({ de: [8, 3, 6], para: [0, 0], lado: 1, valor: 1, voltas: 7, giro: 0 })
    expect(f.quadros.length).toBeLessThanOrEqual(200)
    expect(f.quadros.length).toBeGreaterThan(90)
    expect(f.quiques).toHaveLength(2)
  })
})
