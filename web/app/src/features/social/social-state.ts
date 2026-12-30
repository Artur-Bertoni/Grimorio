import { t } from '@/shared/i18n/i18n'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso } from '@/shared/layers/layers'
import { criaLoja, useLoja } from '@/shared/state/store'
import { recarregaSessao } from '@/shared/state/state'
import type { Pessoa } from '@/shared/ui/avatar'
import { som } from '@/motion/sounds'
import { pedeConferencia } from './achievement-notice'

/* ---------- TIPOS ---------- */

export type Amigo = Pessoa & { naoLidas: number; online: boolean }
export type ConviteNaConversa = {
  id: number
  nome?: string
  sistema?: string
  capa?: boolean
  tema?: string
  membro?: boolean
  fora?: boolean
}
export type Mensagem = {
  id: number
  de: number
  texto: string
  em: number
  lida: boolean
  editada?: boolean
  convite?: ConviteNaConversa
}
export type Conversa = {
  mensagens: Mensagem[]
  mais: boolean
  carregando: boolean
  erro: string
  podeEscrever?: boolean
}
export type Outra = Pessoa & { naoLidas: number; podeEscrever: boolean }
export type MensagemGrupo = { id: number; de: number; nome: string; texto: string; em: number; editada?: boolean }
export type ConversaGrupo = { mensagens: MensagemGrupo[]; mais: boolean; carregando: boolean; erro: string }
export type Grupo = {
  id: number
  nome: string
  foto: string | null
  dono: number
  membros: number
  naoLidas: number
  ultima: number
}

type Lista = {
  amigos: Amigo[]
  outras: Outra[]
  recebidos: (Pessoa & { nota?: string })[]
  enviados: Pessoa[]
  bloqueados: Pessoa[]
}

type Estado = Lista & {
  carregado: boolean
  erro: string
  conversas: Record<number, Conversa>
  aberta: number | null
  pendencias: number
  grupos: Grupo[]
  gruposCarregados: boolean
  conversasG: Record<number, ConversaGrupo>
  grupoAberto: number | null
  avulsa: Pessoa | null
}

export const lojaSocial = criaLoja<Estado>({
  carregado: false,
  erro: '',
  amigos: [],
  outras: [],
  recebidos: [],
  enviados: [],
  bloqueados: [],
  conversas: {},
  aberta: null,
  pendencias: 0,
  grupos: [],
  gruposCarregados: false,
  conversasG: {},
  grupoAberto: null,
  avulsa: null,
})

export function useSocial<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaSocial, seletor)
}

export const mensagensNovas = (n: number): string =>
  n === 1 ? t('1 mensagem nova') : t('{{n}} mensagens novas', { n })

export const quantasPessoas = (n: number): string => (n === 1 ? t('1 pessoa') : t('{{n}} pessoas', { n }))

export function rotuloDosAmigos(n: number): string {
  if (!n) return t('Amigos')
  return n === 1 ? t('Amigos, 1 novidade') : t('Amigos, {{n}} novidades', { n })
}

export function contaDoSino(e: Estado): number {
  return (
    e.recebidos.length +
    e.amigos.reduce((t, a) => t + a.naoLidas, 0) +
    e.outras.reduce((t, a) => t + a.naoLidas, 0) +
    e.grupos.reduce((t, g) => t + g.naoLidas, 0)
  )
}

/* ---------- AMIGOS ---------- */

export async function carregaAmigos(): Promise<void> {
  try {
    const l = await api<Lista>('/api/amigos')
    lojaSocial.set({ ...l, outras: l.outras ?? [], carregado: true, erro: '' })
  } catch (e) {
    lojaSocial.set({ erro: mensagemDeErro(e) })
  }
}

async function age(url: string, metodo: string, ok?: string, corpo?: unknown): Promise<boolean> {
  try {
    await api(url, { method: metodo, body: corpo })
    if (ok) aviso(ok, 'ok')
    await carregaAmigos()
    return true
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
    return false
  }
}

export async function pedeAmizade(alvo: { login?: string; id?: number; nota?: string }): Promise<boolean> {
  try {
    const r = await api<{ situacao: string }>('/api/amigos', { method: 'POST', body: alvo })
    aviso(r.situacao === 'amigo' ? t('Agora vocês são amigos') : t('Pedido de amizade enviado'), 'ok')
    await carregaAmigos()
    return true
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
    return false
  }
}

