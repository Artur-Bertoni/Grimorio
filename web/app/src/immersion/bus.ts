import type { DadosEvento, EventoJogo } from './types'

type Ouvinte = (e: EventoJogo, d: DadosEvento) => void

const ouvintes = new Set<Ouvinte>()
const recentes = new Map<string, number>()

export function emite(e: EventoJogo, d: DadosEvento = {}): void {
  const chave = e + '|' + (d.texto ?? '') + '|' + (d.valor ?? '') + '|' + (d.quem ?? '')
  const agora = performance.now()
  if ((recentes.get(chave) ?? -1e9) > agora - 250) return
  recentes.set(chave, agora)
  if (recentes.size > 64) recentes.clear()
  for (const o of [...ouvintes]) {
    try {
      o(e, d)
    } catch {
      continue
    }
  }
}

export function ouve(fn: Ouvinte): () => void {
  ouvintes.add(fn)
  return () => { ouvintes.delete(fn) }
}

export const imersao = { emit: emite, on: ouve }
