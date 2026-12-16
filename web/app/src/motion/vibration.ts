import { nivelAgora } from './level'

export const VIBRA = {
  toque: 8,
  dado: [12, 40, 12],
  critico: [30, 60, 30, 60, 60],
  falha: [80, 40, 120],
  pedido: [20, 80, 20],
} as const

export function vibra(padrao: number | readonly number[]): void {
  const nivel = nivelAgora()
  if (nivel === 'desligado' || typeof navigator.vibrate !== 'function') return
  const primeiro = typeof padrao === 'number' ? padrao : (padrao[0] ?? 12)
  const curto = nivel === 'suave' ? Math.min(primeiro, 12) : padrao
  try {
    navigator.vibrate(typeof curto === 'number' ? curto : [...curto])
  } catch {
    return
  }
}
