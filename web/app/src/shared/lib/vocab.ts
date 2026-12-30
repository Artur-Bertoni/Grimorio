import { t as traduz } from '@/shared/i18n/i18n'
export const VOCAB_PADRAO: Record<string, string> = {
  get campanha() {
    return traduz('Campanha')
  },
  get campanhas() {
    return traduz('Campanhas')
  },
  get sessao() {
    return traduz('Sessão')
  },
  get sessoes() {
    return traduz('Sessões')
  },
  get cena() {
    return traduz('Cena')
  },
  get cenas() {
    return traduz('Cenas')
  },
  get territorio() {
    return traduz('Território')
  },
  get territorios() {
    return traduz('Territórios')
  },
  get evidencia() {
    return traduz('Evidência')
  },
  get evidencias() {
    return traduz('Evidências')
  },
  npc: 'NPC',
  npcs: 'NPCs',
  get local() {
    return traduz('Local')
  },
  get locais() {
    return traduz('Locais')
  },
  get mestre() {
    return traduz('Mestre')
  },
  get jogador() {
    return traduz('Jogador')
  },
  get jogadores() {
    return traduz('Jogadores')
  },
  get trilha() {
    return traduz('Trilha')
  },
  get mesa() {
    return traduz('Mesa')
  },
  get quadro() {
    return traduz('Quadro')
  },
  get roteiro() {
    return traduz('Roteiro')
  },
  get metodo() {
    return traduz('Método')
  },
  get referencia() {
    return traduz('Consulta rápida')
  },
  get consulta() {
    return traduz('Consulta')
  },
  get ficha() {
    return traduz('Ficha')
  },
  get fichas() {
    return traduz('Fichas')
  },
  get personagem() {
    return traduz('Personagem')
  },
  get personagens() {
    return traduz('Personagens')
  },
  get meuPersonagem() {
    return traduz('Meu personagem')
  },
  get mapa() {
    return traduz('Mapa')
  },
  get mapas() {
    return traduz('Mapas')
  },
  get token() {
    return traduz('Token')
  },
  get tokens() {
    return traduz('Tokens')
  },
  get turno() {
    return traduz('Turno')
  },
  get turnos() {
    return traduz('Turnos')
  },
}

export type Vocab = (chave: string) => string

const SIGLA = /^\p{Lu}{2,}s?$/u

export function criaVocab(proprio: Record<string, string> | undefined): { V: Vocab; Vm: Vocab; vmin: Vocab } {
  const V: Vocab = (k) => proprio?.[k] || VOCAB_PADRAO[k] || k
  const Vm: Vocab = (k) => {
    const t = V(k)
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t
  }
  const vmin: Vocab = (k) => {
    const t = V(k)
    return SIGLA.test(t) ? t : t.toLowerCase()
  }
  return { V, Vm, vmin }
}
