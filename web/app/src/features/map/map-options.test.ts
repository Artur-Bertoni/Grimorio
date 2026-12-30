import { describe, expect, it } from 'vitest'
import { barraDoPincel, casasDaBarra, modoDoPainel } from './map-options'

describe('modoDoPainel', () => {
  it('a névoa mostra o pincel e as áreas', () => {
    expect(modoDoPainel('pincel', false)).toBe('nevoa')
    expect(modoDoPainel('fog', true)).toBe('nevoa')
  })

  it('as formas e os moldes de área mostram o estilo do desenho', () => {
    for (const f of ['linha', 'circulo', 'retangulo', 'poligono', 'marca', 'livre', 'a-cone'] as const)
      expect(modoDoPainel(f, false)).toBe('desenho')
  })

  it('a parede mostra as paredes', () => {
    expect(modoDoPainel('parede', true)).toBe('paredes')
  })

  it('selecionar só vira a seleção com algo escolhido', () => {
    expect(modoDoPainel('selecionar', true)).toBe('selecao')
    expect(modoDoPainel('selecionar', false)).toBe('geral')
  })

  it('mover, apontar e a régua mostram os tokens e os mapas', () => {
    for (const f of ['mover', 'ping', 'regua'] as const) expect(modoDoPainel(f, true)).toBe('geral')
  })
})

describe('tamanho do pincel', () => {
  it('a barra vai do menor ao maior diâmetro', () => {
    expect(casasDaBarra(0)).toBe(0.25)
    expect(casasDaBarra(100)).toBe(30)
  })
  it('o diâmetro volta para o mesmo lugar da barra', () => {
    for (const c of [0.5, 2, 5, 12]) expect(casasDaBarra(barraDoPincel(c))).toBeCloseTo(c, 0)
  })
})
