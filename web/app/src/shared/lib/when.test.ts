import { describe, expect, it } from 'vitest'
import { diasAte, linkDoGoogle, linkDoOutlook, quantoFalta } from './when'

const AGORA = new Date(2026, 11, 29, 22, 0).getTime()

describe('quanto falta', () => {
  it('conta o dia do calendario, nao 24 horas', () => {
    expect(diasAte(new Date(2026, 11, 30, 1, 0).getTime(), AGORA)).toBe(1)
    expect(quantoFalta(new Date(2026, 11, 30, 1, 0).getTime(), AGORA)).toBe('amanhã')
    expect(quantoFalta(new Date(2026, 11, 29, 23, 30).getTime(), AGORA)).toBe('hoje')
  })
  it('vai de minutos a semanas', () => {
    expect(quantoFalta(AGORA + 60_000, AGORA)).toBe('em 1 minuto')
    expect(quantoFalta(AGORA + 30 * 60_000, AGORA)).toBe('em 30 minutos')
    expect(quantoFalta(new Date(2027, 0, 3, 20, 0).getTime(), AGORA)).toBe('em 5 dias')
    expect(quantoFalta(new Date(2027, 0, 19, 20, 0).getTime(), AGORA)).toBe('em 3 semanas')
    expect(quantoFalta(AGORA - 1, AGORA)).toBe('acontecendo agora')
  })
})

describe('links de calendario', () => {
  const e = {
    titulo: 'Sessão 3 & fogo',
    inicio: Date.UTC(2027, 0, 9, 23, 0),
    minutos: 240,
    nota: '',
    link: 'https://x.test/#/c/1',
  }
  it('leva inicio e fim em UTC', () => {
    const g = new URL(linkDoGoogle(e))
    expect(g.searchParams.get('dates')).toBe('20270109T230000Z/20270110T030000Z')
    expect(g.searchParams.get('text')).toBe('Sessão 3 & fogo')
    const o = new URL(linkDoOutlook(e))
    expect(o.searchParams.get('enddt')).toBe('2027-01-10T03:00:00.000Z')
  })
})
