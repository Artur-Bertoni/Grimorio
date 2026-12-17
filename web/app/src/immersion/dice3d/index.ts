import type { Rolagem } from '../../core/dice'
import { dados3dLigado } from '../prefs'
import { dadosDaRolagem } from './parse'

export type OpcoesDado3D = { escudo?: boolean }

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

export async function rolaEm3D(r: Rolagem, o: OpcoesDado3D = {}): Promise<void> {
  if (!temDado3D()) return
  const dados = dadosDaRolagem(r.formula, r.detalhe)
  if (!dados.length) return
  try {
    const m = await cena()
    await Promise.race([m.rola(dados, o), new Promise<void>((ok) => { setTimeout(ok, 6000) })])
  } catch {
    carregando = null
  }
}
