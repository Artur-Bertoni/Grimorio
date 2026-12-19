import { useMemo } from 'react'
import { api, ErroApi, mensagemDeErro } from './api'
import { carregaGuia, lojaGuia, soltaGuia } from './guide'
import { esperaAcordar } from './wakeup'
import { soltaCatalogo } from './library'
import { zeraPaginas } from './pages'
import { soltaFichas } from './sheets'
import { aviso } from '../layers/layers'
import { criaLoja, gravarLocal, lerLocal, useLoja } from './store'
import { criaVocab } from './vocab'

export type Papel = 'MESTRE' | 'JOGADOR'

export type Campanha = {
  id: number
  nome: string
  sistema?: string | null
  papel: Papel
  arquivada?: boolean
  capa?: string | null
  sessao?: string | null
  rolagensAbertas?: boolean
}

export type Sessao = {
  id: number
  toursVistos?: string[]
  login: string
  nome?: string | null
  email?: string | null
  admin: boolean
  iaConfigurada?: boolean
  campanhas: Campanha[]
}

export type Mesa = {
  tema?: string
  titulo?: string
  vocab?: Record<string, string>
}

type Estado = {
  fase: 'carregando' | 'pronto' | 'erro'
  erro: string
  eu: Sessao | null
  campanhas: Campanha[]
  cid: number | null
  papel: Papel | null
  mesa: Mesa | null
  mesaBruta: Record<string, unknown> | null
}

export const lojaApp = criaLoja<Estado>({
  fase: 'carregando',
  erro: '',
  eu: null,
  campanhas: [],
  cid: null,
  papel: null,
  mesa: null,
  mesaBruta: null,
})

export function useApp<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaApp, seletor)
}

export function useVocab() {
  const daMesa = useApp((e) => e.mesa?.vocab)
  const doGuia = useLoja(lojaGuia, (e) => e.guia?.campanha.vocab)
  const vocab = doGuia ?? daMesa
  return useMemo(() => criaVocab(vocab), [vocab])
}

export function vocabAgora(): ReturnType<typeof criaVocab> {
  return criaVocab(lojaGuia.get().guia?.campanha.vocab ?? lojaApp.get().mesa?.vocab)
}

export function campanhaAtual(): Campanha | null {
  const { cid, campanhas } = lojaApp.get()
  return cid === null ? null : (campanhas.find((c) => c.id === cid) ?? null)
}

function parametro(nome: string): string {
  return new URLSearchParams(location.search).get(nome) ?? ''
}

function limpaParametros(): void {
  history.replaceState(history.state, '', location.pathname + location.hash)
}

export async function recarregaSessao(): Promise<Sessao> {
  const eu = await api<Sessao>('/api/sessao')
  lojaApp.set({ eu, campanhas: eu.campanhas ?? [] })
  return eu
}

export type Partida = { convidou: number | null; aviso: string }

export async function carregaSessao(): Promise<Partida> {
  try {
    await esperaAcordar(recarregaSessao)
    const convite = parametro('convite')
    if (!convite) {
      lojaApp.set({ fase: 'pronto' })
      return { convidou: null, aviso: '' }
    }
    limpaParametros()
    try {
      const c = await api<{ id: number; nome: string }>('/api/convites/' + encodeURIComponent(convite), { method: 'POST' })
      await recarregaSessao()
      lojaApp.set({ fase: 'pronto' })
      return { convidou: c.id, aviso: 'Você entrou em ' + c.nome }
    } catch (e) {
      lojaApp.set({ fase: 'pronto' })
      return { convidou: null, aviso: mensagemDeErro(e) || 'convite inválido' }
    }
  } catch (e) {
    lojaApp.set({ fase: 'erro', erro: mensagemDeErro(e) })
    return { convidou: null, aviso: '' }
  }
}

