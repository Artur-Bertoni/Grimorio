import { t as traduz } from '@/shared/i18n/i18n'
import { abafaPaisagem, paraPaisagem, tocaPaisagem, volumeDaPaisagem } from '@/immersion/soundscape'
import { ehTema } from '@/immersion/registry'
import { aviso } from '@/shared/layers/layers'
import { somLigado } from '@/motion/sounds'
import { TEMAS } from '@/theme/themes'
import { carregaCatalogo, faixaPorNome, lojaBiblioteca } from '@/shared/state/catalog'
import { ouveATrilhaDaMesa } from '@/shared/state/live-status'
import { lojaApp } from '@/shared/state/state'
import { api } from '@/shared/lib/api'
import { criaLoja, gravarLocal, lerLocal, useLoja } from '@/shared/state/store'

/* ---------- ESTADO ---------- */

type Estado = {
  nome: string
  pedido: string
  tocando: boolean
  vol: number
  loop: boolean
  base: boolean
  daMesa: boolean
  paraMesa: boolean
}

const CHAVE_PARA_MESA = 'grim_trilha_mesa'

const lojaPlayer = criaLoja<Estado>({
  nome: '',
  pedido: '',
  tocando: false,
  vol: 0.8,
  loop: true,
  base: false,
  daMesa: false,
  paraMesa: lerLocal(CHAVE_PARA_MESA) !== '0',
})

export function usePlayer<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaPlayer, seletor)
}

export function playerAgora(): Readonly<Estado> {
  return lojaPlayer.get()
}

let atual: HTMLAudioElement | null = null
let faixaAtual: { id: number; cid: number } | null = null

export function audioAtual(): HTMLAudioElement | null {
  return atual
}

const FADE_TROCA = 1800
const FADE_PARA = 1200

function rampa(a: HTMLAudioElement, de: number, para: number, ms: number, fim?: () => void): void {
  const t0 = performance.now()
  const passo = (t: number) => {
    const k = Math.min(1, (t - t0) / ms)
    a.volume = Math.max(0, Math.min(1, de + (para - de) * k))
    if (k < 1) requestAnimationFrame(passo)
    else fim?.()
  }
  requestAnimationFrame(passo)
}

function solta(a: HTMLAudioElement, ms: number): void {
  rampa(a, a.volume, 0, ms, () => {
    try {
      a.pause()
    } catch {
      return
    }
  })
}

function sincroniza(): void {
  lojaPlayer.set({ tocando: !!atual && !atual.paused })
  anuncia()
}

function novoAudio(url: string, loop: boolean): HTMLAudioElement {
  const a = new Audio(url)
  a.loop = loop
  a.volume = 0
  a.addEventListener('ended', () => {
    if (atual !== a) return
    atual = null
    lojaPlayer.set({ nome: '', pedido: '', tocando: false, daMesa: false })
    anuncia()
    voltaAoMundo()
  })
  a.addEventListener('play', () => {
    if (atual === a) sincroniza()
  })
  a.addEventListener('pause', () => {
    if (atual === a) sincroniza()
  })
  a.addEventListener('seeked', () => {
    if (atual === a) anuncia()
  })
  return a
}

function assume(a: HTMLAudioElement): void {
  const antigo = atual
  if (antigo) solta(antigo, FADE_TROCA)
  if (lojaPlayer.get().base) paraPaisagem(FADE_TROCA)
  rampa(a, 0, lojaPlayer.get().vol, FADE_TROCA)
  atual = a
}

/* ---------- TOCAR ---------- */

