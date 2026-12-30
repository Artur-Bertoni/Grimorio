import { criaLoja } from '@/shared/state/store'
import { lojaTour } from '@/tour/state'

/* ---------- FILA DOS AVISOS DA ENTRADA ---------- */

export type AvisoDaEntrada = 'pedidos' | 'agenda' | 'novidades' | 'conquistas' | 'instalar'

export const ORDEM_DOS_AVISOS: readonly AvisoDaEntrada[] = ['pedidos', 'agenda', 'novidades', 'conquistas', 'instalar']

const PRAZO = 6000

export const lojaFilaDeAvisos = criaLoja<{ naTela: AvisoDaEntrada | null }>({ naTela: null })

let conta: number | null = null
let usou = false
let decidiu = false
let adiado = false
let prazo: ReturnType<typeof setTimeout> | null = null
let ouvindo: (() => void) | null = null
const respostas = new Map<AvisoDaEntrada, (() => void) | null>()
const depois: { id: AvisoDaEntrada; mostra: () => void }[] = []

function livre(): boolean {
  return !lojaFilaDeAvisos.get().naTela && !lojaTour.get().aberto
}

function trocaDeConta(uid: number): void {
  if (conta === uid) return
  conta = uid
  usou = false
  decidiu = false
  adiado = false
  if (prazo) clearTimeout(prazo)
  prazo = null
  respostas.clear()
  depois.length = 0
}

function poeNaTela(id: AvisoDaEntrada, mostra: () => void): void {
  lojaFilaDeAvisos.set({ naTela: id })
  mostra()
}

function esperaLivre(): void {
  if (ouvindo) return
  const tenta = () => {
    if (!livre()) return
    ouvindo?.()
    ouvindo = null
    if (adiado) decide()
    andaDepois()
  }
  const a = lojaTour.assina(tenta)
  const b = lojaFilaDeAvisos.assina(tenta)
  ouvindo = () => {
    a()
    b()
  }
}

function andaDepois(): void {
  if (!depois.length) return
  if (!livre()) {
    esperaLivre()
    return
  }
  const proximo = depois.shift()
  if (!proximo) return
  usou = true
  poeNaTela(proximo.id, proximo.mostra)
}

function decide(): void {
  if (prazo) clearTimeout(prazo)
  prazo = null
  decidiu = true
  adiado = false
  if (usou) return
  const id = ORDEM_DOS_AVISOS.find((k) => respostas.get(k))
  const mostra = id ? respostas.get(id) : null
  if (!id || !mostra) return
  if (!livre()) {
    adiado = true
    esperaLivre()
    return
  }
  usou = true
  respostas.clear()
  poeNaTela(id, mostra)
}

export function respondeNaEntrada(uid: number, id: AvisoDaEntrada, mostra: (() => void) | null): void {
  trocaDeConta(uid)
  if (usou) return
  respostas.set(id, mostra)
  if (decidiu) {
    if (mostra) decide()
    return
  }
  for (const k of ORDEM_DOS_AVISOS) {
    if (!respostas.has(k)) {
      prazo ??= setTimeout(decide, PRAZO)
      return
    }
    if (respostas.get(k)) break
  }
  decide()
}

export function mostraQuandoLivre(uid: number, id: AvisoDaEntrada, mostra: () => void): void {
  trocaDeConta(uid)
  if (lojaFilaDeAvisos.get().naTela === id) {
    mostra()
    return
  }
  depois.push({ id, mostra })
  andaDepois()
}

export function soltaAVez(id: AvisoDaEntrada): void {
  if (lojaFilaDeAvisos.get().naTela !== id) return
  lojaFilaDeAvisos.set({ naTela: null })
  andaDepois()
}
