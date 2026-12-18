import { recebeMomento } from '../immersion/moments'
import { ouveAMesa } from './player'
import { lojaApp, puxaMesa, versaoDaMesa } from './state'
import { criaLoja, useLoja } from './store'

type Estado = { ok: boolean; mesa: number; rolagem: number }

export const lojaAoVivo = criaLoja<Estado>({ ok: false, mesa: 0, rolagem: 0 })

let fonte: EventSource | null = null
let cidFonte: number | null = null
let voltas = 0
let pausaAte = 0
let pausaCid: number | null = null
let tique = 0

export function avisosAoVivo(): boolean {
  return lojaAoVivo.get().ok && cidFonte === lojaApp.get().cid
}

export function useAoVivo<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaAoVivo, seletor)
}

function avisaRolagem(): void {
  lojaAoVivo.set((e) => ({ rolagem: e.rolagem + 1 }))
}

function atualizaMesa(): void {
  puxaMesa()
    .then((mudou) => { if (mudou) lojaAoVivo.set((e) => ({ mesa: e.mesa + 1 })) })
    .catch(() => undefined)
}

function desliga(): void {
  fonte?.close()
  fonte = null
  cidFonte = null
  lojaAoVivo.set({ ok: false })
}

function liga(cid: number): void {
  if (fonte && cidFonte === cid) return
  desliga()
  if (typeof EventSource === 'undefined') return
  if (pausaCid === cid && Date.now() < pausaAte) return
  const es = new EventSource('/api/c/' + cid + '/eventos')
  fonte = es
  cidFonte = cid
  voltas = 0
  es.addEventListener('campanha', (ev) => {
    if (fonte !== es) return
    voltas = 0
    if (!lojaAoVivo.get().ok) lojaAoVivo.set({ ok: true })
    let d: { tipo?: string; versao?: number; momento?: string; texto?: string; quem?: string; privado?: boolean } | null = null
    try {
      d = JSON.parse((ev as MessageEvent<string>).data)
    } catch {
      d = null
    }
    if (!d) return
    if (d.tipo === 'ola' || (d.tipo === 'mesa' && d.versao !== versaoDaMesa())) atualizaMesa()
    if (d.tipo === 'ola' || d.tipo === 'rolagem') avisaRolagem()
    if (d.tipo === 'momento') recebeMomento(d)
    if (d.tipo === 'ola' || d.tipo === 'trilha') ouveAMesa()
  })
  es.onerror = () => {
    if (fonte !== es) return
    lojaAoVivo.set({ ok: false })
    voltas += 1
    if (es.readyState === EventSource.CLOSED || voltas >= 4) {
      pausaAte = Date.now() + 300000
      pausaCid = cid
      desliga()
    }
  }
}

export function ligaAoVivo(cid: number): () => void {
  liga(cid)
  const relogio = setInterval(() => {
    if (lojaApp.get().cid !== cid || document.hidden) return
    liga(cid)
    tique += 1
    if (avisosAoVivo() && tique % 10) return
    atualizaMesa()
    avisaRolagem()
    ouveAMesa()
  }, 6000)
  return () => {
    clearInterval(relogio)
    desliga()
  }
}
