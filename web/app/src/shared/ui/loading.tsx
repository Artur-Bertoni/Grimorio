import { useState } from 'react'
import { dicaDoTema } from '@/immersion'
import { useManifesto } from '@/immersion/registry'

const LINHAS = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6']

export function CarregandoLista({ linhas = 3, rotulo = 'Carregando' }: Readonly<{ linhas?: number; rotulo?: string }>) {
  return (
    <div className="esqlista" role="status" aria-label={rotulo}>
      {LINHAS.slice(0, linhas).map((id) => (
        <span key={id} className="esqueleto esqlinha" aria-hidden="true" />
      ))}
    </div>
  )
}

export function Carregando({ className = 'telacarrega' }: Readonly<{ className?: string }>) {
  const m = useManifesto()
  const [semente] = useState(Math.random)
  return (
    <div
      className={className + ' carrega-tema'}
      aria-busy="true"
      role="status"
      aria-label={m.rotulos.carregando}
      data-materia={m.materia}
    >
      <i className="ctfig" aria-hidden="true">
        <i />
        <i />
        <i />
      </i>
      <p className="ctdica" aria-hidden="true">
        {dicaDoTema(semente)}
      </p>
    </div>
  )
}
