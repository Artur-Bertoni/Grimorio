import { t as traduz } from '@/shared/i18n/i18n'
import { emite } from '@/immersion/bus'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { lojaSalvo } from '@/shared/state/saving'
import { useLoja } from '@/shared/state/store'
import { useNivel } from '@/motion/level'
import { CURVA, DUR } from '@/motion/tokens'

const TEXTO: Record<string, string> = {
  vazio: '',
  get salvando() {
    return traduz('Salvando…')
  },
  get salvo() {
    return traduz('Salvo')
  },
  get erro() {
    return traduz('Não salvou')
  },
}

export function SalvoStatus() {
  const { estado, n } = useLoja(lojaSalvo, (e) => e)
  const nivel = useNivel()
  const anda = nivel !== 'desligado'

  useEffect(() => {
    if (estado !== 'salvo') return
    emite('salvou')
    const t = setTimeout(() => {
      if (lojaSalvo.get().n === n) lojaSalvo.set({ estado: 'vazio' })
    }, 2600)
    return () => clearTimeout(t)
  }, [estado, n])

  return (
    <span
      className={'savest ' + estado}
      id="saveSt"
      role="status"
      aria-live="polite"
      title={traduz('Estado da gravação das suas mudanças')}
    >
      <span className="svico" aria-hidden="true">
        <AnimatePresence initial={false} mode="popLayout">
          {estado === 'salvo' && (
            <motion.svg
              key="ok"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={anda ? { opacity: 0, scale: 0.6 } : false}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: anda ? DUR.media : 0, ease: CURVA.entra }}
            >
              <motion.path
                d="M3.5 8.5 6.5 11.5 12.5 4.5"
                initial={anda ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={{ duration: anda ? DUR.tela : 0, ease: CURVA.move, delay: anda ? 0.06 : 0 }}
              />
            </motion.svg>
          )}
          {(estado === 'salvando' || estado === 'erro') && (
            <motion.i
              key="ponto"
              className="svdot"
              initial={anda ? { opacity: 0, scale: 0.4 } : false}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.4 }}
              transition={{ duration: anda ? DUR.curta : 0 }}
            />
          )}
        </AnimatePresence>
      </span>
      <span className="svtx">{TEXTO[estado]}</span>
    </span>
  )
}
