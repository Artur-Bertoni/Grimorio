import { useState } from 'react'
import { dicaDoTema } from '../immersion'
import { useManifesto } from '../immersion/registry'

export function Carregando({ className = 'telacarrega' }: Readonly<{ className?: string }>) {
  const m = useManifesto()
  const [semente] = useState(Math.random)
  return (
    <div className={className + ' carrega-tema'} aria-busy="true" role="status" aria-label={m.rotulos.carregando} data-materia={m.materia}>
      <i className="ctfig" aria-hidden="true"><i /><i /><i /></i>
      <p className="ctdica" aria-hidden="true">{dicaDoTema(semente)}</p>
    </div>
  )
}
