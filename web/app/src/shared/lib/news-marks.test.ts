import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('virtual:novidades', () => ({
  ULTIMA_NOVIDADE: {
    id: '999-teste',
    titulo: { pt: 'Teste', en: 'Test', es: 'Prueba' },
    data: '2026-12-29',
    destinos: [
      '/#/ir/mapa#mpTranca',
      '/#/ir/elenco/fichas#fxNova',
      '/#/configuracoes/movimento#mvNivel',
      '/pt/novidades',
    ],
  },
  TEXTOS_LEGAIS: { privacidade: '', termos: '' },
}))

const guardado = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => guardado.get(k) ?? null,
  setItem: (k: string, v: string) => guardado.set(k, v),
  removeItem: (k: string) => guardado.delete(k),
})

const { chaveDoDestino, destinoDoEndereco, marcaVisto, temNovidade } = await import('./news-marks')

describe('destinoDoEndereco', () => {
  it('separa a aba, a sub-aba e o elemento', () => {
    expect(destinoDoEndereco('/#/ir/elenco/fichas#fxNova')).toEqual({
      chave: 'c:elenco',
      sub: 'fichas',
      seletor: 'fxNova',
    })
    expect(destinoDoEndereco('/#/ir/mapa')).toEqual({ chave: 'c:mapa', sub: '', seletor: '' })
    expect(destinoDoEndereco('/#/configuracoes/movimento')).toEqual({
      chave: 'configuracoes',
      sub: 'movimento',
      seletor: '',
    })
    for (const x of ['/sobre#instalar', '/pt/sobre#instalar', '/en/sobre#instalar'])
      expect(destinoDoEndereco(x)).toEqual({ chave: 'site:/sobre', sub: '', seletor: 'instalar' })
    expect(destinoDoEndereco('/pt/')?.chave).toBe('site:/inicio')
    expect(destinoDoEndereco('https://exemplo.com')).toBeNull()
  })

  it('a chave da sub-aba leva a aba junto', () => {
    expect(chaveDoDestino({ chave: 'c:elenco', sub: 'fichas', seletor: '' })).toBe('c:elenco/fichas')
    expect(chaveDoDestino({ chave: 'c:mapa', sub: '', seletor: '' })).toBe('c:mapa')
  })
})

describe('marcaVisto', () => {
  beforeEach(() => guardado.clear())

  it('a aba e a sub-aba têm cada uma o seu losango', () => {
    expect(temNovidade('c:elenco')).toBe(true)
    expect(temNovidade('c:elenco/fichas')).toBe(true)
    expect(temNovidade('c:elenco/npcs')).toBe(false)
  })

  it('abrir a aba não destaca o que mora numa sub-aba', () => {
    expect(marcaVisto('c:elenco')).toEqual([])
    expect(temNovidade('c:elenco')).toBe(false)
    expect(temNovidade('c:elenco/fichas')).toBe(true)
    expect(marcaVisto('c:elenco/fichas')).toEqual(['fxNova'])
    expect(temNovidade('c:elenco/fichas')).toBe(false)
  })

  it('aba sem sub-aba destaca o elemento ao abrir, uma vez só', () => {
    expect(marcaVisto('c:mapa')).toEqual(['mpTranca'])
    expect(marcaVisto('c:mapa')).toEqual([])
  })

  it('a seção de Configurações é a sub-aba delas', () => {
    expect(temNovidade('configuracoes')).toBe(true)
    expect(marcaVisto('configuracoes')).toEqual([])
    expect(marcaVisto('configuracoes/movimento')).toEqual(['mvNivel'])
  })
})
