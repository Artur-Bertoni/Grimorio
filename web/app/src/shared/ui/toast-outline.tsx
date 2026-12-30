import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { caminhoDoContorno, type Cantos } from '@/shared/lib/outline-path'

/* ---------- TRACO DO TEMPO EM VOLTA DO AVISO ---------- */

function mede(aviso: HTMLElement): string {
  const s = getComputedStyle(aviso)
  const px = (v: string): number => Number.parseFloat(v) || 0
  const chanfro = /bevel/.test(s.getPropertyValue('corner-shape') + s.getPropertyValue('corner-top-left-shape'))
  const cantos: Cantos = [
    px(s.borderTopLeftRadius),
    px(s.borderTopRightRadius),
    px(s.borderBottomRightRadius),
    px(s.borderBottomLeftRadius),
  ]
  return caminhoDoContorno(aviso.offsetWidth, aviso.offsetHeight, cantos, chanfro)
}

export function ContornoDoAviso({ duracao, repete }: Readonly<{ duracao: number; repete?: boolean }>) {
  const ref = useRef<SVGSVGElement>(null)
  const [d, setD] = useState('')
  useLayoutEffect(() => {
    const aviso = ref.current?.parentElement
    if (!aviso) return
    const ajusta = () => setD(mede(aviso))
    ajusta()
    const ro = new ResizeObserver(ajusta)
    ro.observe(aviso, { box: 'border-box' })
    const mo = new MutationObserver(ajusta)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema', 'data-estilo'] })
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [])
  const tempo: CSSProperties = {
    animationDuration: duracao + 'ms',
    animationIterationCount: repete ? 'infinite' : undefined,
  }
  return (
    <>
      <svg ref={ref} className="tcontorno" aria-hidden="true">
        {d && <path d={d} pathLength={100} style={tempo} />}
      </svg>
      {d && (
        <span
          className="tarefaponta tponta"
          style={{ ...tempo, offsetPath: `path("${d}") border-box` }}
          aria-hidden="true"
        />
      )}
    </>
  )
}
