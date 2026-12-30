import { t } from '@/shared/i18n/i18n'
import type { Papel } from '@/shared/state/app-store'
import type { Vocab } from '@/shared/lib/vocab'

export type View =
  | 'home'
  | 'sessoes'
  | 'sessao'
  | 'elenco'
  | 'biblioteca'
  | 'mesa'
  | 'mapa'
  | 'ajustes'
  | 'diario'
  | 'descobertas'
  | 'personagem'
  | 'consulta'

export type Rota =
  | { tela: 'campanhas'; sub?: string; id?: number }
  | { tela: 'configuracoes'; sub: string }
  | { tela: 'administracao'; sub: string }
  | { tela: 'campanha'; cid: number; view: View; sub: string; extra: string }

export type Direcao = { tipo: 'lado'; sinal: 1 | -1 } | { tipo: 'dentro' } | { tipo: 'fora' } | { tipo: 'nenhuma' }

const NOME_TELA: Record<View, string> = {
  home: 'campanha',
  sessoes: 'sessoes',
  sessao: 'sessao',
  elenco: 'elenco',
  biblioteca: 'biblioteca',
  mesa: 'mesa',
  mapa: 'mapa',
  ajustes: 'configuracoes',
  diario: 'diario',
  descobertas: 'descobertas',
  personagem: 'personagem',
  consulta: 'consulta',
}

const TELA_DO_NOME: Record<string, View> = Object.fromEntries(Object.entries(NOME_TELA).map(([v, n]) => [n, v as View]))

export type ViewDoJogador = 'diario' | 'descobertas' | 'personagem' | 'consulta'

export const TELAS_DO_JOGADOR: ReadonlySet<View> = new Set([
  'diario',
  'descobertas',
  'personagem',
  'consulta',
  'mapa',
  'ajustes',
])

const SECOES_POR_TELA: Record<ViewDoJogador, readonly string[]> = {
  diario: ['resumos', 'mural', 'jogadores'],
  descobertas: ['ev', 'quem'],
  personagem: ['fichas', 'notas'],
  consulta: ['regras'],
}

export function ehTelaDoJogador(v: View): v is ViewDoJogador {
  return v in SECOES_POR_TELA
}

export function telaDaSecao(sub: string): ViewDoJogador {
  for (const [v, l] of Object.entries(SECOES_POR_TELA)) if (l.includes(sub)) return v as ViewDoJogador
  return 'diario'
}

export function secaoDaTela(v: ViewDoJogador, sub: string): string {
  const l = SECOES_POR_TELA[v]
  return l.includes(sub) ? sub : (l[0] ?? '')
}

export function nomeDaTela(r: Rota): string {
  if (r.tela === 'campanhas') return r.sub === 'descobrir' ? 'descobrir' : 'campanhas'
  if (r.tela === 'configuracoes') return 'configuracoes'
  if (r.tela === 'administracao') return 'administracao'
  return NOME_TELA[r.view]
}

function parte(x: string): string {
  try {
    return decodeURIComponent(x)
  } catch {
    return x
  }
}

const SECOES_DO_SISTEMA: ReadonlySet<string> = new Set([
  'visao-geral',
  'contas',
  'campanhas',
  'modelos',
  'chamados',
  'integracoes',
  'uso',
  'bestiario',
])

const SECAO_DE_ANTES: Readonly<Record<string, string>> = {
  admin: 'visao-geral',
  campanha: 'geral',
  mesa: 'jogadores',
  vocab: 'avancado',
  busca: 'avancado',
  artigos: 'visao-geral',
  guias: 'tours',
}

export function ehSecaoDoSistema(sub: string): boolean {
  return SECOES_DO_SISTEMA.has(sub)
}

export function rotaDeConfiguracoes(cid: number | null, sub: string): Rota {
  if (cid !== null) return { tela: 'campanha', cid, view: 'ajustes', sub, extra: '' }
  return SECOES_DO_SISTEMA.has(sub) ? { tela: 'administracao', sub } : { tela: 'configuracoes', sub }
}

export function atualizaRota(r: Rota): Rota {
  if (r.tela === 'administracao') {
    const sub = SECAO_DE_ANTES[r.sub]
    return sub && SECOES_DO_SISTEMA.has(sub) ? { tela: 'administracao', sub } : r
  }
  if (r.tela === 'campanha' && r.view === 'ajustes') {
    const sub = r.sub === 'voce' ? '' : (SECAO_DE_ANTES[r.sub] ?? r.sub)
    return sub === r.sub ? r : { ...r, sub }
  }
  if (r.tela !== 'configuracoes') return r
  const sub = SECAO_DE_ANTES[r.sub] ?? r.sub
  if (SECOES_DO_SISTEMA.has(sub)) return { tela: 'administracao', sub }
  return sub === r.sub ? r : { ...r, sub }
}