export async function tocar(nome: string): Promise<void> {
  const cid = lojaApp.get().cid
  if (cid !== null) await carregaCatalogo(cid)
  const f = faixaPorNome(nome)
  if (!f) {
    if (lojaBiblioteca.get().ok) aviso(traduz('Faixa não encontrada: {{nome}}', { nome }), 'aviso')
    else {
      import('./soundtrack').then((m) => m.abrirTrilha()).catch(() => undefined)
      aviso(traduz('Nenhuma trilha enviada ainda'), 'aviso')
    }
    return
  }
  const a = novoAudio(f.url, lojaPlayer.get().loop)
  try {
    await a.play()
  } catch {
    aviso(traduz('Não consegui tocar essa faixa'), 'erro')
    return
  }
  assume(a)
  faixaAtual = cid === null ? null : { id: f.id, cid }
  lojaPlayer.set({ nome: f.nome, pedido: nome, tocando: true, base: false, daMesa: false })
  anuncia()
}

export function parar(): void {
  if (lojaPlayer.get().base) {
    gravarLocal(CHAVE_MUNDO, '0')
    paraPaisagem()
    lojaPlayer.set({ nome: '', pedido: '', tocando: false, base: false })
    return
  }
  if (!atual) return
  const a = atual
  if (lojaPlayer.get().daMesa) mesaCalada = urlDaMesa
  atual = null
  solta(a, FADE_PARA)
  lojaPlayer.set({ nome: '', pedido: '', tocando: false, daMesa: false })
  anuncia()
  voltaAoMundo()
}

export function alternaPausa(): void {
  if (lojaPlayer.get().base) {
    if (lojaPlayer.get().tocando) pausaMundo()
    else tocarMundo().catch(() => undefined)
    return
  }
  if (!atual) return
  if (lojaPlayer.get().daMesa) {
    if (atual.paused) {
      mesaCalada = ''
      ouveAMesa()
    } else {
      mesaCalada = urlDaMesa
      atual.pause()
    }
    return
  }
  if (atual.paused) atual.play().catch(() => undefined)
  else atual.pause()
}

export function mudaVolume(v: number): void {
  const vol = Math.max(0, Math.min(1, v))
  if (atual) atual.volume = vol
  volumeDaPaisagem(vol)
  lojaPlayer.set({ vol })
}

export function alternaLoop(): boolean {
  const loop = !lojaPlayer.get().loop
  if (atual) atual.loop = loop
  lojaPlayer.set({ loop })
  anuncia()
  return loop
}

export function vaiPara(fracao: number): void {
  if (atual && Number.isFinite(atual.duration)) atual.currentTime = fracao * atual.duration
}

/* ---------- PARA A MESA ---------- */

let anuncio = 0

function souMestre(): boolean {
  return lojaApp.get().papel === 'MESTRE'
}

function anuncia(): void {
  if (!souMestre() || lojaPlayer.get().daMesa) return
  globalThis.clearTimeout(anuncio)
  anuncio = globalThis.setTimeout(enviaAnuncio, 150)
}

function enviaAnuncio(): void {
  const f = faixaAtual
  if (!f || !souMestre() || !lojaPlayer.get().paraMesa) return
  const a = atual
  const p = lojaPlayer.get()
  const vale = !!a && !p.base && !p.daMesa
  const corpo = vale && a ? { id: f.id, tocando: !a.paused, pos: a.currentTime, repete: a.loop } : { id: null }
  if (!vale) faixaAtual = null
  api('/api/c/' + f.cid + '/trilha', { method: 'PUT', body: corpo }).catch(() => undefined)
}

export function alternaParaMesa(): boolean {
  const paraMesa = !lojaPlayer.get().paraMesa
  gravarLocal(CHAVE_PARA_MESA, paraMesa ? '1' : '0')
  lojaPlayer.set({ paraMesa })
  const cid = lojaApp.get().cid
  if (!paraMesa && cid !== null)
    api('/api/c/' + cid + '/trilha', { method: 'PUT', body: { id: null } }).catch(() => undefined)
  if (paraMesa && atual && !lojaPlayer.get().base && cid !== null) {
    const f = faixaPorNome(lojaPlayer.get().pedido)
    if (f) faixaAtual = { id: f.id, cid }
  }
  anuncia()
  return paraMesa
}

/* ---------- OUVIR A MESA ---------- */

