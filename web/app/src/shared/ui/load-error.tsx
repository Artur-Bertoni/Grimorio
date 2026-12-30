import { t } from '@/shared/i18n/i18n'
import { comMaiuscula } from '@/shared/lib/sentence'

export function ErroAoCarregar({ texto, tentar }: Readonly<{ texto: string; tentar: () => void }>) {
  return (
    <div className="errocarga" role="alert" data-monta>
      <p className="m0">{comMaiuscula(texto)}</p>
      <button type="button" className="btn sec m" onClick={tentar}>
        {t('Tentar de novo')}
      </button>
    </div>
  )
}
