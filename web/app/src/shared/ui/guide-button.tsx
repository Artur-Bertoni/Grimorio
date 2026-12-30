import { t } from '@/shared/i18n/i18n'
import { useIsPresent } from 'motion/react'
import { useRef } from 'react'
import { useRota } from '@/shared/navigation/navigation'
import { useApp, useVocab } from '@/shared/state/state'
import { abrirGuia, guiaDaTela, guiaInfo } from '@/tour/guides'

export function BotaoGuia() {
  const rota = useRota()
  const papel = useApp((e) => e.papel)
  const v = useVocab()
  const presente = useIsPresent()
  const atual = guiaDaTela(rota, papel)
  const guardado = useRef(atual)
  if (presente) guardado.current = atual
  const id = guardado.current
  if (!id) return null
  const g = guiaInfo(id, v)
  return (
    <button
      type="button"
      className="ibtn ico guiab"
      data-guia={id}
      title={t('Tour: {{nome}}', { nome: g.nome })}
      aria-label={t('Abrir o tour: {{nome}}', { nome: g.nome })}
      onClick={() => {
        void abrirGuia(id)
      }}
    >
      ?
    </button>
  )
}
