import { t } from '@/shared/i18n/i18n'
import { abrePerfil } from '@/features/social/profile-window'
import type { FichaResumo } from './sheets'

export function DonoDaFicha({ f }: Readonly<{ f: Pick<FichaResumo, 'dono' | 'donoId' | 'jogador'> }>) {
  if (!f.dono) return null
  if (!f.jogador || !f.donoId) return <>{t('de {{dono}}', { dono: f.dono })}</>
  const id = f.donoId
  return (
    <>
      {t('de') + ' '}
      <button type="button" className="lkin" data-dono={id} onClick={(e) => abrePerfil(id, e.currentTarget)}>
        {f.dono}
        <span className="sr-only"> {t('(abre o perfil)')}</span>
      </button>
    </>
  )
}
