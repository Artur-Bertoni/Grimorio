import { t } from '@/shared/i18n/i18n'
import { useSyncExternalStore } from 'react'
import { inscreveNovidades, temNovidade } from '@/shared/lib/news-marks'

function useNovidade(chaves: readonly string[]): boolean {
  return useSyncExternalStore(
    inscreveNovidades,
    () => chaves.some(temNovidade),
    () => false,
  )
}

export function MarcaNova({ chave, chaves }: Readonly<{ chave?: string; chaves?: readonly string[] }>) {
  const nova = useNovidade(chaves ?? (chave ? [chave] : []))
  if (!nova) return null
  return (
    <>
      <span className="marcanova" aria-hidden="true" />
      <span className="sr-only"> {t('(novidade)')}</span>
    </>
  )
}
