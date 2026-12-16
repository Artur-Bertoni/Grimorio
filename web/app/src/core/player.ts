import { aviso } from '../layers/layers'
import { carregaCatalogo, faixaPorNome, lojaBiblioteca } from './library'
import { lojaApp } from './state'
import { criaLoja, useLoja } from './store'

/* ---------- ESTADO ---------- */

type Estado = { nome: string; pedido: string; tocando: boolean; vol: number; loop: boolean }

export const lojaPlayer = criaLoja<Estado>({ nome: '', pedido: '', tocando: false, vol: 0.8, loop: true })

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
  rampa(a, 0, vol, FADE_TROCA)
  atual = a
  lojaPlayer.set({ nome: f.nome, pedido: nome, tocando: true })
}

export function parar(): void {
  if (!atual) return
  const a = atual
  atual = null
  solta(a, FADE_PARA)
  lojaPlayer.set({ nome: '', pedido: '', tocando: false })
}

export function alternaPausa(): void {
  if (!atual) return
  if (atual.paused) atual.play().catch(() => undefined)
  else atual.pause()
}

export function mudaVolume(v: number): void {
  const vol = Math.max(0, Math.min(1, v))
  if (atual) atual.volume = vol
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