export const aceitaAmizade = (id: number) => age('/api/amigos/' + id + '/aceitar', 'POST', t('Agora vocês são amigos'))
export const desfazAmizade = (id: number, ok = '') => age('/api/amigos/' + id, 'DELETE', ok || undefined)
export const bloqueia = (id: number) => age('/api/amigos/' + id + '/bloquear', 'POST', t('Conta bloqueada'))
export const desbloqueia = (id: number) => age('/api/amigos/' + id + '/bloqueio', 'DELETE', t('Conta desbloqueada'))

/* ---------- CONVERSAS ---------- */

function mudaConversa(uid: number, fn: (c: Conversa) => Partial<Conversa>): void {
  lojaSocial.set((e) => {
    const atual = e.conversas[uid] ?? { mensagens: [], mais: false, carregando: false, erro: '' }
    return { conversas: { ...e.conversas, [uid]: { ...atual, ...fn(atual) } } }
  })
}

function zeraNaoLidas(uid: number): void {
  lojaSocial.set((e) => ({
    amigos: e.amigos.map((a) => (a.id === uid ? { ...a, naoLidas: 0 } : a)),
    outras: e.outras.map((a) => (a.id === uid ? { ...a, naoLidas: 0 } : a)),
  }))
}

export async function abreConversa(uid: number | null): Promise<void> {
  lojaSocial.set({ aberta: uid, grupoAberto: null })
  if (uid === null) return
  zeraNaoLidas(uid)
  mudaConversa(uid, () => ({ carregando: true, erro: '' }))
  try {
    const r = await api<{ mensagens: Mensagem[]; mais: boolean; podeEscrever?: boolean }>('/api/conversas/' + uid)
    mudaConversa(uid, () => ({
      mensagens: r.mensagens,
      mais: r.mais,
      carregando: false,
      podeEscrever: r.podeEscrever ?? true,
    }))
  } catch (e) {
    mudaConversa(uid, () => ({ carregando: false, erro: mensagemDeErro(e) }))
  }
}

export async function carregaAnteriores(uid: number): Promise<void> {
  const c = lojaSocial.get().conversas[uid]
  const primeira = c?.mensagens[0]
  if (!c || !primeira || c.carregando) return
  mudaConversa(uid, () => ({ carregando: true }))
  try {
    const r = await api<{ mensagens: Mensagem[]; mais: boolean }>('/api/conversas/' + uid + '?antes=' + primeira.id)
    mudaConversa(uid, (x) => ({ mensagens: [...r.mensagens, ...x.mensagens], mais: r.mais, carregando: false }))
  } catch (e) {
    mudaConversa(uid, () => ({ carregando: false, erro: mensagemDeErro(e) }))
  }
}

function poeMensagem(uid: number, m: Mensagem): void {
  mudaConversa(uid, (c) => (c.mensagens.some((x) => x.id === m.id) ? {} : { mensagens: [...c.mensagens, m] }))
}

function trocaMensagem(uid: number, m: Mensagem): void {
  mudaConversa(uid, (c) => ({ mensagens: c.mensagens.map((x) => (x.id === m.id ? { ...x, ...m } : x)) }))
}

export async function editaMensagem(uid: number, id: number, texto: string): Promise<boolean> {
  try {
    trocaMensagem(uid, await api<Mensagem>('/api/conversas/' + uid + '/' + id, { method: 'PUT', body: { texto } }))
    return true
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
    return false
  }
}

export async function enviaMensagem(uid: number, texto: string): Promise<boolean> {
  try {
    const m = await api<Mensagem>('/api/conversas/' + uid, { method: 'POST', body: { texto } })
    poeMensagem(uid, m)
    const e = lojaSocial.get()
    if (!e.amigos.some((a) => a.id === uid) && !e.outras.some((a) => a.id === uid))
      carregaAmigos().catch(() => undefined)
    return true
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
    return false
  }
}

/* ---------- GRUPOS ---------- */

export function urlDoGrupo(g: Pick<Grupo, 'id' | 'foto'>): string {
  return g.foto ? '/api/grupos/' + g.id + '/foto?v=' + encodeURIComponent(g.foto) : ''
}

export async function carregaGrupos(): Promise<void> {
  try {
    const grupos = await api<Grupo[]>('/api/grupos')
    lojaSocial.set((e) => ({
      grupos,
      gruposCarregados: true,
      grupoAberto: e.grupoAberto !== null && !grupos.some((g) => g.id === e.grupoAberto) ? null : e.grupoAberto,
    }))
  } catch (e) {
    lojaSocial.set({ erro: mensagemDeErro(e) })
  }
}

