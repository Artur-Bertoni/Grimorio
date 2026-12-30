import { describe, expect, it } from 'vitest'
import { anteriormente, ultimoResumo, vistoAgora } from './previously'

const RES = [
  { n: 1, titulo: 'A chegada', texto: 'Chuva.' },
  { n: 3, titulo: 'Rascunho', texto: ' ' },
  { n: 2, titulo: 'A cripta', texto: 'Ossos.' },
]
const EV = [
  { id: 'a', nome: 'Mapa', ses: { id: 's1', n: 1 } },
  { id: 'b', nome: 'Carta', ses: { id: 's2', n: 2 } },
]

describe('anteriormente', () => {
  it('pega o resumo mais novo que tem texto', () => {
    expect(ultimoResumo(RES)?.titulo).toBe('A cripta')
    expect(ultimoResumo([])).toBeNull()
  })
  it('na primeira vez mostra as evidencias daquela sessao', () => {
    expect(anteriormente(RES, EV, null)?.ev.map((x) => x.id)).toEqual(['b'])
  })
  it('depois de visto some, e volta com resumo novo e so as evidencias novas', () => {
    const visto = vistoAgora(RES, EV)
    expect(anteriormente(RES, EV, visto)).toBeNull()
    const mais = [...EV, { id: 'c', nome: 'Chave' }]
    const r = anteriormente([...RES, { n: 4, titulo: 'O rei', texto: 'Fim.' }], mais, visto)
    expect(r?.resumo.titulo).toBe('O rei')
    expect(r?.ev.map((x) => x.id)).toEqual(['c'])
  })
})
