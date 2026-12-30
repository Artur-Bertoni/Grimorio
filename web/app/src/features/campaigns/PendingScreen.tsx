import { t } from '@/shared/i18n/i18n'
import { Cabeca } from '@/shared/ui/page'

const BLOCOS = [
  ['b1', 'alto'],
  ['b2', 'baixo'],
  ['b3', 'medio'],
  ['b4', 'baixo'],
  ['b5', 'medio'],
  ['b6', 'alto'],
] as const

export function TelaPendente({ eyebrow, titulo }: Readonly<{ eyebrow: string; titulo: string }>) {
  return (
    <>
      <Cabeca eyebrow={eyebrow} titulo={titulo} />
      <p className="lead">{t('Esta tela ainda está sendo refeita.')}</p>
      <div className="pendgrid" aria-hidden="true">
        {BLOCOS.map(([id, b]) => (
          <div key={id} className={'caixa esqueleto ' + b} data-monta />
        ))}
      </div>
    </>
  )
}
