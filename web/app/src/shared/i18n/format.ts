import { idiomaAgora, localeAgora, porIdioma } from './i18n'

/* ---------- NUMEROS ---------- */

type Separadores = { decimal: string; milhar: string }

const SEPARADORES = porIdioma((l): Separadores => {
  const p = new Intl.NumberFormat(l, { useGrouping: true }).formatToParts(1234567.8)
  const acha = (tipo: string, padrao: string) => p.find((x) => x.type === tipo)?.value ?? padrao
  return { decimal: acha('decimal', '.'), milhar: acha('group', ',') }
})
const NUMERO = porIdioma((l) => new Intl.NumberFormat(l, { maximumFractionDigits: 2 }))

export const numero = (n: number): string => NUMERO().format(n)

export function editaNumero(v: unknown): string {
  return typeof v === 'number' || typeof v === 'string' ? String(v).replace('.', SEPARADORES().decimal) : ''
}

function semMilhar(s: string): string {
  const { milhar } = SEPARADORES()
  const v = s.lastIndexOf(',')
  const p = s.lastIndexOf('.')
  if (v >= 0 && p >= 0) return v > p ? s.replaceAll('.', '').replace(',', '.') : s.replaceAll(',', '')
  const c = v >= 0 ? ',' : '.'
  if (s.split(c).length > 2) return s.replaceAll(c, '')
  if (c === milhar && /^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(s)) return s.replace(c, '')
  return s.replace(',', '.')
}

export function leNumero(v: unknown): number {
  if (typeof v === 'number') return v
  if (typeof v !== 'string') return Number.NaN
  const s = v.replaceAll(/\s/g, '')
  return s && /^[+-]?[\d.,]+$/.test(s) ? Number(semMilhar(s)) : Number.NaN
}

export function numeroNoComeco(v: unknown): number {
  const m = typeof v === 'string' ? /^\s*[+-]?\d[\d.,]*/.exec(v) : null
  return m ? leNumero(m[0].replace(/[.,]$/, '')) : leNumero(v)
}

/* ---------- MEDIDAS ---------- */

export const medidaPadrao = (): { escala: number; unidade: string } =>
  idiomaAgora() === 'en' ? { escala: 5, unidade: 'ft' } : { escala: 1.5, unidade: 'm' }

export function duracaoCurta(minutos: number): string {
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  if (idiomaAgora() === 'pt') return h + 'h' + (m ? String(m).padStart(2, '0') : '')
  return [h ? h + ' h' : '', m || !h ? m + ' min' : ''].filter(Boolean).join(' ')
}

/* ---------- DATA E HORA ---------- */

const DATA_CURTA = porIdioma((l) => new Intl.DateTimeFormat(l, { day: '2-digit', month: '2-digit', year: 'numeric' }))
const DIA_E_MES = porIdioma((l) => new Intl.DateTimeFormat(l, { day: '2-digit', month: '2-digit' }))

export const hora12 = (): boolean => localeAgora() === 'en-US'
export const opcoesDaHora = (): Intl.DateTimeFormatOptions => ({
  hour: hora12() ? 'numeric' : '2-digit',
  minute: '2-digit',
  hourCycle: hora12() ? 'h12' : 'h23',
})
const HORA = porIdioma((l) => new Intl.DateTimeFormat(l, opcoesDaHora()))
export const horaCurta = (d: Date | number): string => HORA().format(d)
export const dataCurta = (d: Date | number): string => DATA_CURTA().format(d)
export const diaEHora = (d: Date | number): string => DIA_E_MES().format(d) + ' ' + horaCurta(d)

export const segundaPrimeiro = (): boolean => idiomaAgora() === 'es'

/* ---------- DATA ESCRITA ---------- */

const mesPrimeiro = (): boolean => localeAgora() === 'en-US'

export function dataDoIdioma(v: string): string {
  if (!mesPrimeiro()) return v
  const p = v.split('/')
  return p.length < 2 || p.some((x) => x && !/^\d+$/.test(x)) ? v : [p[1], p[0], ...p.slice(2)].join('/')
}

export const dataGuardada = dataDoIdioma

/* ---------- ORDEM ALFABETICA ---------- */

const ORDEM = porIdioma((l) => new Intl.Collator(l, { numeric: true }))

export const compara = (a: string, b: string): number => ORDEM().compare(a, b)
