import { nomeDoc } from '@/shared/state/catalog'
import { abrirPdf } from './open-book'

const REF = /^\s{0,3}([A-Za-z]{1,4}\d{0,2})\s{0,3}[Pp]?\.?\s{0,3}(\d+)/

function lerRef(txt: unknown): { ab: string; p: number } | null {
  const m = REF.exec(String(txt ?? ''))
  return m?.[1] && m[2] ? { ab: m[1].toUpperCase(), p: Number(m[2]) } : null
}

export function refLivro(txt: unknown): string {
  const r = lerRef(txt)
  if (!r) return nomeDoc(String(txt ?? ''))
  return nomeDoc(r.ab) + ' p.' + r.p
}

export function abrirRef(txt: unknown): void {
  const r = lerRef(txt)
  if (r) abrirPdf(r.ab, r.p)
}
