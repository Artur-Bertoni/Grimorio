import { criaLoja } from '@/shared/state/store'

export type Passo = { a?: string; ir?: () => void; t: string; x: string; opc?: boolean; logo?: boolean }

export type TourAberto = {
  id: string
  nome: string
  passos: Passo[]
  volta: string
  fim?: () => void
  foco: Element | null
  seq: number
}

type Estado = { aberto: string; atual: TourAberto | null; pausaAte: number }

export const lojaTour = criaLoja<Estado>({ aberto: '', atual: null, pausaAte: 0 })

export function tourAberto(): boolean {
  return !!lojaTour.get().aberto
}

let fechador: ((silencio: boolean) => void) | null = null

export function registraFechador(fn: (silencio: boolean) => void): void {
  fechador = fn
}

export function fecharTour(silencio = false): boolean {
  if (!lojaTour.get().atual || !fechador) return false
  fechador(silencio)
  return true
}

let quadro: ((e: Element) => boolean) | null = null

export function registraQuadro(fn: (e: Element) => boolean): () => void {
  quadro = fn
  return () => {
    if (quadro === fn) quadro = null
  }
}

export function quadroMostra(e: Element | null): boolean {
  return !!e && !!quadro && quadro(e)
}
