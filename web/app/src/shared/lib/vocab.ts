export const VOCAB_PADRAO: Record<string, string> = {
  campanha: 'Campanha',
  campanhas: 'Campanhas',
  sessao: 'Sessão',
  sessoes: 'Sessões',
  cena: 'Cena',
  cenas: 'Cenas',
  territorio: 'Território',
  territorios: 'Territórios',
  evidencia: 'Evidência',
  evidencias: 'Evidências',
  npc: 'NPC',
  npcs: 'NPCs',
  local: 'Local',
  locais: 'Locais',
  mestre: 'Mestre',
  jogador: 'Jogador',
  jogadores: 'Jogadores',
  trilha: 'Trilha',
  mesa: 'Mesa',
  quadro: 'Quadro',
  roteiro: 'Roteiro',
  metodo: 'Método',
  referencia: 'Consulta rápida',
  consulta: 'Consulta',
  ficha: 'Ficha',
  fichas: 'Fichas',
  personagem: 'Personagem',
  personagens: 'Personagens',
  meuPersonagem: 'Meu personagem',
  mapa: 'Mapa',
  mapas: 'Mapas',
  token: 'Token',
  tokens: 'Tokens',
  turno: 'Turno',
  turnos: 'Turnos',
}

export type Vocab = (chave: string) => string

export function criaVocab(proprio: Record<string, string> | undefined): { V: Vocab; Vm: Vocab; vmin: Vocab } {
  const V: Vocab = (k) => proprio?.[k] || VOCAB_PADRAO[k] || k
  const Vm: Vocab = (k) => {
    const t = V(k)
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t
  }
  const vmin: Vocab = (k) => V(k).toLowerCase()
  return { V, Vm, vmin }
}
