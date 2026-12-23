import { useEffect, useRef } from 'react'
import { animate } from 'motion/react'
import { useNivel } from './level'
import { CURVA, duracao } from './tokens'

type Props = { valor: number; formato?: (n: number) => string; className?: string }

const INTEIRO = (n: number) => String(Math.round(n))

export function Contador({ valor, formato = INTEIRO, className }: Readonly<Props>) {
  const ref = useRef<HTMLSpanElement>(null)
  const anterior = useRef(valor)
  const nivel = useNivel()

  useEffect(() => {
    const el = ref.current
    const de = anterior.current
    anterior.current = valor
    if (!el) return
    const d = duracao(nivel, Math.min(0.6, 0.24 + Math.abs(valor - de) * 0.02))
    if (d === 0 || de === valor) {
      el.textContent = formato(valor)
      return
    }
    const controle = animate(de, valor, {
      duration: d,
      ease: CURVA.move,
      onUpdate: (n) => {
        el.textContent = formato(n)
      },
    })
    return () => controle.stop()
  }, [valor, nivel, formato])

  return (
    <span ref={ref} className={className}>
      {formato(valor)}
    </span>
  )
}
