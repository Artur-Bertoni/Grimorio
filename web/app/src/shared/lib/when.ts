import { opcoesDaHora } from '@/shared/i18n/format'
import { localeAgora, t } from '@/shared/i18n/i18n'

const MINUTO = 60_000
const DIA = 24 * 60 * MINUTO

/* ---------- QUANTO FALTA ---------- */

export function diasAte(ms: number, agora: number): number {
  const a = new Date(agora)
  const b = new Date(ms)
  const inicio = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.round((inicio(b) - inicio(a)) / DIA)
}

export function quantoFalta(ms: number, agora: number): string {
  const falta = ms - agora
  if (falta <= 0) return t('acontecendo agora')
  const minutos = Math.ceil(falta / MINUTO)
  if (minutos < 60) return minutos === 1 ? t('em 1 minuto') : t('em {{n}} minutos', { n: minutos })
  const dias = diasAte(ms, agora)
  if (dias === 0) return t('hoje')
  if (dias === 1) return t('amanhã')
  if (dias < 14) return t('em {{n}} dias', { n: dias })
  return t('em {{n}} semanas', { n: Math.round(dias / 7) })
}

export function dataEHora(ms: number): string {
  return new Intl.DateTimeFormat(localeAgora(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...opcoesDaHora(),
  }).format(ms)
}

export function folha(ms: number): { mes: string; dia: string; semana: string } {
  const f = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(localeAgora(), o).format(ms).replace('.', '').replace('-feira', '')
  return { mes: f({ month: 'short' }), dia: f({ day: 'numeric' }), semana: f({ weekday: 'short' }) }
}

/* ---------- LINKS DE CALENDARIO ---------- */

export type ParaCalendario = { titulo: string; inicio: number; minutos: number; nota: string; link: string }

const compacta = (ms: number): string => new Date(ms).toISOString().replaceAll(/[-:]|\.\d{3}/g, '')

export function linkDoGoogle(e: ParaCalendario): string {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.titulo,
    dates: compacta(e.inicio) + '/' + compacta(e.inicio + e.minutos * MINUTO),
    details: [e.nota, e.link].filter(Boolean).join('\n\n'),
  })
  return 'https://calendar.google.com/calendar/render?' + p.toString()
}

export function linkDoOutlook(e: ParaCalendario): string {
  const p = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: e.titulo,
    startdt: new Date(e.inicio).toISOString(),
    enddt: new Date(e.inicio + e.minutos * MINUTO).toISOString(),
    body: [e.nota, e.link].filter(Boolean).join('\n\n'),
  })
  return 'https://outlook.live.com/calendar/0/deeplink/compose?' + p.toString()
}
