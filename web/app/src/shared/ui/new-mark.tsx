import { useSyncExternalStore } from 'react'
import { inscreveNovidades, temNovidade } from '@/shared/lib/news-marks'

function useNovidade(chave: string): boolean {
  return useSyncExternalStore(
    inscreveNovidades,
    () => temNovidade(chave),
    () => false,
  )
}

export function MarcaNova({ chave }: Readonly<{ chave: string }>) {
  const nova = useNovidade(chave)
  if (!nova) return null
  return (
    <>
      <span className="marcanova" aria-hidden="true" />
      <span className="sr-only"> (novidade)</span>
    </>
  )
}
