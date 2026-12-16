import { api } from './api'
import { campanhaAtual, lojaApp } from './state'
import { criaLoja, gravarLocal, lerLocal, useLoja } from './store'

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

type Estado = { cid: number | null; hist: Rolagem[]; ult: number; pronto: boolean; novas: number[]; pub: boolean }

const MAX = 40

export const lojaDados = criaLoja<Estado>({ cid: null, hist: [], ult: 0, pronto: false, novas: [], pub: true })

export function useDados<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaDados, seletor)
}

type Ouvinte = (r: Rolagem, avisa: boolean) => void

const ouvintes = new Set<Ouvinte>()

export function aoChegarRolagem(fn: Ouvinte): () => void {
  ouvintes.add(fn)
  return () => { ouvintes.delete(fn) }
}

export function zeraDados(cid: number | null): void {
  lojaDados.set({ cid, hist: [], ult: 0, pronto: false, novas: [], pub: lerLocal('grim_rolpub') !== '0' })
}

export function mudaPublica(pub: boolean): void {
  gravarLocal('grim_rolpub', pub ? '1' : '0')
  lojaDados.set({ pub })
}

export function rolagensAbertas(): boolean {
  return campanhaAtual()?.rolagensAbertas !== false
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
  novas.slice().reverse().forEach((r) => {
    if (!r.minha) ouvintes.forEach((fn) => fn(r, avisa))
  })
}

function poeNoHist(r: Rolagem): void {
  lojaDados.set((e) => ({
    hist: e.hist.some((h) => h.id === r.id) ? e.hist : [r, ...e.hist].slice(0, MAX),
    ult: Math.max(e.ult, r.id),
    novas: [r.id],
  }))
}

export async function rolar(c: PedidoRolagem): Promise<Rolagem> {
  const { cid, papel } = lojaApp.get()
  if (cid === null) throw new Error('Abra uma campanha para rolar.')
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
  if (lojaDados.get().cid === cid) poeNoHist(r)
  return r
}

export async function pedeTeste(formula: string, rotulo: string): Promise<Rolagem> {
  const cid = lojaApp.get().cid
  if (cid === null) throw new Error('Abra uma campanha para pedir um teste.')
  const r = await api<Rolagem>('/api/c/' + cid + '/rolagens/pedido', { method: 'POST', body: { formula, rotulo } })
  if (lojaDados.get().cid === cid) poeNoHist(r)
  return r
}

export function rolaLocal(lados: number): number {
  const a = new Uint32Array(1)
  crypto.getRandomValues(a)
  return 1 + ((a[0] ?? 0) % Math.max(1, lados))
}
