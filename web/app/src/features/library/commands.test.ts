import { beforeEach, describe, expect, it, vi } from 'vitest'
import { filtraComandos, type ContextoComando } from '@/shared/lib/commands'
import { criaVocab } from '@/shared/lib/vocab'
import { comandosDoGrimorio } from './commands'

const est = vi.hoisted(() => ({
  rota: { tela: 'campanhas' } as Record<string, unknown>,
  guia: null as unknown,
  tocando: '',
  navega: [] as unknown[],
  dados: [] as unknown[],
}))

vi.mock('@/shared/state/state', () => ({ vocabAgora: () => criaVocab(undefined) }))
vi.mock('@/shared/navigation/navigation', () => ({
  lojaNav: { get: () => ({ rota: est.rota }) },
  navega: (r: unknown) => est.navega.push(r),
}))
vi.mock('@/shared/state/guide', () => ({ lojaGuia: { get: () => ({ cid: 7, guia: est.guia }) } }))
vi.mock('@/features/cast/cast-state', () => ({
  EL: {
    personagens: { vocs: 'personagens' },
    npcs: { vocs: 'npcs' },
    locais: { vocs: 'locais' },
    pistas: { vocs: 'evidencias' },
  },
}))
vi.mock('@/features/dice/dice-window', () => ({
  abrirDados: (o: unknown) => est.dados.push(o),
  alternaPainelRolagens: vi.fn(),
  pedirTeste: vi.fn(),
}))
vi.mock('@/features/soundtrack/player', () => ({
  playerAgora: () => ({ nome: est.tocando, tocando: !!est.tocando }),
  alternaPausa: vi.fn(),
  parar: vi.fn(),
  tocarMundo: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/features/social/social-panel', () => ({ abrePainelSocial: vi.fn() }))
vi.mock('@/features/install/install', () => ({ rodandoInstalado: () => false }))

const MESTRE: ContextoComando = { cid: 7, mestre: true, admin: false }
const JOGADOR: ContextoComando = { cid: 7, mestre: false, admin: false }
const FORA: ContextoComando = { cid: null, mestre: false, admin: false }

const ids = (ctx: ContextoComando, q = '') => comandosDoGrimorio(ctx, q).map((c) => c.id)
const busca = (ctx: ContextoComando, q: string) => filtraComandos(comandosDoGrimorio(ctx, q), q)

beforeEach(() => {
  est.guia = {
    sessoes: [
      { id: 's1', numero: 1, titulo: 'A', status: 'encerrada' },
      { id: 's2', numero: 2, titulo: 'B', status: 'planejada' },
    ],
  }
  est.tocando = ''
  est.navega.length = 0
  est.dados.length = 0
})

describe('o que cada um vê', () => {
  it('o jogador não vê ação de mestre', () => {
    const l = ids(JOGADOR)
    expect(l).toContain('dado:d20')
    expect(l).not.toContain('sessao:nova')
    expect(l).not.toContain('mesa:liberar')
    expect(l).not.toContain('dado:pedir')
    expect(l).not.toContain('mapa:novo')
    expect(l).not.toContain('ajuste:vocab')
    expect(l).toContain('tela:personagem')
    expect(l).not.toContain('tela:biblioteca')
  })

  it('o mestre vê as ações dele e as abas dele', () => {
    const l = ids(MESTRE)
    for (const id of ['sessao:nova', 'sessao:vez', 'mesa:liberar', 'mapa:novo', 'tela:biblioteca', 'ajuste:vocab'])
      expect(l).toContain(id)
    expect(l).not.toContain('tela:personagem')
  })

  it('fora de uma campanha, sem dados nem abas', () => {
    const l = ids(FORA)
    expect(l).not.toContain('dado:d20')
    expect(l).not.toContain('tela:home')
    expect(l).toContain('ajuste:aparencia')
    expect(l).toContain('tela:descobrir')
    expect(l.some((id) => id.startsWith('admin:'))).toBe(false)
    expect(ids({ ...FORA, admin: true })).toContain('admin:contas')
  })
})

describe('procurar', () => {
  it('rolagem escrita vira ação no topo', () => {
    const [primeiro] = busca(JOGADOR, '2d6+3')
    expect(primeiro?.id).toBe('dado:f:2d6+3')
    primeiro?.faz()
    expect(est.dados).toEqual([{ formula: '2d6+3', auto: true }])
  })

  it('d20 abre o dado de 20', () => {
    const [primeiro] = busca(JOGADOR, 'd20')
    expect(primeiro?.id).toBe('dado:d20')
  })

  it('vocabulário leva às opções avançadas da campanha', () => {
    const c = busca(MESTRE, 'vocabulario')[0]
    expect(c?.id).toBe('ajuste:vocab')
    c?.faz()
    expect(est.navega[0]).toEqual({ tela: 'campanha', cid: 7, view: 'ajustes', sub: 'avancado', extra: '' })
  })

  it('fora de uma campanha, as configurações são as da pessoa', () => {
    const c = busca(FORA, 'imersao')[0]
    c?.faz()
    expect(est.navega[0]).toEqual({ tela: 'configuracoes', sub: 'movimento' })
  })

  it('a sessão da vez é a primeira que não acabou', () => {
    const c = busca(MESTRE, 'sessao da vez')[0]
    expect(c?.id).toBe('sessao:vez')
    c?.faz()
    expect(est.navega[0]).toMatchObject({ view: 'sessao', sub: 's2' })
  })

  it('a trilha tocando vira pausar', () => {
    est.tocando = 'Chuva'
    expect(ids(JOGADOR)).toContain('trilha:pausa')
    expect(ids(JOGADOR)).not.toContain('trilha:mundo')
  })

  it('sem busca, só sugestões', () => {
    const l = filtraComandos(comandosDoGrimorio(MESTRE, ''), '').map((c) => c.id)
    expect(l).toContain('dado:d20')
    expect(l).toContain('sessao:vez')
    expect(l).not.toContain('dado:d6')
  })
})
