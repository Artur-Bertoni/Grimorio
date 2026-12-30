import { porIdioma } from '@/shared/i18n/i18n'

export function norm(s: unknown): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[̀-ͯ]/g, '') // NOSONAR
}

export function txt(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : ''
}

export function plural(n: number, um: string, varios: string): string {
  return n + ' ' + (n === 1 ? um : varios)
}

const LISTA = porIdioma((l) => new Intl.ListFormat(l, { type: 'conjunction' }))

export const juntaLista = (l: readonly string[]): string => LISTA().format(l)

const metadeAlta = (ch: string | undefined): boolean => !!ch && /[\uD800-\uDBFF]/.test(ch)
const metadeBaixa = (ch: string | undefined): boolean => !!ch && /[\uDC00-\uDFFF]/.test(ch)

export function corta(s: string, max: number): string {
  if (s.length <= max) return s
  return s.slice(0, max > 0 && metadeAlta(s[max - 1]) ? max - 1 : max)
}

export function fatia(s: string, ini: number, fim: number): string {
  const a = ini > 0 && metadeBaixa(s[ini]) ? ini - 1 : ini
  const b = fim < s.length && metadeAlta(s[fim - 1]) ? fim + 1 : fim
  return s.slice(a, b)
}

export function primeiraLetra(s: string): string {
  const c = s.codePointAt(0)
  return c === undefined ? '' : String.fromCodePoint(c)
}

export function inicial(nome: string | null | undefined): string {
  return primeiraLetra((nome || '?').trim()).toUpperCase() || '?'
}
