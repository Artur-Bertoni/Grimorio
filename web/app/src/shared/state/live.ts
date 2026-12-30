import { recebeMomento } from '@/immersion/moments'
import { avisosAoVivo, campanhaDoFluxo, lojaAoVivo, marcaCampanhaDoFluxo, trilhaMudou } from './live-status'
import { lojaApp, puxaMesa, versaoDaMesa } from './state'

export { avisosAoVivo, useAoVivo } from './live-status'

let fonte: EventSource | null = null
let voltas = 0
let pausaAte = 0
let pausaCid: number | null = null
let tique = 0

function avisaRolagem(): void {
  lojaAoVivo.set((e) => ({ rolagem: e.rolagem + 1 }))
}

function atualizaMesa(): void {
  puxaMesa()
    .then((mudou) => {
      if (mudou) lojaAoVivo.set((e) => ({ mesa: e.mesa + 1 }))
    })
    .catch(() => undefined)
}

function desliga(): void {
  fonte?.close()
  fonte = null
  marcaCampanhaDoFluxo(null)
  lojaAoVivo.set({ ok: false })
}

function liga(cid: number): void {
  if (fonte && campanhaDoFluxo() === cid) return
  desliga()
  if (typeof EventSource === 'undefined') return
  if (pausaCid === cid && Date.now() < pausaAte) return
  const es = new EventSource('/api/c/' + cid + '/eventos')
  fonte = es
  marcaCampanhaDoFluxo(cid)
  voltas = 0
  es.addEventListener('campanha', (ev) => {
    if (fonte !== es) return
    voltas = 0
    if (!lojaAoVivo.get().ok) lojaAoVivo.set({ ok: true })
    let d: { tipo?: string; versao?: number; momento?: string; texto?: string; quem?: string; privado?: boolean } | null
    try {
      d = JSON.parse((ev as MessageEvent<string>).data)
    } catch {
      d = null
    }
    if (!d) return
    if (d.tipo === 'ola' || (d.tipo === 'mesa' && d.versao !== versaoDaMesa())) atualizaMesa()
    if (d.tipo === 'ola' || d.tipo === 'rolagem') avisaRolagem()
    if (d.tipo === 'ola' || d.tipo === 'agenda') lojaAoVivo.set((e) => ({ agenda: e.agenda + 1 }))
    if (d.tipo === 'momento') recebeMomento(d)
    if (d.tipo === 'ola' || d.tipo === 'trilha') trilhaMudou()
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
    trilhaMudou()
  }, 6000)
  return () => {
    clearInterval(relogio)
    desliga()
  }
}
