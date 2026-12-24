import type { ReactNode } from 'react'

export function ColunaComPrevia({
  rotulo,
  previa,
  children,
}: Readonly<{ rotulo: string; previa: ReactNode; children: ReactNode }>) {
  return (
    <div className="colprev">
      <div className="colcoluna">{children}</div>
      <aside className="colprevia" aria-label={rotulo} data-monta>
        <p className="eyebrow m0">{rotulo}</p>
        {previa}
      </aside>
    </div>
  )
}
