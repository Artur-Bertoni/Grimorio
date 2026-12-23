import { lerLocal } from '@/shared/state/store'
import { TEMAS, type Esquema, type Tema } from './themes'

/* ---------- CLARO OU ESCURO ---------- */

export type PrefEsquema = '' | 'escuro' | 'claro' | 'sistema'

export const CHAVE_ESQUEMA = 'grim_esquema'

const SISTEMA_CLARO = '(prefers-color-scheme: light)'

export function prefEsquema(): PrefEsquema {
  const p = lerLocal(CHAVE_ESQUEMA)
  return p === 'escuro' || p === 'claro' || p === 'sistema' ? p : ''
}

export function sistemaClaro(): boolean {
  return typeof matchMedia === 'function' && matchMedia(SISTEMA_CLARO).matches
}

export function esquemaDe(t: Tema, p: PrefEsquema = prefEsquema()): Esquema {
  if (p === 'escuro') return 'dark'
  if (p === 'claro') return 'light'
  if (p === 'sistema') return sistemaClaro() ? 'light' : 'dark'
  return t.esquema
}

export function paletaDe(id: string): { v: Record<string, string>; esquema: Esquema } {
  const t = TEMAS[id]
  if (!t) return { v: {}, esquema: 'dark' }
  const esquema = esquemaDe(t)
  return { v: esquema === t.esquema ? t.v : t.alt, esquema }
}

export function ouveOSistema(faz: () => void): void {
  if (typeof matchMedia !== 'function') return
  matchMedia(SISTEMA_CLARO).addEventListener('change', () => {
    if (prefEsquema() === 'sistema') faz()
  })
}
