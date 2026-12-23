import type { Rolagem } from '@/features/dice/dice'
import { dados3dLigado } from '@/immersion/prefs'
import { dadosDaRolagem } from './parse'

export type OpcoesDado3D = { escudo?: boolean; extremo?: number }
export type PontoDoDado = { x: number; y: number }

let carregando: Promise<typeof import('./scene')> | null = null

function cena(): Promise<typeof import('./scene')> {
  carregando ??= import('./scene')
  return carregando
}

export function temDado3D(): boolean {
  if (!dados3dLigado()) return false
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

export function preCarregaDado3D(): void {
  if (temDado3D()) void cena().catch(() => undefined)
}

export async function rolaEm3D(r: Rolagem, o: OpcoesDado3D = {}): Promise<PontoDoDado | null> {
  if (!temDado3D()) return null
  const dados = dadosDaRolagem(r.formula, r.detalhe)
  if (!dados.length) return null
  try {
    const m = await cena()
    return await Promise.race([
      m.rola(dados, { ...o, extremo: r.extremo }),
      new Promise<null>((ok) => {
        setTimeout(() => ok(null), 6000)
      }),
    ])
  } catch {
    carregando = null
    return null
  }
}
