import { t } from '@/shared/i18n/i18n'
import { api } from '@/shared/lib/api'
import { lojaApp } from '@/shared/state/state'
import { criaLoja, gravarLocal, lerLocal, useLoja } from '@/shared/state/store'

export type Rolagem = {
  id: number
  autor: string
  minha?: boolean
  mestre?: boolean
  formula: string
  detalhe?: string | null
  valor: number
  lados?: number
  extremo: number
  rotulo?: string
  publica: boolean
  pedido?: boolean
  pedidoId?: number | null
  em?: number
}

export type PedidoRolagem = { formula?: string; lados?: number; rotulo?: string; pedidoId?: number | null }

type Estado = {
  cid: number | null
  hist: Rolagem[]
  ult: number
  pronto: boolean
  novas: number[]
  pub: boolean
  rolando: number[]
}

const MAX = 40
const ESPERA_MAXIMA = 15000

const lojaDados = criaLoja<Estado>({ cid: null, hist: [], ult: 0, pronto: false, novas: [], pub: true, rolando: [] })

export function useDados<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaDados, seletor)
}

export function useHistorico(): Rolagem[] {
  const hist = useDados((e) => e.hist)
  const rolando = useDados((e) => e.rolando)
  return rolando.length ? hist.filter((r) => !rolando.includes(r.id)) : hist
}

type Ouvinte = (r: Rolagem, avisa: boolean) => void

const ouvintes = new Set<Ouvinte>()

export function aoChegarRolagem(fn: Ouvinte): () => void {
  ouvintes.add(fn)
  return () => {
    ouvintes.delete(fn)
  }
}

export function zeraDados(cid: number | null): void {
  lojaDados.set({ cid, hist: [], ult: 0, pronto: false, novas: [], pub: lerLocal('grim_rolpub') !== '0', rolando: [] })
}

export function mudaPublica(pub: boolean): void {
  gravarLocal('grim_rolpub', pub ? '1' : '0')
  lojaDados.set({ pub })
}

export function extremoDe(r: Pick<Rolagem, 'extremo' | 'pedido'>): '' | 'crit' | 'falha' {
  if (r.pedido) return ''
  if (r.extremo > 0) return 'crit'
  return r.extremo < 0 ? 'falha' : ''
}

export async function puxaRolagens(avisa: boolean): Promise<void> {
  const cid = lojaApp.get().cid
  if (cid === null) return
  if (lojaDados.get().cid !== cid) zeraDados(cid)
  let l: Rolagem[]
  try {
    l = await api<Rolagem[]>('/api/c/' + cid + '/rolagens?desde=' + lojaDados.get().ult)
  } catch {
    return
  }
  const e = lojaDados.get()
  if (e.cid !== cid || lojaApp.get().cid !== cid) return
  if (!Array.isArray(l) || !l.length) {
    if (!e.pronto) lojaDados.set({ pronto: true })
    return
  }
  const novas = l.filter((r) => !e.hist.some((h) => h.id === r.id))
  const ult = l.reduce((m, r) => Math.max(m, r.id), e.ult)
  lojaDados.set({ hist: [...novas, ...e.hist].slice(0, MAX), ult, pronto: true, novas: novas.map((r) => r.id) })
  if (!e.pronto) return
  novas
    .slice()
    .reverse()
    .forEach((r) => {
      if (!r.minha) ouvintes.forEach((fn) => fn(r, avisa))
    })
}

function poeNoHist(r: Rolagem, segura = false): void {
  lojaDados.set((e) => ({
    hist: e.hist.some((h) => h.id === r.id) ? e.hist : [r, ...e.hist].slice(0, MAX),
    ult: Math.max(e.ult, r.id),
    novas: segura ? e.novas : [r.id],
    rolando: segura ? [...e.rolando, r.id] : e.rolando,
  }))
  if (segura) setTimeout(() => mostraNoHistorico(r), ESPERA_MAXIMA)
}

export function mostraNoHistorico(r: Pick<Rolagem, 'id'>): void {
  if (!lojaDados.get().rolando.includes(r.id)) return
  lojaDados.set((e) => ({ rolando: e.rolando.filter((id) => id !== r.id), novas: [r.id] }))
}

export async function rolar(c: PedidoRolagem): Promise<Rolagem> {
  const { cid, papel } = lojaApp.get()
  if (cid === null) throw new Error(t('Abra uma campanha para rolar.'))
  const r = await api<Rolagem>('/api/c/' + cid + '/rolagens', {
    method: 'POST',
    body: {
      formula: c.formula || null,
      lados: c.lados || null,
      publica: papel === 'MESTRE' ? lojaDados.get().pub : null,
      rotulo: c.rotulo ?? '',
      pedidoId: c.pedidoId ?? null,
    },
  })
  if (lojaDados.get().cid === cid) poeNoHist(r, true)
  return r
}

export async function pedeTeste(formula: string, rotulo: string): Promise<Rolagem> {
  const cid = lojaApp.get().cid
  if (cid === null) throw new Error(t('Abra uma campanha para pedir um teste.'))
  const r = await api<Rolagem>('/api/c/' + cid + '/rolagens/pedido', { method: 'POST', body: { formula, rotulo } })
  if (lojaDados.get().cid === cid) poeNoHist(r)
  return r
}

export function rolaLocal(lados: number): number {
  const a = new Uint32Array(1)
  crypto.getRandomValues(a)
  return 1 + ((a[0] ?? 0) % Math.max(1, lados))
}
