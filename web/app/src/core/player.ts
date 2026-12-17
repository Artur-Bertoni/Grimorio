import { abafaPaisagem, paraPaisagem, tocaPaisagem, volumeDaPaisagem } from '../immersion/soundscape'
import { ehTema } from '../immersion/registry'
import { aviso } from '../layers/layers'
import { somLigado } from '../motion/sounds'
import { TEMAS } from '../theme/themes'
import { carregaCatalogo, faixaPorNome, lojaBiblioteca } from './library'
import { lojaApp } from './state'
import { criaLoja, gravarLocal, lerLocal, useLoja } from './store'

/* ---------- ESTADO ---------- */

type Estado = { nome: string; pedido: string; tocando: boolean; vol: number; loop: boolean; base: boolean }

export const lojaPlayer = criaLoja<Estado>({ nome: '', pedido: '', tocando: false, vol: 0.8, loop: true, base: false })

export function usePlayer<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaPlayer, seletor)
}

let atual: HTMLAudioElement | null = null

export function audioAtual(): HTMLAudioElement | null {
  return atual
}

export const FADE_TROCA = 1800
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
}

/* ---------- TOCAR ---------- */

export async function tocar(nome: string): Promise<void> {
  const cid = lojaApp.get().cid
  if (cid !== null) await carregaCatalogo(cid)
  const f = faixaPorNome(nome)
  if (!f) {
    if (lojaBiblioteca.get().ok) aviso('Faixa não encontrada: ' + nome, 'aviso')
    else {
      import('../layers/soundtrack').then((m) => m.abrirTrilha()).catch(() => undefined)
      aviso('Nenhuma trilha enviada ainda', 'aviso')
    }
    return
  }
  const { loop, vol } = lojaPlayer.get()
  const a = new Audio(f.url)
  a.loop = loop
  a.volume = 0
  a.addEventListener('ended', () => {
    if (atual !== a) return
    atual = null
    lojaPlayer.set({ nome: '', pedido: '', tocando: false })
    voltaAoMundo()
  })
  a.addEventListener('play', () => { if (atual === a) sincroniza() })
  a.addEventListener('pause', () => { if (atual === a) sincroniza() })
  try {
    await a.play()
  } catch {
    aviso('Não consegui tocar essa faixa', 'erro')
    return
  }
  const antigo = atual
  if (antigo) solta(antigo, FADE_TROCA)
  if (lojaPlayer.get().base) paraPaisagem(FADE_TROCA)
  rampa(a, 0, vol, FADE_TROCA)
  atual = a
  lojaPlayer.set({ nome: f.nome, pedido: nome, tocando: true, base: false })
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
  atual = null
  solta(a, FADE_PARA)
  lojaPlayer.set({ nome: '', pedido: '', tocando: false })
  voltaAoMundo()
}

export function alternaPausa(): void {
  if (lojaPlayer.get().base) {
    if (lojaPlayer.get().tocando) pausaMundo()
    else tocarMundo().catch(() => undefined)
    return
  }
  if (!atual) return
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
  return loop
}

export function vaiPara(fracao: number): void {
  if (atual && Number.isFinite(atual.duration)) atual.currentTime = fracao * atual.duration
}

export function alternaRepetir(): void {
  aviso(alternaLoop() ? 'Repetir a faixa: ligado' : 'Repetir a faixa: desligado')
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
export const NOME_DO_MUNDO = 'Trilha do mundo'

function temaVestido(): string {
  return document.documentElement.dataset.tema ?? ''
}

export function nomeDoMundo(tema = temaVestido()): string {
  const t = TEMAS[tema]?.nome
  return t ? NOME_DO_MUNDO + ' · ' + t : NOME_DO_MUNDO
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
    atual = null
    solta(a, FADE_TROCA)
  }
  lojaPlayer.set({ nome: nomeDoMundo(tema), pedido: '', tocando: true, base: true })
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
    seguraNaCampanha()
  })
  new MutationObserver(seguirOTema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] })
  seguraNaCampanha()
}
