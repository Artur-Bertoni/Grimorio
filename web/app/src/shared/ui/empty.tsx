import type { ReactNode } from 'react'
import { frasesDoVazio } from '@/immersion'
import { useManifesto } from '@/immersion/registry'

type Props = { chave: string; children: ReactNode; className?: string; monta?: boolean; acao?: ReactNode }

export function Vazio({ chave, children, className, monta, acao }: Readonly<Props>) {
  const m = useManifesto()
  const frase = m.vazio.length ? frasesDoVazio(chave) : ''
  return (
    <div
      className={'empty' + (className ? ' ' + className : '')}
      data-materia={m.materia}
      data-monta={monta ? '' : undefined}
    >
      <i className="vzfig" aria-hidden="true">
        <i />
        <i />
      </i>
      {frase && <span className="vzfrase">{frase}</span>}
      <p className="vztexto">{children}</p>
      {acao && <div className="vzacao">{acao}</div>}
    </div>
  )
}