function leBruta(json: string | undefined): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(json ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function derivaMesa(m: Record<string, unknown>): Mesa {
  return {
    tema: typeof m.tema === 'string' ? m.tema : '',
    titulo: typeof m.titulo === 'string' ? m.titulo : '',
    vocab: m.vocab && typeof m.vocab === 'object' ? (m.vocab as Record<string, string>) : {},
  }
}

let versaoMesa = -1

export async function entraNaCampanha(cid: number): Promise<boolean> {
  const c = lojaApp.get().campanhas.find((x) => x.id === cid)
  if (!c) return false
  if (lojaApp.get().cid === cid) return true
  if (lojaApp.get().cid !== null) soltaGuia()
  soltaCatalogo()
  soltaFichas()
  zeraPaginas()
  versaoMesa = -1
  mesaPendente = false
  lojaApp.set({ cid, papel: c.papel, mesa: null, mesaBruta: null })
  if (c.papel === 'MESTRE') carregaGuia(cid, c).catch(() => undefined)
  try {
    const m = await api<{ versao: number; json: string }>('/api/c/' + cid + '/mesa')
    if (lojaApp.get().cid !== cid) return true
    versaoMesa = m.versao
    const bruta = leBruta(m.json)
    lojaApp.set({ mesaBruta: bruta, mesa: derivaMesa(bruta) })
  } catch {
    if (lojaApp.get().cid === cid) lojaApp.set({ mesaBruta: {}, mesa: {} })
  }
  return true
}

export function saiDaCampanha(): void {
  if (lojaApp.get().cid === null) return
  soltaGuia()
  soltaCatalogo()
  soltaFichas()
  zeraPaginas()
  lojaApp.set({ cid: null, papel: null, mesa: null, mesaBruta: null })
  recarregaSessao().catch(() => undefined)
}

export async function recarregaCampanha(): Promise<void> {
  const { cid } = lojaApp.get()
  if (cid === null) return
  soltaGuia()
  soltaCatalogo()
  soltaFichas()
  zeraPaginas()
  lojaApp.set({ cid: null, papel: null, mesa: null, mesaBruta: null })
  await entraNaCampanha(cid)
  recarregaSessao().catch(() => undefined)
}

/* ---------- MESA ---------- */

let esperaMesa: ReturnType<typeof setTimeout> | undefined
let mesaPendente = false
let geracaoMesa = 0

export async function puxaMesa(): Promise<boolean> {
  const cid = lojaApp.get().cid
  if (cid === null || mesaPendente) return false
  const r = await api<{ versao: number }>('/api/c/' + cid + '/mesa/versao')
  if (!r || r.versao === versaoMesa || lojaApp.get().cid !== cid || mesaPendente) return false
  const m = await api<{ versao: number; json: string }>('/api/c/' + cid + '/mesa')
  if (lojaApp.get().cid !== cid || mesaPendente) return false
  versaoMesa = m.versao
  const bruta = leBruta(m.json)
  lojaApp.set({ mesaBruta: bruta, mesa: derivaMesa(bruta) })
  return true
}

export function versaoDaMesa(): number {
  return versaoMesa
}

async function enviaMesa(cid: number, repetir: boolean): Promise<void> {
  const { cid: atual, mesaBruta } = lojaApp.get()
  if (atual !== cid || !mesaBruta) return
  const minha = geracaoMesa
  try {
    const r = await api<{ versao: number }>('/api/c/' + cid + '/mesa', { method: 'PUT', body: { json: JSON.stringify(mesaBruta), versao: versaoMesa } })
    versaoMesa = r.versao
    if (minha === geracaoMesa) mesaPendente = false
  } catch (e) {
    const corpo = e instanceof ErroApi && e.corpo && typeof e.corpo === 'object' ? (e.corpo as { versao?: unknown }) : {}
    if (e instanceof ErroApi && e.status === 409 && repetir && typeof corpo.versao === 'number') {
      versaoMesa = corpo.versao
      await enviaMesa(cid, false)
      return
    }
    mesaPendente = false
    aviso('Não consegui publicar para a mesa', 'erro')
  }
}

export function salvarMesa(mudancas: Record<string, unknown>): void {
  const { mesaBruta } = lojaApp.get()
  if (mesaBruta) trocaMesa({ ...mesaBruta, ...mudancas })
}

export function trocaMesa(bruta: Record<string, unknown>): void {
  const { cid, papel, mesaBruta } = lojaApp.get()
  if (cid === null || papel !== 'MESTRE' || !mesaBruta) return
  const nova = { ...bruta, at: Date.now() }
  lojaApp.set({ mesaBruta: nova, mesa: derivaMesa(nova) })
  mesaPendente = true
  geracaoMesa += 1
  clearTimeout(esperaMesa)
  esperaMesa = setTimeout(() => { enviaMesa(cid, true).catch(() => undefined) }, 500)
}

export function publicaCampanhaNaMesa(): void {
  const c = lojaGuia.get().guia?.campanha
  if (!c) return
  salvarMesa({
    titulo: c.titulo, sistema: c.sistema, vocab: c.vocab, referencia: c.referencia,
    sinonimos: c.sinonimos, canonicas: c.canonicas, categoriasBusca: c.categoriasBusca,
  })
}

/* ---------- TOURS ---------- */

export function tourVisto(k: string): boolean {
  const eu = lojaApp.get().eu
  if (eu?.toursVistos?.includes(k)) return true
  return lerLocal('grim_tour_' + k + '_' + (eu?.id ?? '0')) === '1'
}

export function marcaTourVisto(k: string): void {
  const eu = lojaApp.get().eu
  gravarLocal('grim_tour_' + k + '_' + (eu?.id ?? '0'), '1')
  if (!eu || eu.toursVistos?.includes(k)) return
  lojaApp.set({ eu: { ...eu, toursVistos: [...(eu.toursVistos ?? []), k] } })
  api('/api/perfil', { method: 'PUT', body: { tourVisto: k } }).catch(() => undefined)
}
