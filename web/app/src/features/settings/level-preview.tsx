import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import type { RefObject } from 'react'
import { D20 } from '@/shared/ui/icons'

export function PreviaDoNivel({ refDemo, vez }: Readonly<{ refDemo: RefObject<HTMLDivElement | null>; vez: number }>) {
  return (
    <div className="nivel-previa" ref={refDemo} aria-hidden="true" key={vez}>
      <div className="npbloco caixa" data-monta>
        <span className="eyebrow">{t('Cena 1')}</span>
        <b>{t('A torre ao amanhecer')}</b>
        <span className="sm muted">{t('O que a mesa encontra primeiro.')}</span>
      </div>
      <div className="nptoast" data-monta>
        {frase(t('<1/>Salvo'), [() => <span className="nptdot" />])}
      </div>
      <div className="dadoface npdado" data-monta>
        <D20 className="dd" />
        <b>18</b>
      </div>
    </div>
  )
}
