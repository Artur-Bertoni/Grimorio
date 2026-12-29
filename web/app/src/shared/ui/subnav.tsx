import { motion } from 'motion/react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Direcao } from '@/shared/navigation/routes'
import { useNivel } from '@/motion/level'
import { mola } from '@/motion/tokens'

type ItemSub = { id: string; rotulo: ReactNode }

type Props = {
  rotulo: string
  itens: readonly ItemSub[]
  atual: string
  vai: (id: string) => void
  traco: string
  dado: string
}

export function SubNav({ rotulo, itens, atual, vai, traco, dado }: Readonly<Props>) {
  const nivel = useNivel()
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const nav = ref.current
    const b = nav?.querySelector<HTMLElement>('[aria-current=page]')
    if (!nav || !b || nav.scrollWidth <= nav.clientWidth) return
    const fora = b.offsetLeft < nav.scrollLeft || b.offsetLeft + b.offsetWidth > nav.scrollLeft + nav.clientWidth
    if (fora)
      nav.scrollTo({
        left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2,
        behavior: nivel === 'completo' ? 'smooth' : 'instant',
      })
  }, [atual, nivel])
  useLayoutEffect(() => {
    const nav = ref.current
    if (!nav) return
    const mede = () => {
      const sobra = nav.scrollWidth - nav.clientWidth
      nav.classList.toggle('mais-dir', sobra > 1 && nav.scrollLeft < sobra - 1)
      nav.classList.toggle('mais-esq', sobra > 1 && nav.scrollLeft > 1)
    }
    mede()
    nav.addEventListener('scroll', mede, { passive: true })
    const ro = new ResizeObserver(mede)
    ro.observe(nav)
    return () => {
      nav.removeEventListener('scroll', mede)
      ro.disconnect()
    }
  }, [itens])
  return (
    <nav className="mesanav" aria-label={rotulo} ref={ref}>
      {itens.map((s) => (
        <button
          key={s.id}
          type="button"
          {...{ ['data-' + dado]: s.id }}
          aria-current={s.id === atual ? 'page' : undefined}
          onClick={() => {
            if (s.id !== atual) vai(s.id)
          }}
        >
          {s.id === atual && (
            <motion.i layoutId={traco} className="subtraco" aria-hidden="true" transition={mola(nivel, 'firme')} />
          )}
          <span className="subrot">{s.rotulo}</span>
        </button>
      ))}
    </nav>
  )
}

const PARADA: Direcao = { tipo: 'nenhuma' }

export function useDirecaoSub(ids: readonly string[], atual: string): Direcao {
  const [t, setT] = useState({ atual, dir: PARADA })
  if (t.atual !== atual) {
    setT({ atual, dir: { tipo: 'lado', sinal: ids.indexOf(atual) > ids.indexOf(t.atual) ? 1 : -1 } })
  }
  return t.atual === atual ? t.dir : PARADA
}
