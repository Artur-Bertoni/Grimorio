import type { ButtonHTMLAttributes } from 'react'
import { menu } from '@/shared/layers/layers'
import { IconeMais } from './icons'

export type AcaoDoItem = {
  rotulo: string
  faz: (ancora: HTMLElement) => void
  dica?: string
  perigo?: boolean
  desligado?: boolean
}

type Props = {
  nome: string
  acoes: (AcaoDoItem | false | null | undefined)[]
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'>

export function abreAcoes(ancora: HTMLElement, titulo: string, acoes: Props['acoes']): void {
  const lista = acoes.filter((a): a is AcaoDoItem => !!a)
  menu(
    ancora,
    titulo,
    lista.map((a, i) => ({
      valor: String(i),
      rotulo: a.rotulo,
      dica: a.dica,
      perigo: a.perigo,
      desligado: a.desligado,
    })),
    (v) => lista[Number(v)]?.faz(ancora),
  )
}

export function BotaoMais({ nome, acoes, className, ...resto }: Readonly<Props>) {
  if (!acoes.some(Boolean)) return null
  return (
    <button
      {...resto}
      type="button"
      className={'tbtn ico mais' + (className ? ' ' + className : '')}
      aria-haspopup="menu"
      aria-expanded="false"
      title="Mais ações"
      aria-label={'Mais ações: ' + nome}
      onClick={(e) => {
        e.stopPropagation()
        abreAcoes(e.currentTarget, nome, acoes)
      }}
    >
      <IconeMais />
    </button>
  )
}
