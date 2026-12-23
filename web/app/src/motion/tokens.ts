import type { Transition } from 'motion/react'
import type { Nivel } from './level'

export const DUR = {
  pressao: 0.08,
  curta: 0.12,
  media: 0.2,
  tela: 0.32,
  painel: 0.48,
  longa: 0.7,
} as const

export const CURVA = {
  entra: [0.2, 0.7, 0.2, 1],
  sai: [0.4, 0, 1, 1],
  move: [0.32, 0.72, 0, 1],
} as const satisfies Record<string, [number, number, number, number]>

export const MOLA = {
  suave: { type: 'spring', stiffness: 260, damping: 30, mass: 1 },
  firme: { type: 'spring', stiffness: 420, damping: 34, mass: 1 },
  folha: { type: 'spring', stiffness: 380, damping: 38, mass: 1 },
} as const satisfies Record<string, Transition>

export const PASSO = 0.035
export const PASSOS_MAX = 8

export const DIST = { curta: 8, media: 16, longa: 28 } as const

export function duracao(nivel: Nivel, s: number): number {
  if (nivel === 'desligado') return 0
  return nivel === 'suave' ? Math.min(s, DUR.curta) : s
}

export function desloca<T extends Record<string, number | string>>(
  nivel: Nivel,
  valores: T,
): T | Record<string, never> {
  return nivel === 'completo' ? valores : {}
}

export function transicao(nivel: Nivel, s: number, curva: readonly number[] = CURVA.entra): Transition {
  return { duration: duracao(nivel, s), ease: curva as [number, number, number, number] }
}

export function mola(nivel: Nivel, tipo: keyof typeof MOLA = 'suave'): Transition {
  if (nivel === 'completo') return MOLA[tipo]
  return { duration: duracao(nivel, DUR.curta), ease: CURVA.entra }
}
