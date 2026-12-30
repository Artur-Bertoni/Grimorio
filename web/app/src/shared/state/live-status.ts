import { lojaApp } from './app-store'
import { criaLoja, useLoja } from './store'

type Estado = { ok: boolean; mesa: number; rolagem: number; agenda: number }

export const lojaAoVivo = criaLoja<Estado>({ ok: false, mesa: 0, rolagem: 0, agenda: 0 })

let cidFonte: number | null = null

export function campanhaDoFluxo(): number | null {
  return cidFonte
}

export function marcaCampanhaDoFluxo(cid: number | null): void {
  cidFonte = cid
}

const aoMudarATrilha: (() => void)[] = []

export function ouveATrilhaDaMesa(ouve: () => void): void {
  aoMudarATrilha.push(ouve)
}

export function trilhaMudou(): void {
  for (const ouve of aoMudarATrilha) ouve()
}

export function avisosAoVivo(): boolean {
  return lojaAoVivo.get().ok && cidFonte === lojaApp.get().cid
}

export function useAoVivo<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaAoVivo, seletor)
}
