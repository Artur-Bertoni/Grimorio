import { describe, expect, it } from 'vitest'
import type { Vocab } from '@/shared/lib/vocab'
import {
  abaDaRota,
  abasDaCampanha,
  chaveDaTela,
  comparaRotas,
  formatarRota,
  lerRota,
  nomeDaTela,
  type Rota,
} from './routes'

const Vm: Vocab = (k) => k
const campanha = (view: Extract<Rota, { tela: 'campanha' }>['view'], sub = '', extra = ''): Rota => ({
  tela: 'campanha',
  cid: 3,
  view,
  sub,
  extra,
})

describe('lerRota e formatarRota', () => {
  it('lê os três tipos de endereço', () => {
    expect(lerRota('#/campanhas')).toEqual({ tela: 'campanhas' })
    expect(lerRota('#/configuracoes/movimento')).toEqual({ tela: 'configuracoes', sub: 'movimento' })
    expect(lerRota('#/c/7/elenco/npcs')).toEqual({ tela: 'campanha', cid: 7, view: 'elenco', sub: 'npcs', extra: '' })
  })

  it('nome de tela desconhecido abre a campanha', () => {
    expect(lerRota('#/c/7/campanha')).toMatchObject({ view: 'home' })
    expect(lerRota('#/c/7/qualquer')).toMatchObject({ view: 'home' })
  })

  it('endereço que não é do app não vira rota', () => {
    expect(lerRota('')).toBeNull()
    expect(lerRota('#/outra')).toBeNull()
    expect(lerRota('#/c/x')).toBeNull()
    expect(lerRota('#/c')).toBeNull()
  })

  it('ida e volta dá a mesma rota, com espaço e barra no meio', () => {
    const rotas: Rota[] = [
      { tela: 'campanhas' },
      { tela: 'configuracoes', sub: '' },
      { tela: 'configuracoes', sub: 'conta' },
      campanha('home'),
      campanha('sessao', 's1'),
      campanha('elenco', 'npcs', 'id com espaço/barra'),
      campanha('biblioteca', 'a b/c'),
      campanha('ajustes'),
    ]
    for (const r of rotas) expect(lerRota(formatarRota(r))).toEqual(r)
  })

  it('formata como o app grava', () => {
    expect(formatarRota(campanha('sessao', 's1'))).toBe('#/c/3/sessao/s1')
    expect(formatarRota(campanha('home'))).toBe('#/c/3/campanha')
    expect(formatarRota({ tela: 'configuracoes', sub: '' })).toBe('#/configuracoes')
  })

  it('pedaço com escape quebrado fica como veio', () => {
    expect(lerRota('#/c/1/elenco/%E0%A4%A')).toMatchObject({ sub: '%E0%A4%A' })
  })
})

describe('nomeDaTela', () => {
  it('usa o nome do endereço', () => {
    expect(nomeDaTela(campanha('home'))).toBe('campanha')
    expect(nomeDaTela(campanha('ajustes'))).toBe('configuracoes')
    expect(nomeDaTela({ tela: 'campanhas' })).toBe('campanhas')
  })
})

describe('abas', () => {
  it('o mestre tem as seis abas e o jogador as seções da mesa mais o mapa', () => {
    expect(abasDaCampanha('MESTRE', Vm).map((a) => a.id)).toEqual([
      'home',
      'sessoes',
      'elenco',
      'biblioteca',
      'mesa',
      'mapa',
    ])
    const jogador = abasDaCampanha('JOGADOR', Vm)
    expect(jogador.map((a) => a.id)).toEqual([
      'mesa:resumos',
      'mesa:ev',
      'mesa:quem',
      'mesa:regras',
      'mesa:fichas',
      'mesa:notas',
      'mesa:mural',
      'mesa:jogadores',
      'mapa',
    ])
    expect(jogador.find((a) => a.sub === 'notas')?.rotulo).toBe('Anotações')
  })

  it('a sessão aberta acende a aba das sessões', () => {
    const abas = abasDaCampanha('MESTRE', Vm)
    expect(abaDaRota(campanha('sessao', 's1'), abas)).toBe(1)
    expect(abaDaRota({ tela: 'campanhas' }, abas)).toBe(-1)
  })

  it('a seção do jogador acende a aba dela', () => {
    const abas = abasDaCampanha('JOGADOR', Vm)
    expect(abaDaRota(campanha('mesa', 'mural'), abas)).toBe(6)
  })
})

describe('chaveDaTela', () => {
  it('a sub-aba só refaz a entrada onde ela é uma tela', () => {
    expect(chaveDaTela(campanha('sessao', 's1'), 'MESTRE')).toBe('3:sessao:s1')
    expect(chaveDaTela(campanha('mesa', 'ev'), 'JOGADOR')).toBe('3:mesa:ev')
    expect(chaveDaTela(campanha('mesa', 'ev'), 'MESTRE')).toBe('3:mesa')
    expect(chaveDaTela(campanha('elenco', 'npcs'), 'MESTRE')).toBe('3:elenco')
    expect(chaveDaTela(campanha('ajustes', 'conta'), 'MESTRE')).toBe('config:3')
    expect(chaveDaTela({ tela: 'configuracoes', sub: 'conta' }, null)).toBe('config')
  })
})

describe('comparaRotas', () => {
  const abas = abasDaCampanha('MESTRE', Vm)

  it('sem tela anterior não anima', () => {
    expect(comparaRotas(null, campanha('home'), abas)).toEqual({ tipo: 'nenhuma' })
  })

  it('abrir e voltar vão para dentro e para fora', () => {
    expect(comparaRotas({ tela: 'campanhas' }, campanha('home'), abas)).toEqual({ tipo: 'dentro' })
    expect(comparaRotas(campanha('sessoes'), campanha('sessao', 's1'), abas)).toEqual({ tipo: 'dentro' })
    expect(comparaRotas(campanha('sessao', 's1'), campanha('sessoes'), abas)).toEqual({ tipo: 'fora' })
  })

  it('trocar de aba vai para o lado da aba', () => {
    expect(comparaRotas(campanha('home'), campanha('elenco'), abas)).toEqual({ tipo: 'lado', sinal: 1 })
    expect(comparaRotas(campanha('elenco'), campanha('home'), abas)).toEqual({ tipo: 'lado', sinal: -1 })
  })

  it('Configurações entram pela direita e saem pela esquerda', () => {
    expect(comparaRotas(campanha('home'), campanha('ajustes'), abas)).toEqual({ tipo: 'lado', sinal: 1 })
    expect(comparaRotas({ tela: 'configuracoes', sub: '' }, { tela: 'campanhas' }, abas)).toEqual({
      tipo: 'lado',
      sinal: -1,
    })
  })

  it('a mesma aba com outra sub não anima', () => {
    expect(comparaRotas(campanha('elenco', 'npcs'), campanha('elenco', 'locais'), abas)).toEqual({ tipo: 'nenhuma' })
  })
})