type DaMesa = { nome?: string; url?: string; tocando?: boolean; pos?: number; repete?: boolean }

let urlDaMesa = ''
let mesaCalada = ''
let pedidoDaMesa = 0
let carregando: HTMLAudioElement | null = null
let ultimo: { e: DaMesa; em: number } = { e: {}, em: 0 }

function posicaoNaFaixa(duracao: number): number | null {
  const { e, em } = ultimo
  const pos = (e.pos ?? 0) + (e.tocando ? (performance.now() - em) / 1000 : 0)
  if (!Number.isFinite(duracao) || duracao <= 0 || pos < duracao) return pos
  return e.repete ? pos % duracao : null
}

function largaDaMesa(): void {
  urlDaMesa = ''
  carregando = null
  if (!lojaPlayer.get().daMesa) return
  const a = atual
  atual = null
  if (a) solta(a, FADE_PARA)
  lojaPlayer.set({ nome: '', pedido: '', tocando: false, daMesa: false })
  voltaAoMundo()
}

function acerta(a: HTMLAudioElement): void {
  const { e } = ultimo
  a.loop = !!e.repete
  const alvo = posicaoNaFaixa(a.duration)
  if (alvo === null) {
    largaDaMesa()
    return
  }
  if (Math.abs(a.currentTime - alvo) > 1.5) a.currentTime = alvo
  if (!e.tocando || mesaCalada === urlDaMesa) {
    if (!a.paused) a.pause()
    return
  }
  if (a.paused) a.play().catch(() => quandoPuder(ouveAMesa))
}

function comecaDaMesa(url: string): void {
  const a = novoAudio(url, !!ultimo.e.repete)
  urlDaMesa = url
  carregando = a
  a.addEventListener(
    'loadedmetadata',
    () => {
      if (carregando !== a || urlDaMesa !== url) return
      carregando = null
      const alvo = posicaoNaFaixa(a.duration)
      if (alvo === null) return
      a.currentTime = alvo
      assume(a)
      lojaPlayer.set({ nome: ultimo.e.nome ?? '', pedido: '', tocando: false, base: false, daMesa: true })
      if (ultimo.e.tocando && somLigado()) a.play().catch(() => quandoPuder(ouveAMesa))
    },
    { once: true },
  )
  a.load()
}

function aplicaDaMesa(e: DaMesa): void {
  if (lojaApp.get().papel !== 'JOGADOR') return
  ultimo = { e, em: performance.now() }
  if (!e.url) {
    largaDaMesa()
    return
  }
  if (carregando && urlDaMesa === e.url) return
  const a = atual
  if (a && lojaPlayer.get().daMesa && urlDaMesa === e.url) {
    acerta(a)
    return
  }
  if (mesaCalada && mesaCalada !== e.url) mesaCalada = ''
  if (mesaCalada === e.url || !e.tocando) return
  comecaDaMesa(e.url)
}

function ouveAMesa(): void {
  const { cid, papel } = lojaApp.get()
  if (cid === null || papel !== 'JOGADOR') return
  const n = ++pedidoDaMesa
  api<DaMesa>('/api/c/' + cid + '/trilha')
    .then((e) => {
      if (n === pedidoDaMesa && lojaApp.get().cid === cid) aplicaDaMesa(e ?? {})
    })
    .catch(() => undefined)
}

ouveATrilhaDaMesa(ouveAMesa)

export function alternaRepetir(): void {
  aviso(alternaLoop() ? traduz('Repetir a faixa: ligado') : traduz('Repetir a faixa: desligado'))
}

/* ---------- ABAFAR NOS MOMENTOS ---------- */

let abafada = 0

export function abafaTrilha(ms: number): void {
  if (lojaPlayer.get().base && lojaPlayer.get().tocando) abafaPaisagem(ms, lojaPlayer.get().vol)
  const a = atual
  if (!a || a.paused || ms <= 0) return
  const id = ++abafada
  const cheio = lojaPlayer.get().vol
  rampa(a, a.volume, cheio * 0.35, 260, () => {
    setTimeout(() => {
      if (id === abafada && atual === a) rampa(a, a.volume, lojaPlayer.get().vol, 900)
    }, ms)
  })
}