function lerPartes(p: string[]): Rota | null {
  if (p[0] === 'campanhas') {
    if (p[1] !== 'descobrir') return { tela: 'campanhas' }
    const id = Number(p[2])
    return Number.isInteger(id) && id > 0
      ? { tela: 'campanhas', sub: 'descobrir', id }
      : { tela: 'campanhas', sub: 'descobrir' }
  }
  if (p[0] === 'administracao') return { tela: 'administracao', sub: p[1] ?? '' }
  if (p[0] === 'configuracoes')
    return p[1] === 'sistema' ? { tela: 'administracao', sub: p[2] ?? '' } : { tela: 'configuracoes', sub: p[1] ?? '' }
  if (p[0] !== 'c' || !p[1]) return null
  const cid = Number(p[1])
  if (!Number.isFinite(cid)) return null
  return { tela: 'campanha', cid, view: TELA_DO_NOME[p[2] ?? ''] ?? 'home', sub: p[3] ?? '', extra: p[4] ?? '' }
}

export function lerRota(hash: string): Rota | null {
  const r = lerPartes(hash.replace(/^#\/?/, '').split('/').map(parte))
  return r && atualizaRota(r)
}

export function formatarRota(r: Rota): string {
  if (r.tela === 'campanhas') {
    if (r.sub !== 'descobrir') return '#/campanhas'
    return '#/campanhas/descobrir' + (r.id ? '/' + r.id : '')
  }
  if (r.tela === 'configuracoes') return '#/configuracoes' + (r.sub ? '/' + encodeURIComponent(r.sub) : '')
  if (r.tela === 'administracao') return '#/administracao' + (r.sub ? '/' + encodeURIComponent(r.sub) : '')
  const base = '#/c/' + r.cid + '/' + NOME_TELA[r.view]
  if (!r.sub) return base
  const extra = r.extra ? '/' + encodeURIComponent(r.extra) : ''
  return base + '/' + encodeURIComponent(r.sub) + extra
}

export type Aba = { id: string; view: View; sub: string; rotulo: string; icone: string; curto?: string }

type RotaDaCampanha = Extract<Rota, { tela: 'campanha' }>

export function rotuloDaSecao(k: string, Vm: Vocab): string {
  const R: Record<string, string> = {
    resumos: t('Resumos'),
    mural: t('Mural'),
    jogadores: Vm('jogadores'),
    ev: Vm('evidencias'),
    quem: t('Quem é quem'),
    regras: Vm('referencia'),
    fichas: Vm('fichas'),
    notas: t('Minhas anotações'),
  }
  return R[k] ?? k
}

const VISAO_DO_MESTRE = ['resumos', 'ev', 'quem', 'regras', 'notas', 'mural', 'jogadores']

export function secoesDaVisao(Vm: Vocab): [string, string][] {
  return VISAO_DO_MESTRE.map((k) => [k, rotuloDaSecao(k, Vm)])
}

export function secoesDaTela(v: ViewDoJogador, Vm: Vocab): [string, string][] {
  return SECOES_POR_TELA[v].map((k) => [k, rotuloDaSecao(k, Vm)])
}

export function rotuloDaVisao(vmin: Vocab): string {
  const r = t('Visão dos {{jogadores}}', { jogadores: vmin('jogadores') })
  return r.charAt(0).toUpperCase() + r.slice(1)
}

export function semPartes(abas: Aba[], desligadas: readonly string[]): Aba[] {
  if (!desligadas.length) return abas
  return abas.filter((a) => !desligadas.includes(a.id === 'mesa' ? 'visao' : a.id))
}

export function abasDaCampanha(papel: Papel | null, Vm: Vocab, vmin: Vocab): Aba[] {
  const mapa: Aba = { id: 'mapa', view: 'mapa', sub: '', rotulo: Vm('mapa'), icone: 'mapa' }
  if (papel !== 'MESTRE') {
    return [
      { id: 'diario', view: 'diario', sub: '', rotulo: t('Diário'), icone: 'diario' },
      { id: 'descobertas', view: 'descobertas', sub: '', rotulo: t('Descobertas'), icone: 'descobertas' },
      { id: 'personagem', view: 'personagem', sub: '', rotulo: Vm('meuPersonagem'), icone: 'personagem' },
      mapa,
      { id: 'consulta', view: 'consulta', sub: '', rotulo: Vm('consulta'), icone: 'consulta' },
    ]
  }
  return [
    { id: 'home', view: 'home', sub: '', rotulo: Vm('campanha'), icone: 'home' },
    { id: 'sessoes', view: 'sessoes', sub: '', rotulo: Vm('sessoes'), icone: 'sessoes' },
    { id: 'elenco', view: 'elenco', sub: '', rotulo: t('Elenco'), icone: 'elenco' },
    { id: 'biblioteca', view: 'biblioteca', sub: '', rotulo: t('Biblioteca'), icone: 'biblioteca' },
    { id: 'mesa', view: 'mesa', sub: '', rotulo: rotuloDaVisao(vmin), curto: t('Visão'), icone: 'olho' },
    mapa,
  ]
}

const ORDEM_NO_CELULAR = ['diario', 'personagem', 'mapa', 'descobertas', 'consulta']

export function abasNoCelular(abas: Aba[], papel: Papel | null): Aba[] {
  if (papel === 'MESTRE') return abas
  const pos = (a: Aba) => {
    const i = ORDEM_NO_CELULAR.indexOf(a.id)
    return i < 0 ? ORDEM_NO_CELULAR.length : i
  }
  return [...abas].sort((a, b) => pos(a) - pos(b))
}

function rotaDoJogador(r: RotaDaCampanha): RotaDaCampanha {
  if (r.view === 'mesa') {
    const view = telaDaSecao(r.sub)
    const sub = secaoDaTela(view, r.sub)
    return { ...r, view, sub: sub === SECOES_POR_TELA[view][0] ? '' : sub, extra: '' }
  }
  if (!TELAS_DO_JOGADOR.has(r.view)) return { ...r, view: 'diario', sub: '', extra: '' }
  if (ehTelaDoJogador(r.view) && r.sub && !SECOES_POR_TELA[r.view].includes(r.sub)) return { ...r, sub: '', extra: '' }
  return r
}

function rotaDoMestre(r: RotaDaCampanha): RotaDaCampanha {
  const fichas: RotaDaCampanha = { ...r, view: 'elenco', sub: 'personagens', extra: '' }
  if (r.view === 'elenco' && (r.sub === 'fichas' || r.sub === 'npcs')) return fichas
  if (r.view === 'mesa' && r.sub === 'fichas') return fichas
  if (!ehTelaDoJogador(r.view)) return r
  const sub = secaoDaTela(r.view, r.sub)
  if (sub === 'fichas') return fichas
  return { ...r, view: 'mesa', sub, extra: '' }
}

export function normalizaRota(r: Rota, papel: Papel | null): Rota {
  if (r.tela !== 'campanha' || !papel) return r
  return papel === 'MESTRE' ? rotaDoMestre(r) : rotaDoJogador(r)
}

export function abaDaRota(r: Rota, abas: Aba[]): number {
  if (r.tela !== 'campanha') return -1
  const view = r.view === 'sessao' ? 'sessoes' : r.view
  const exata = abas.findIndex((a) => a.view === view && a.sub !== '' && a.sub === r.sub)
  return exata >= 0 ? exata : abas.findIndex((a) => a.view === view && a.sub === '')
}

export function chaveDaTela(r: Rota): string {
  if (r.tela === 'campanhas') return 'campanhas'
  if (r.tela === 'configuracoes' || r.tela === 'administracao') return 'config'
  if (r.view === 'ajustes') return 'config:' + r.cid
  const sub = r.view === 'sessao' ? ':' + r.sub : ''
  return r.cid + ':' + r.view + sub
}

function ehConfig(r: Rota): boolean {
  return r.tela === 'configuracoes' || r.tela === 'administracao' || (r.tela === 'campanha' && r.view === 'ajustes')
}

function profundidade(r: Rota): number {
  if (r.tela === 'campanhas') return 0
  if (r.tela === 'campanha' && r.view === 'sessao') return 2
  return 1
}

function porProfundidade(a: Rota, b: Rota): Direcao | null {
  const pa = profundidade(a)
  const pb = profundidade(b)
  if (pa === pb) return null
  return { tipo: pb > pa ? 'dentro' : 'fora' }
}

function entreAbas(a: Rota, b: Rota, abas: Aba[]): Direcao {
  const ia = abaDaRota(a, abas)
  const ib = abaDaRota(b, abas)
  if (ia !== ib && ia >= 0 && ib >= 0) return { tipo: 'lado', sinal: ib > ia ? 1 : -1 }
  return { tipo: 'nenhuma' }
}

export function comparaRotas(a: Rota | null, b: Rota, abas: Aba[]): Direcao {
  if (!a) return { tipo: 'nenhuma' }
  if (ehConfig(a) !== ehConfig(b)) return { tipo: 'lado', sinal: ehConfig(b) ? 1 : -1 }
  const fundo = porProfundidade(a, b)
  if (fundo) return fundo
  if (a.tela === 'campanha' && b.tela === 'campanha' && a.cid === b.cid) return entreAbas(a, b, abas)
  return { tipo: 'nenhuma' }
}
