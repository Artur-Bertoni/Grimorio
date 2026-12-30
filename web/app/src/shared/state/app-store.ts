import { criaLoja, useLoja } from './store'
import type { Idioma } from '@/shared/i18n/i18n'
import type { Selo } from '@/shared/ui/seals'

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
  publica?: boolean
  vagas?: number
  resumoPublico?: string
  frequencia?: string
  escondeLotada?: boolean
  publicaResumos?: boolean
  temaPublico?: string
  tema?: string
  jogadores?: number
}

export type Sessao = {
  id: number
  toursVistos?: string[]
  login: string
  nome?: string | null
  email?: string | null
  emailConfirmado?: boolean
  envioEmail?: boolean
  foto?: string | null
  selos?: Selo[]
  bio?: string
  sistemas?: string[]
  perfilTodas?: boolean
  telefone?: string
  discord?: { nome: string; id?: string } | null
  semSenha?: boolean
  discordDisponivel?: boolean
  google?: { nome: string; email?: string } | null
  googleDisponivel?: boolean
  mostraWhatsapp?: boolean
  mostraDiscord?: boolean
  mostraGoogle?: boolean
  perfilTema?: string
  notificacoes?: Record<string, boolean>
  idioma?: Idioma | null
  fuso?: string
  admin: boolean
  duasEtapas?: boolean
  iaConfigurada?: boolean
  termosAceitosEm?: number | null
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
  visitante: boolean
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
  visitante: false,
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
