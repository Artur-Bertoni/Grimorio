import { t } from '@/shared/i18n/i18n'
import { useMemo } from 'react'
import { api, ErroApi, mensagemDeErro } from '@/shared/lib/api'
import { carregaGuia, lojaGuia, soltaGuia } from './guide'
import { esperaAcordar } from './wakeup'
import { soltaCatalogo } from './catalog'
import { zeraPaginas } from './pages'
import { acertaIdioma } from './language'
import { aviso } from '@/shared/layers/layers'
import { gravarLocal, lerLocal, useLoja } from './store'
import { criaVocab } from '@/shared/lib/vocab'
import { lojaApp, useApp, type Campanha, type Mesa, type Sessao } from './app-store'

export { lojaApp, useApp } from './app-store'
export type { Campanha, Papel } from './app-store'

const aoSairDaCampanha: (() => void)[] = []

export function soltaAoSairDaCampanha(solta: () => void): void {
  aoSairDaCampanha.push(solta)
}

function soltaDaCampanha(): void {
  for (const solta of aoSairDaCampanha) solta()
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

/* ---------- QUEM ABRIU ---------- */

const VITRINE = '/campanhas'

export const naVitrine = (): boolean => location.pathname === VITRINE

export async function recarregaSessao(): Promise<Sessao> {
  const eu = await api<Sessao>('/api/sessao')
  lojaApp.set({ eu, campanhas: eu.campanhas ?? [] })
  return eu
}

type Partida = { convite: string | null; aviso: string }

export async function carregaSessao(): Promise<Partida> {
  try {
    const semConta = naVitrine() && !(await esperaAcordar(() => api<{ logado: boolean }>('/api/publico/sessao'))).logado
    if (semConta) {
      lojaApp.set({ fase: 'pronto', visitante: true })
      return { convite: null, aviso: '' }
    }
    await esperaAcordar(recarregaSessao)
    await acertaIdioma()
    if (naVitrine()) history.replaceState(history.state, '', '/' + location.hash)
    const convite = parametro('convite')
    if (convite) limpaParametros()
    lojaApp.set({ fase: 'pronto' })
    return { convite: convite || null, aviso: '' }
  } catch (e) {
    lojaApp.set({ fase: 'erro', erro: mensagemDeErro(e) })
    return { convite: null, aviso: '' }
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
  soltaDaCampanha()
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
  soltaDaCampanha()
  zeraPaginas()
  lojaApp.set({ cid: null, papel: null, mesa: null, mesaBruta: null })
  recarregaSessao().catch(() => undefined)
}

export async function recarregaCampanha(): Promise<void> {
  const { cid } = lojaApp.get()
  if (cid === null) return
  soltaGuia()
  soltaCatalogo()
  soltaDaCampanha()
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
    const r = await api<{ versao: number }>('/api/c/' + cid + '/mesa', {
      method: 'PUT',
      body: { json: JSON.stringify(mesaBruta), versao: versaoMesa },
    })
    versaoMesa = r.versao
    if (minha === geracaoMesa) mesaPendente = false
  } catch (e) {
    const corpo =
      e instanceof ErroApi && e.corpo && typeof e.corpo === 'object' ? (e.corpo as { versao?: unknown }) : {}
    if (e instanceof ErroApi && e.status === 409 && repetir && typeof corpo.versao === 'number') {
      versaoMesa = corpo.versao
      await enviaMesa(cid, false)
      return
    }
    mesaPendente = false
    aviso(t('Não consegui publicar para a mesa'), 'erro')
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
  esperaMesa = setTimeout(() => {
    enviaMesa(cid, true).catch(() => undefined)
  }, 500)
}

export function publicaCampanhaNaMesa(): void {
  const c = lojaGuia.get().guia?.campanha
  if (!c) return
  salvarMesa({
    titulo: c.titulo,
    sistema: c.sistema,
    vocab: c.vocab,
    referencia: c.referencia,
    sinonimos: c.sinonimos,
    canonicas: c.canonicas,
    categoriasBusca: c.categoriasBusca,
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