/* ---------- TRILHA DO MUNDO ---------- */

const CHAVE_MUNDO = 'grim_trilha_base'
const NOME_DO_MUNDO = () => traduz('Trilha do mundo')

function temaVestido(): string {
  return document.documentElement.dataset.tema ?? ''
}

export function nomeDoMundo(tema = temaVestido()): string {
  const t = TEMAS[tema]?.nome
  return t ? NOME_DO_MUNDO() + ' · ' + t : NOME_DO_MUNDO()
}

function mundoQuerido(): boolean {
  return lerLocal(CHAVE_MUNDO) !== '0'
}

export async function tocarMundo(): Promise<void> {
  const tema = temaVestido()
  if (!ehTema(tema)) return
  gravarLocal(CHAVE_MUNDO, '1')
  if (atual) {
    const a = atual
    if (lojaPlayer.get().daMesa) mesaCalada = urlDaMesa
    atual = null
    solta(a, FADE_TROCA)
  }
  lojaPlayer.set({ nome: nomeDoMundo(tema), pedido: '', tocando: true, base: true, daMesa: false })
  anuncia()
  const ok = await tocaPaisagem(tema, lojaPlayer.get().vol)
  if (!ok && lojaPlayer.get().base) lojaPlayer.set({ tocando: false })
}

function pausaMundo(): void {
  gravarLocal(CHAVE_MUNDO, '0')
  paraPaisagem(600)
  lojaPlayer.set({ tocando: false })
}

function largaMundo(): void {
  if (!lojaPlayer.get().base) return
  paraPaisagem()
  lojaPlayer.set({ nome: '', pedido: '', tocando: false, base: false })
}

function voltaAoMundo(): void {
  if (lojaApp.get().cid === null || !mundoQuerido()) return
  tocarMundo().catch(() => undefined)
}

function quandoPuder(fn: () => void): void {
  if (navigator.userActivation?.hasBeenActive) {
    fn()
    return
  }
  const vai = () => {
    removeEventListener('pointerdown', vai, true)
    removeEventListener('keydown', vai, true)
    fn()
  }
  addEventListener('pointerdown', vai, true)
  addEventListener('keydown', vai, true)
}

function seguraNaCampanha(): void {
  const { cid } = lojaApp.get()
  if (cid === null) {
    largaMundo()
    return
  }
  const p = lojaPlayer.get()
  if (p.nome || !mundoQuerido() || !somLigado()) return
  quandoPuder(() => {
    const agora = lojaPlayer.get()
    if (lojaApp.get().cid !== null && !agora.nome && mundoQuerido()) tocarMundo().catch(() => undefined)
  })
}

let temaDoMundo = ''
let trocaDoTema = 0

function seguirOTema(): void {
  const tema = temaVestido()
  if (tema === temaDoMundo) return
  temaDoMundo = tema
  const p = lojaPlayer.get()
  if (!p.base) return
  lojaPlayer.set({ nome: nomeDoMundo(tema) })
  globalThis.clearTimeout(trocaDoTema)
  trocaDoTema = globalThis.setTimeout(() => {
    const agora = lojaPlayer.get()
    const vestido = temaVestido()
    if (agora.base && agora.tocando && ehTema(vestido)) tocaPaisagem(vestido, agora.vol).catch(() => undefined)
  }, 400)
}

export function iniciaTrilhaDoMundo(): void {
  temaDoMundo = temaVestido()
  let cid = lojaApp.get().cid
  lojaApp.assina(() => {
    const agora = lojaApp.get().cid
    if (agora === cid) return
    cid = agora
    mesaCalada = ''
    largaDaMesa()
    seguraNaCampanha()
  })
  new MutationObserver(seguirOTema).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-tema'],
  })
  seguraNaCampanha()
}
