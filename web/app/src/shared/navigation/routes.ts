import type { Papel } from '@/shared/state/app-store'
import type { Vocab } from '@/shared/lib/vocab'

export type View = 'home' | 'sessoes' | 'sessao' | 'elenco' | 'biblioteca' | 'mesa' | 'mapa' | 'ajustes'

export type Rota =
  | { tela: 'campanhas'; sub?: string }
  | { tela: 'configuracoes'; sub: string }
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
}

const TELA_DO_NOME: Record<string, View> = Object.fromEntries(Object.entries(NOME_TELA).map(([v, n]) => [n, v as View]))

export const TELAS_DO_JOGADOR: ReadonlySet<View> = new Set(['mesa', 'mapa', 'ajustes'])

export function nomeDaTela(r: Rota): string {
  if (r.tela === 'campanhas') return r.sub === 'descobrir' ? 'descobrir' : 'campanhas'
  if (r.tela === 'configuracoes') return 'configuracoes'
  return NOME_TELA[r.view]
}

function parte(x: string): string {
  try {
    return decodeURIComponent(x)
  } catch {
    return x
  }
}

export function lerRota(hash: string): Rota | null {
  const p = hash.replace(/^#\/?/, '').split('/').map(parte)
  if (p[0] === 'campanhas')
    return p[1] === 'descobrir' ? { tela: 'campanhas', sub: 'descobrir' } : { tela: 'campanhas' }
  if (p[0] === 'configuracoes') return { tela: 'configuracoes', sub: p[1] ?? '' }
  if (p[0] !== 'c' || !p[1]) return null
  const cid = Number(p[1])
  if (!Number.isFinite(cid)) return null
  return { tela: 'campanha', cid, view: TELA_DO_NOME[p[2] ?? ''] ?? 'home', sub: p[3] ?? '', extra: p[4] ?? '' }
}

export function formatarRota(r: Rota): string {
  if (r.tela === 'campanhas') return '#/campanhas' + (r.sub === 'descobrir' ? '/descobrir' : '')
  if (r.tela === 'configuracoes') return '#/configuracoes' + (r.sub ? '/' + encodeURIComponent(r.sub) : '')
  const base = '#/c/' + r.cid + '/' + NOME_TELA[r.view]
  if (!r.sub) return base
  const extra = r.extra ? '/' + encodeURIComponent(r.extra) : ''
  return base + '/' + encodeURIComponent(r.sub) + extra
}

export type Aba = { id: string; view: View; sub: string; rotulo: string; icone: string }

export function secoesDoJogador(Vm: Vocab): [string, string][] {
  return [
    ['resumos', 'Resumos'],
    ['ev', Vm('evidencias')],
    ['quem', 'Quem é quem'],
    ['regras', Vm('referencia')],
    ['fichas', Vm('fichas')],
    ['notas', 'Minhas anotações'],
    ['mural', 'Mural'],
    ['jogadores', Vm('jogadores')],
  ]
}

const ROTULO_CURTO: Record<string, string> = { notas: 'Anotações', regras: 'Consulta', quem: 'Quem é quem' }

export function abasDaCampanha(papel: Papel | null, Vm: Vocab): Aba[] {
  const mapa: Aba = { id: 'mapa', view: 'mapa', sub: '', rotulo: Vm('mapa'), icone: 'mapa' }
  if (papel !== 'MESTRE') {
    return secoesDoJogador(Vm)
      .map(([k, r]): Aba => ({ id: 'mesa:' + k, view: 'mesa', sub: k, rotulo: ROTULO_CURTO[k] ?? r, icone: k }))
      .concat(mapa)
  }
  return [
    { id: 'home', view: 'home', sub: '', rotulo: Vm('campanha'), icone: 'home' },
    { id: 'sessoes', view: 'sessoes', sub: '', rotulo: Vm('sessoes'), icone: 'sessoes' },
    { id: 'elenco', view: 'elenco', sub: '', rotulo: 'Elenco', icone: 'elenco' },
    { id: 'biblioteca', view: 'biblioteca', sub: '', rotulo: 'Biblioteca', icone: 'biblioteca' },
    { id: 'mesa', view: 'mesa', sub: '', rotulo: Vm('mesa'), icone: 'mesa' },
    mapa,
  ]
}

export function abaDaRota(r: Rota, abas: Aba[]): number {
  if (r.tela !== 'campanha') return -1
  const view = r.view === 'sessao' ? 'sessoes' : r.view
  const exata = abas.findIndex((a) => a.view === view && a.sub !== '' && a.sub === r.sub)
  return exata >= 0 ? exata : abas.findIndex((a) => a.view === view && a.sub === '')
}

function subEhAba(r: Rota, papel: Papel | null): boolean {
  return r.tela === 'campanha' && r.view === 'mesa' && papel !== 'MESTRE'
}

export function chaveDaTela(r: Rota, papel: Papel | null): string {
  if (r.tela === 'campanhas') return 'campanhas'
  if (r.tela === 'configuracoes') return 'config'
  if (r.view === 'ajustes') return 'config:' + r.cid
  const sub = r.view === 'sessao' || subEhAba(r, papel) ? ':' + r.sub : ''
  return r.cid + ':' + r.view + sub
}

function ehConfig(r: Rota): boolean {
  return r.tela === 'configuracoes' || (r.tela === 'campanha' && r.view === 'ajustes')
}

function profundidade(r: Rota): number {
  if (r.tela === 'campanhas') return 0
  if (r.tela === 'campanha' && r.view === 'sessao') return 2
  return 1
}

export function comparaRotas(a: Rota | null, b: Rota, abas: Aba[]): Direcao {
  if (!a) return { tipo: 'nenhuma' }
  if (ehConfig(a) !== ehConfig(b)) return { tipo: 'lado', sinal: ehConfig(b) ? 1 : -1 }
  if (a.tela === 'campanha' && b.tela === 'campanha' && a.cid === b.cid) {
    const pa = profundidade(a)
    const pb = profundidade(b)
    if (pa !== pb) return { tipo: pb > pa ? 'dentro' : 'fora' }
    const ia = abaDaRota(a, abas)
    const ib = abaDaRota(b, abas)
    if (ia !== ib && ia >= 0 && ib >= 0) return { tipo: 'lado', sinal: ib > ia ? 1 : -1 }
    return { tipo: 'nenhuma' }
  }
  const pa = profundidade(a)
  const pb = profundidade(b)
  if (pa === pb) return { tipo: 'nenhuma' }
  return { tipo: pb > pa ? 'dentro' : 'fora' }
}
