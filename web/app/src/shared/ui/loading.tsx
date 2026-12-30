import { t } from '@/shared/i18n/i18n'
import { useState } from 'react'
import { dicaDoTema } from '@/immersion'
import { useManifesto } from '@/immersion/registry'
import { Logo } from './Logo'

export function CarregandoLista({
  linhas = 3,
  rotulo = t('Carregando'),
}: Readonly<{ linhas?: number; rotulo?: string }>) {
  return (
    <div className={'dadocarrega' + (linhas < 3 ? ' p' : '')} role="status" aria-label={rotulo}>
      <span className="dcdado" aria-hidden="true">
        <Logo solta />
      </span>
      <span className="dcsombra" aria-hidden="true" />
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