function mudaConversaG(gid: number, fn: (c: ConversaGrupo) => Partial<ConversaGrupo>): void {
  lojaSocial.set((e) => {
    const atual = e.conversasG[gid] ?? { mensagens: [], mais: false, carregando: false, erro: '' }
    return { conversasG: { ...e.conversasG, [gid]: { ...atual, ...fn(atual) } } }
  })
}

function zeraGrupo(gid: number): void {
  lojaSocial.set((e) => ({ grupos: e.grupos.map((g) => (g.id === gid ? { ...g, naoLidas: 0 } : g)) }))
}

export async function abreGrupo(gid: number | null): Promise<void> {
  lojaSocial.set({ grupoAberto: gid, aberta: null })
  if (gid === null) return
  zeraGrupo(gid)
  mudaConversaG(gid, () => ({ carregando: true, erro: '' }))
  try {
    const r = await api<{ mensagens: MensagemGrupo[]; mais: boolean }>('/api/grupos/' + gid + '/mensagens')
    mudaConversaG(gid, () => ({ mensagens: r.mensagens, mais: r.mais, carregando: false }))
  } catch (e) {
    mudaConversaG(gid, () => ({ carregando: false, erro: mensagemDeErro(e) }))
  }
}

export async function anterioresDoGrupo(gid: number): Promise<void> {
  const c = lojaSocial.get().conversasG[gid]
  const primeira = c?.mensagens[0]
  if (!c || !primeira || c.carregando) return
  mudaConversaG(gid, () => ({ carregando: true }))
  try {
    const r = await api<{ mensagens: MensagemGrupo[]; mais: boolean }>(
      '/api/grupos/' + gid + '/mensagens?antes=' + primeira.id,
    )
    mudaConversaG(gid, (x) => ({ mensagens: [...r.mensagens, ...x.mensagens], mais: r.mais, carregando: false }))
  } catch (e) {
    mudaConversaG(gid, () => ({ carregando: false, erro: mensagemDeErro(e) }))
  }
}

function poeNoGrupo(gid: number, m: MensagemGrupo): void {
  mudaConversaG(gid, (c) => (c.mensagens.some((x) => x.id === m.id) ? {} : { mensagens: [...c.mensagens, m] }))
}

function trocaNoGrupo(gid: number, m: MensagemGrupo): void {
  mudaConversaG(gid, (c) => ({ mensagens: c.mensagens.map((x) => (x.id === m.id ? { ...x, ...m } : x)) }))
}

export async function editaNoGrupo(gid: number, id: number, texto: string): Promise<boolean> {
  try {
    trocaNoGrupo(
      gid,
      await api<MensagemGrupo>('/api/grupos/' + gid + '/mensagens/' + id, { method: 'PUT', body: { texto } }),
    )
    return true
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
    return false
  }
}

export async function enviaNoGrupo(gid: number, texto: string): Promise<boolean> {
  try {
    const m = await api<MensagemGrupo>('/api/grupos/' + gid + '/mensagens', { method: 'POST', body: { texto } })
    poeNoGrupo(gid, m)
    return true
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
    return false
  }
}

function recebeuNoGrupo(gid: number, m: MensagemGrupo, eu: number): void {
  const e = lojaSocial.get()
  if (e.conversasG[gid]) poeNoGrupo(gid, m)
  if (!e.grupos.some((g) => g.id === gid)) {
    carregaGrupos().catch(() => undefined)
    return
  }
  lojaSocial.set((x) => ({ grupos: x.grupos.map((g) => (g.id === gid ? { ...g, ultima: m.em } : g)) }))
  if (m.de === eu) return
  if (e.grupoAberto === gid && !document.hidden) {
    api('/api/grupos/' + gid + '/lida', { method: 'POST' }).catch(() => undefined)
  } else {
    lojaSocial.set((x) => ({ grupos: x.grupos.map((g) => (g.id === gid ? { ...g, naoLidas: g.naoLidas + 1 } : g)) }))
    som('mensagem')
  }
}

/* ---------- AVISOS DA CONTA ---------- */

type EventoConta = {
  tipo?: string
  com?: number
  grupo?: number
  msg?: Mensagem & MensagemGrupo
  campanhaId?: number
  aceito?: boolean
}

const aoMudarPendencias: (() => void)[] = []

