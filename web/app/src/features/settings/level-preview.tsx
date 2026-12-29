import type { RefObject } from 'react'
import { IconeDados } from '@/shared/ui/icons'

export function PreviaDoNivel({ refDemo, vez }: Readonly<{ refDemo: RefObject<HTMLDivElement | null>; vez: number }>) {
  return (
    <div className="nivel-previa" ref={refDemo} aria-hidden="true" key={vez}>
      <div className="npbloco caixa" data-monta>
        <span className="eyebrow">Cena 1</span>
        <b>A torre ao amanhecer</b>
        <span className="sm muted">O que a mesa encontra primeiro.</span>
      </div>
      <div className="nptoast" data-monta>
        <span className="nptdot" />
        Salvo
      </div>
      <div className="npdado" data-monta>
        <IconeDados />
        <b>18</b>
      </div>
    </div>
  )
}
