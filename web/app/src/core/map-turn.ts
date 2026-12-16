import { api } from './api'
import type { EntradaIni, Ini } from './session'
import { lojaApp } from './state'

type Token = { id: number; tipo?: string; dados?: { elencoId?: string | number } }
type Mapa = { id: number; ativo?: boolean }

let cache: { cid: number; em: number; tokens: Token[] } | null = null
let pendente = 0
let ultimo = ''

async function tokensAtivos(cid: number): Promise<Token[]> {
  if (cache?.cid === cid && Date.now() - cache.em < 15000) return cache.tokens
  const l = await api<Mapa[]>('/api/c/' + cid + '/mapas')
  const m = (l || []).find((x) => x.ativo)
  let tokens: Token[] = []
  if (m) {
    const r = await api<{ elementos?: Token[] }>('/api/c/' + cid + '/mapas/' + m.id)
    tokens = (r.elementos ?? []).filter((e) => e.tipo === 'TOKEN')
  }
  cache = { cid, em: Date.now(), tokens }
  return tokens
}

function tokenDe(x: EntradaIni | undefined, tokens: readonly Token[]): string {
  if (!x) return ''
  if (x.tokenId) return String(x.tokenId)
  if (!x.elencoId) return ''
  const t = tokens.find((e) => String(e.dados?.elencoId ?? '') === String(x.elencoId))
  return t ? String(t.id) : ''
}

async function envia(cid: number, ini: Ini, espelho: Record<string, unknown> | null): Promise<void> {
  const ordem = [...ini.lista].sort((a, b) => (Number(b.v) || 0) - (Number(a.v) || 0))
  const precisa = ini.lista.some((x) => !x.tokenId && x.elencoId)
  const tokens = precisa ? await tokensAtivos(cid).catch(() => []) : []
  const vez = ini.lista.find((x) => x.id === ini.vez) ?? ordem[0]
  const corpo = {
    ativo: ordem.length > 0,
    rodada: ini.rodada || 1,
    vez: tokenDe(vez, tokens),
    ids: ini.lista.map((x) => tokenDe(x, tokens)).filter(Boolean),
    ini: espelho,
  }
  const chave = JSON.stringify(corpo)
  if (chave === ultimo) return
  ultimo = chave
  await api('/api/c/' + cid + '/mapas/turno', { method: 'PUT', body: corpo })
}

export function sincronizaTurno(ini: Ini, espelho: Record<string, unknown> | null): void {
  const { cid, papel } = lojaApp.get()
  if (cid === null || papel !== 'MESTRE') return
  clearTimeout(pendente)
  pendente = window.setTimeout(() => { envia(cid, ini, espelho).catch(() => undefined) }, 300)
}

export function esqueceTokens(): void {
  cache = null
}
