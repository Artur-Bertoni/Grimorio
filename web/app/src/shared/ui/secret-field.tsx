import { useRef, useState, type InputHTMLAttributes } from 'react'
import { t } from '@/shared/i18n/i18n'
import { IconeOlho } from './icons'

/* ---------- CAMPO SECRETO ---------- */

type Props = {
  rotulo: string
  valor: string
  muda: (v: string) => void
  revela?: () => Promise<string | null>
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>

export function EntradaSecreta({ rotulo, valor, muda, revela, className, ...resto }: Readonly<Props>) {
  const [visto, setVisto] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const campo = useRef<HTMLInputElement>(null)

  async function troca(): Promise<void> {
    if (visto) {
      setVisto(false)
      return
    }
    const naTela = campo.current?.value ?? ''
    if (naTela && naTela !== valor) muda(naTela)
    if (revela) {
      setOcupado(true)
      try {
        const v = await revela()
        if (v === null) return
        muda(v)
      } finally {
        setOcupado(false)
      }
    }
    setVisto(true)
  }

  return (
    <span className="inpgrupo">
      <input
        {...resto}
        ref={campo}
        className={'inp' + (className ? ' ' + className : '')}
        type={visto ? 'text' : 'password'}
        spellCheck={false}
        value={valor}
        onChange={(e) => muda(e.target.value)}
      />
      <button
        type="button"
        className="ibtn ico olho"
        aria-pressed={visto}
        disabled={ocupado}
        title={visto ? t('Esconder') : t('Mostrar')}
        onClick={() => {
          troca().catch(() => undefined)
        }}
      >
        <IconeOlho aberto={!visto} />
        <span className="sr-only">{t('Mostrar {{campo}}', { campo: rotulo.toLowerCase() })}</span>
      </button>
    </span>
  )
}
