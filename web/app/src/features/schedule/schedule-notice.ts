import type { Resposta } from './schedule-state'

/* ---------- QUAL ENCONTRO AVISAR ---------- */

export type Proximo = {
  id: number
  campanhaId: number
  campanha: string
  titulo: string
  quando: string
  minha: Resposta
  mestre: boolean
}

const PERTO = 48 * 3_600_000

const estaPerto = (p: Proximo, agora: number): boolean => Date.parse(p.quando) - agora <= PERTO

export function chaveDoAviso(p: Proximo, agora: number): string {
  return p.id + '|' + p.quando + '|' + (estaPerto(p, agora) ? 'perto' : 'nova')
}

function interessa(p: Proximo, agora: number): boolean {
  if (p.minha === 'nao') return false
  return estaPerto(p, agora) || (!p.mestre && !p.minha)
}

export function avisoDaAgenda(l: readonly Proximo[], vistos: readonly string[], agora: number): Proximo | null {
  return l.find((p) => interessa(p, agora) && !vistos.includes(chaveDoAviso(p, agora))) ?? null
}
