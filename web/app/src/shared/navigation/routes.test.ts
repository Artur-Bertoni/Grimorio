import { describe, expect, it } from 'vitest'
import type { Vocab } from '@/shared/lib/vocab'
import {
  abaDaRota,
  abasDaCampanha,
  abasNoCelular,
  chaveDaTela,
  comparaRotas,
  ehSecaoDoSistema,
  formatarRota,
  lerRota,
  nomeDaTela,
  normalizaRota,
  rotaDeConfiguracoes,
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

describe('Configurações e Administração', () => {
  it('a Administração tem endereço próprio', () => {
    expect(lerRota('#/administracao/contas')).toEqual({ tela: 'administracao', sub: 'contas' })
    expect(lerRota('#/administracao')).toEqual({ tela: 'administracao', sub: '' })
    expect(formatarRota({ tela: 'administracao', sub: 'uso' })).toBe('#/administracao/uso')
    expect(nomeDaTela({ tela: 'administracao', sub: '' })).toBe('administracao')
  })

  it('os endereços antigos do Sistema levam à Administração', () => {
    expect(lerRota('#/configuracoes/sistema/modelos')).toEqual({ tela: 'administracao', sub: 'modelos' })
    expect(lerRota('#/configuracoes/admin')).toEqual({ tela: 'administracao', sub: 'visao-geral' })
    expect(lerRota('#/configuracoes/contas')).toEqual({ tela: 'administracao', sub: 'contas' })
    expect(lerRota('#/configuracoes/bestiario')).toEqual({ tela: 'administracao', sub: 'bestiario' })
    expect(lerRota('#/administracao/artigos')).toEqual({ tela: 'administracao', sub: 'visao-geral' })
    expect(lerRota('#/configuracoes/sistema/artigos')).toEqual({ tela: 'administracao', sub: 'visao-geral' })
  })

  it('dentro da campanha a Administração abre na mesma tela de Configurações', () => {
    expect(lerRota('#/c/1/configuracoes/uso')).toEqual({
      tela: 'campanha',
      cid: 1,
      view: 'ajustes',
      sub: 'uso',
      extra: '',
    })
    expect(lerRota('#/c/1/configuracoes/admin')).toMatchObject({ view: 'ajustes', sub: 'visao-geral' })
    expect(lerRota('#/c/1/configuracoes/voce')).toMatchObject({ view: 'ajustes', sub: '' })
    expect(chaveDaTela({ tela: 'administracao', sub: 'uso' })).toBe(chaveDaTela({ tela: 'configuracoes', sub: '' }))
  })

  it('cada seção ganha o endereço do lugar onde a pessoa está', () => {
    expect(rotaDeConfiguracoes(null, 'contas')).toEqual({ tela: 'administracao', sub: 'contas' })
    expect(rotaDeConfiguracoes(null, 'aparencia')).toEqual({ tela: 'configuracoes', sub: 'aparencia' })
    expect(rotaDeConfiguracoes(2, 'contas')).toEqual({
      tela: 'campanha',
      cid: 2,
      view: 'ajustes',
      sub: 'contas',
      extra: '',
    })
    expect(ehSecaoDoSistema('bestiario') && !ehSecaoDoSistema('conta')).toBe(true)
  })

  it('as seções antigas da campanha levam às novas', () => {
    expect(lerRota('#/c/1/configuracoes/campanha')).toMatchObject({ view: 'ajustes', sub: 'geral' })
    expect(lerRota('#/c/1/configuracoes/mesa')).toMatchObject({ view: 'ajustes', sub: 'jogadores' })
    expect(lerRota('#/c/1/configuracoes/vocab')).toMatchObject({ view: 'ajustes', sub: 'avancado' })
    expect(lerRota('#/c/1/configuracoes/busca')).toMatchObject({ view: 'ajustes', sub: 'avancado' })
    expect(lerRota('#/c/1/configuracoes/aparencia')).toMatchObject({ view: 'ajustes', sub: 'aparencia' })
    expect(lerRota('#/configuracoes/suporte')).toEqual({ tela: 'configuracoes', sub: 'suporte' })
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
  it('o mestre tem as seis abas e o jogador cinco', () => {
    const mestre = abasDaCampanha('MESTRE', Vm, Vm)
    expect(mestre.map((a) => a.id)).toEqual(['home', 'sessoes', 'elenco', 'biblioteca', 'mesa', 'mapa'])
    expect(mestre.find((a) => a.id === 'mesa')?.rotulo).toBe('Visão dos jogadores')
    expect(abasDaCampanha('JOGADOR', Vm, Vm).map((a) => a.id)).toEqual([
      'diario',
      'descobertas',
      'personagem',
      'mapa',
      'consulta',
    ])
  })

  it('no celular o jogador vê primeiro o diário, o personagem e o mapa', () => {
    const abas = abasNoCelular(abasDaCampanha('JOGADOR', Vm, Vm), 'JOGADOR')
    expect(abas.map((a) => a.id).slice(0, 3)).toEqual(['diario', 'personagem', 'mapa'])
    const mestre = abasDaCampanha('MESTRE', Vm, Vm)
    expect(abasNoCelular(mestre, 'MESTRE')).toEqual(mestre)
  })

  it('a sessão aberta acende a aba das sessões', () => {
    const abas = abasDaCampanha('MESTRE', Vm, Vm)
    expect(abaDaRota(campanha('sessao', 's1'), abas)).toBe(1)
    expect(abaDaRota({ tela: 'campanhas' }, abas)).toBe(-1)
  })

  it('a parte de uma tela do jogador acende a aba dela', () => {
    const abas = abasDaCampanha('JOGADOR', Vm, Vm)
    expect(abaDaRota(campanha('diario', 'mural'), abas)).toBe(0)
    expect(abaDaRota(campanha('personagem', 'notas'), abas)).toBe(2)
  })
})

describe('normalizaRota', () => {
  it('os endereços antigos da mesa levam o jogador às telas novas', () => {
    expect(normalizaRota(campanha('mesa', 'resumos'), 'JOGADOR')).toMatchObject({ view: 'diario', sub: '' })
    expect(normalizaRota(campanha('mesa', 'mural'), 'JOGADOR')).toMatchObject({ view: 'diario', sub: 'mural' })
    expect(normalizaRota(campanha('mesa', 'jogadores'), 'JOGADOR')).toMatchObject({ view: 'diario', sub: 'jogadores' })
    expect(normalizaRota(campanha('mesa', 'ev'), 'JOGADOR')).toMatchObject({ view: 'descobertas', sub: '' })
    expect(normalizaRota(campanha('mesa', 'quem'), 'JOGADOR')).toMatchObject({ view: 'descobertas', sub: 'quem' })
    expect(normalizaRota(campanha('mesa', 'fichas'), 'JOGADOR')).toMatchObject({ view: 'personagem', sub: '' })
    expect(normalizaRota(campanha('mesa', 'notas'), 'JOGADOR')).toMatchObject({ view: 'personagem', sub: 'notas' })
    expect(normalizaRota(campanha('mesa', 'regras'), 'JOGADOR')).toMatchObject({ view: 'consulta', sub: '' })
    expect(normalizaRota(campanha('mesa'), 'JOGADOR')).toMatchObject({ view: 'diario', sub: '' })
  })

  it('tela do mestre leva o jogador ao Diário', () => {
    expect(normalizaRota(campanha('elenco', 'npcs'), 'JOGADOR')).toMatchObject({ view: 'diario', sub: '' })
    expect(normalizaRota(campanha('mapa'), 'JOGADOR')).toMatchObject({ view: 'mapa' })
  })

  it('as fichas do mestre ficam no Elenco e as telas do jogador abrem a visão dos jogadores', () => {
    for (const r of [
      campanha('mesa', 'fichas'),
      campanha('personagem'),
      campanha('elenco', 'fichas'),
      campanha('elenco', 'npcs'),
    ])
      expect(normalizaRota(r, 'MESTRE')).toMatchObject({ view: 'elenco', sub: 'personagens' })
    expect(normalizaRota(campanha('descobertas', 'quem'), 'MESTRE')).toMatchObject({ view: 'mesa', sub: 'quem' })
    expect(normalizaRota(campanha('mesa', 'ev'), 'MESTRE')).toMatchObject({ view: 'mesa', sub: 'ev' })
  })
})

describe('chaveDaTela', () => {
  it('a sub-aba só refaz a entrada onde ela é uma tela', () => {
    expect(chaveDaTela(campanha('sessao', 's1'))).toBe('3:sessao:s1')
    expect(chaveDaTela(campanha('diario', 'mural'))).toBe('3:diario')
    expect(chaveDaTela(campanha('mesa', 'ev'))).toBe('3:mesa')
    expect(chaveDaTela(campanha('elenco', 'npcs'))).toBe('3:elenco')
    expect(chaveDaTela(campanha('ajustes', 'conta'))).toBe('config:3')
    expect(chaveDaTela({ tela: 'configuracoes', sub: 'conta' })).toBe('config')
  })
})

describe('comparaRotas', () => {
  const abas = abasDaCampanha('MESTRE', Vm, Vm)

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
