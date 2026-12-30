import { useState } from 'react'
import { t } from '@/shared/i18n/i18n'
import { aviso } from '@/shared/layers/layers'
import { lerLocal } from '@/shared/state/store'

/* ---------- PREFERENCIA DESTE APARELHO ---------- */

export function PreferenciaLigada({
  id,
  chave,
  rotulo,
  dica,
  padrao = true,
  aoMudar,
}: Readonly<{
  id: string
  chave: string
  rotulo: string
  dica: string
  padrao?: boolean
  aoMudar?: (v: boolean) => void
}>) {
  const [ligado, setLigado] = useState(() => {
    const v = lerLocal(chave)
    return v ? v !== '0' : padrao
  })
  return (
    <label className="sw">
      <input
        type="checkbox"
        role="switch"
        id={id}
        checked={ligado}
        aria-describedby={id + 'D'}
        onChange={(e) => {
          const v = e.target.checked
          try {
            localStorage.setItem(chave, v ? '1' : '0')
          } catch {
            aviso(t('Não consegui guardar a escolha neste aparelho.'), 'erro')
            return
          }
          setLigado(v)
          aoMudar?.(v)
          aviso(v ? t('Ligado: {{o}}', { o: rotulo }) : t('Desligado: {{o}}', { o: rotulo }), 'ok')
        }}
      />
      <span>{rotulo}</span>
      <span className="dica" id={id + 'D'}>
        {dica}
      </span>
    </label>
  )
}
