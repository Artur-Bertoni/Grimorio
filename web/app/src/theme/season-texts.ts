import { localeAgora, t } from '@/shared/i18n/i18n'
import { lojaApp, useApp } from '@/shared/state/state'
import { temporadaDe, trancado, type Temporada } from './seasons'
import { TEMAS } from './themes'

/* ---------- O QUE A TELA DIZ DE UM TEMA FESTIVO ---------- */

export const nomeDosFestivos = (): string => t('Festivos')

const porExtenso = (ms: number): string =>
  new Intl.DateTimeFormat(localeAgora(), { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(ms)

function temporada(tema: string): Temporada | null {
  const festa = TEMAS[tema]?.festa
  return festa ? temporadaDe(festa) : null
}

export function quandoVolta(tema: string): string {
  const s = temporada(tema)
  return s ? t('Volta em {{data}}', { data: porExtenso(s.de) }) : ''
}

export function situacaoDoFestivo(tema: string, admin: boolean, emUso: boolean): string {
  const s = temporada(tema)
  if (!s) return ''
  if (s.aberta) return t('Até {{data}}', { data: porExtenso(s.ate) })
  if (!admin && emUso) return t('Seu enquanto você usar')
  return quandoVolta(tema)
}

export function avisoDoTrancado(tema: string): string {
  const s = temporada(tema)
  return t('O tema {{tema}} volta em {{data}}.', { tema: TEMAS[tema]?.nome ?? tema, data: s ? porExtenso(s.de) : '' })
}

export const souAdmin = (): boolean => !!lojaApp.get().eu?.admin
export const useSouAdmin = (): boolean => useApp((e) => !!e.eu?.admin)

export type OpcaoDeTema = { id: string; nome: string; trancado: boolean }

export function opcoesDeTema(admin: boolean, emUso: string): OpcaoDeTema[] {
  return Object.entries(TEMAS)
    .map(([id, x]) => {
      const preso = trancado(id, admin, [emUso])
      return {
        id,
        nome: preso ? x.nome + ' · ' + quandoVolta(id).toLocaleLowerCase(localeAgora()) : x.nome,
        trancado: preso,
      }
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, localeAgora()))
}
