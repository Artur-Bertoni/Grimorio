import { criaLoja, useLoja } from './store'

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
  duasEtapas?: boolean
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
