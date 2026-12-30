import { t } from '@/shared/i18n/i18n'
import { criaLoja, gravarLocal, lerLocal, useLoja } from '@/shared/state/store'
import { intensidadeAgora, lojaNivel } from '@/motion/level'
import { cursorPermitido } from './cursor'
import type { Intensidade } from './types'

export type Chave = 'particulas' | 'cursor' | 'tremor' | 'flashes' | 'cinemas' | 'dados' | 'murmurio'

type Preferencias = Record<Chave, boolean>

const CHAVE = 'grim_imersao'

export const ROTULOS: Record<Chave, string> = {
  get particulas() {
    return t('Partículas e ambiente')
  },
  get cursor() {
    return t('Cursor do tema')
  },
  get tremor() {
    return t('Tremor da tela')
  },
  get flashes() {
    return t('Clarões')
  },
  get cinemas() {
    return t('Cenas de momentos')
  },
  get dados() {
    return t('Dados em 3D')
  },
  get murmurio() {
    return t('Murmúrio nos grandes momentos')
  },
}

const PADRAO: Preferencias = {
  particulas: true,
  cursor: true,
  tremor: true,
  flashes: true,
  cinemas: true,
  dados: true,
  murmurio: true,
}

function le(): Preferencias {
  try {
    const v = JSON.parse(lerLocal(CHAVE) || '{}') as Partial<Preferencias>
    return { ...PADRAO, ...v }
  } catch {
    return { ...PADRAO }
  }
}

const lojaPrefs = criaLoja<Preferencias>(le())

function aplica(p: Preferencias): void {
  const r = document.documentElement
  for (const k of Object.keys(p) as Chave[]) r.classList.toggle('imx-sem-' + k, !p[k])
}

export function mudaPref(k: Chave, v: boolean): void {
  lojaPrefs.set({ [k]: v })
  const p = lojaPrefs.get()
  gravarLocal(CHAVE, JSON.stringify(p))
  aplica(p)
}

export function iniciaPrefs(): void {
  aplica(lojaPrefs.get())
}

export function usePrefs(): Preferencias {
  return useLoja(lojaPrefs, (e) => e)
}

/* ---------- O QUE CADA NIVEL LIGA ---------- */

const DENSIDADE: Record<Intensidade, number> = { epico: 2.2, equilibrado: 1, minimo: 0, desligado: 0 }
const FORCA: Record<Intensidade, number> = { epico: 1, equilibrado: 0.5, minimo: 0, desligado: 0 }

export function densidade(i: Intensidade = intensidadeAgora()): number {
  return lojaPrefs.get().particulas ? DENSIDADE[i] : 0
}

export function forcaDoTremor(i: Intensidade = intensidadeAgora()): number {
  return lojaPrefs.get().tremor ? FORCA[i] : 0
}

export function forcaDoClarao(i: Intensidade = intensidadeAgora()): number {
  if (!lojaPrefs.get().flashes) return 0
  const piso = i === 'minimo' ? 0 : 0.3
  return Math.max(FORCA[i], piso)
}

export function cinemaLigado(i: Intensidade = intensidadeAgora()): boolean {
  return lojaPrefs.get().cinemas && (i === 'epico' || i === 'equilibrado')
}

export function dados3dLigado(i: Intensidade = intensidadeAgora()): boolean {
  return lojaPrefs.get().dados && (i === 'epico' || i === 'equilibrado')
}

export function murmurioLigado(): boolean {
  return lojaPrefs.get().murmurio
}

export function cursorLigado(i: Intensidade = intensidadeAgora()): boolean {
  return cursorPermitido(lojaPrefs.get().cursor, i)
}

export function aoMudarImersao(fn: () => void): () => void {
  const a = lojaPrefs.assina(fn)
  const b = lojaNivel.assina(fn)
  return () => {
    a()
    b()
  }
}
