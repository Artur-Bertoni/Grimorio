import { useLayoutEffect, type RefObject } from 'react'

const NATIVO =
  typeof CSS !== 'undefined' && (CSS.supports('grid-template-rows', 'masonry') || CSS.supports('display', 'grid-lanes'))

function arranja(g: HTMLElement): void {
  const colunas = getComputedStyle(g).gridTemplateColumns.trim().split(/\s+/).length
  g.classList.toggle('arranjada', colunas > 1)
  for (const s of g.children) {
    if (!(s instanceof HTMLElement)) continue
    if (colunas < 2) {
      s.style.gridRowEnd = ''
      continue
    }
    const mb = Number.parseFloat(getComputedStyle(s).marginBottom) || 0
    s.style.gridRowEnd = 'span ' + Math.ceil((s.offsetHeight + mb) / 4)
  }
}

export function useArranjo(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const g = ref.current
    if (!g || NATIVO) return
    arranja(g)
    let quadro = 0
    const pede = () => {
      cancelAnimationFrame(quadro)
      quadro = requestAnimationFrame(() => arranja(g))
    }
    const ro = new ResizeObserver(pede)
    ro.observe(g)
    for (const s of g.children) ro.observe(s)
    const mo = new MutationObserver(() => {
      for (const s of g.children) ro.observe(s)
      pede()
    })
    mo.observe(g, { childList: true })
    return () => {
      ro.disconnect()
      mo.disconnect()
      cancelAnimationFrame(quadro)
    }
  }, [ref])
}