export function ouvePendencias(fn: () => void): () => void {
  aoMudarPendencias.push(fn)
  return () => {
    const i = aoMudarPendencias.indexOf(fn)
    if (i >= 0) aoMudarPendencias.splice(i, 1)
  }
}

const aoMudarAgenda: (() => void)[] = []

export function ouveAgendaDaConta(fn: () => void): () => void {
  aoMudarAgenda.push(fn)
  return () => {
    const i = aoMudarAgenda.indexOf(fn)
    if (i >= 0) aoMudarAgenda.splice(i, 1)
  }
}

function avisaPendencias(): void {
  lojaSocial.set((e) => ({ pendencias: e.pendencias + 1 }))
  for (const fn of aoMudarPendencias) fn()
}

const SINAIS: Record<string, () => void> = {
  amizade: () => {
    carregaAmigos().catch(() => undefined)
    avisaPendencias()
    pedeConferencia()
  },
  conquista: () => pedeConferencia(),
  pedido: () => avisaPendencias(),
  decidido: () => {
    recarregaSessao().catch(() => undefined)
    avisaPendencias()
  },
  grupo: () => {
    carregaGrupos().catch(() => undefined)
  },
  sessao: () => {
    for (const fn of aoMudarAgenda) fn()
  },
  bloqueio: () => {
    recarregaSessao().catch(() => undefined)
  },
}

function recebeu(d: EventoConta, eu: number): void {
  const sinal = d.tipo ? SINAIS[d.tipo] : undefined
  if (sinal) sinal()
  else if (d.com !== undefined) recebeuDaConversa(d, d.com, eu)
  else if (d.grupo !== undefined) recebeuDoGrupo(d, d.grupo, eu)
}

function recebeuDaConversa(d: EventoConta, com: number, eu: number): void {
  if (d.tipo === 'lidas') zeraNaoLidas(com)
  else if (d.msg && d.tipo === 'mensagem') recebeuDoAmigo(com, d.msg, eu)
  else if (d.msg && d.tipo === 'mensagem-editada') trocaMensagem(com, d.msg)
}

function recebeuDoGrupo(d: EventoConta, grupo: number, eu: number): void {
  if (d.msg && d.tipo === 'mensagem-grupo') recebeuNoGrupo(grupo, d.msg, eu)
  else if (d.msg && d.tipo === 'mensagem-grupo-editada') trocaNoGrupo(grupo, d.msg)
}

function recebeuDoAmigo(com: number, m: Mensagem, eu: number): void {
  if (lojaSocial.get().conversas[com]) poeMensagem(com, m)
  if (m.de === eu) return
  if (lojaSocial.get().aberta === com && !document.hidden) {
    api('/api/conversas/' + com + '/lida', { method: 'POST' }).catch(() => undefined)
  } else {
    const e = lojaSocial.get()
    if (!e.amigos.some((a) => a.id === com) && !e.outras.some((a) => a.id === com))
      carregaAmigos().catch(() => undefined)
    lojaSocial.set((x) => ({
      amigos: x.amigos.map((a) => (a.id === com ? { ...a, naoLidas: a.naoLidas + 1 } : a)),
      outras: x.outras.map((a) => (a.id === com ? { ...a, naoLidas: a.naoLidas + 1 } : a)),
    }))
    som('mensagem')
  }
}

let fonte: EventSource | null = null
let religa = 0

export function ligaConta(eu: number): () => void {
  let fim = false
  const abre = () => {
    if (fim || typeof EventSource === 'undefined') return
    const es = new EventSource('/api/eu/eventos')
    fonte = es
    es.addEventListener('conta', (ev) => {
      religa = 0
      try {
        recebeu(JSON.parse((ev as MessageEvent<string>).data) as EventoConta, eu)
      } catch {
        /* evento ilegível */
      }
    })
    es.onerror = () => {
      if (es.readyState !== EventSource.CLOSED) return
      es.close()
      if (fonte === es) fonte = null
      religa = Math.min(religa + 1, 6)
      setTimeout(abre, religa * 15000)
    }
  }
  carregaAmigos().catch(() => undefined)
  carregaGrupos().catch(() => undefined)
  abre()
  return () => {
    fim = true
    fonte?.close()
    fonte = null
    lojaSocial.set({
      carregado: false,
      amigos: [],
      recebidos: [],
      enviados: [],
      bloqueados: [],
      conversas: {},
      aberta: null,
      grupos: [],
      gruposCarregados: false,
      conversasG: {},
      grupoAberto: null,
    })
  }
}
