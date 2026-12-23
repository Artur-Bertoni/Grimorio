import { AnimatePresence, motion } from 'motion/react'
import { useId, type ReactNode, type Ref } from 'react'
import { useNivel } from '@/motion/level'
import { BotaoGuia } from './guide-button'
import { CURVA, DUR, duracao } from '@/motion/tokens'

type PropsCabeca = { eyebrow: string; titulo: string; children?: ReactNode }

export function Cabeca({ eyebrow, titulo, children }: Readonly<PropsCabeca>) {
  return (
    <div className="pagehd">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <div className="titlinha">
          <h1 className="page" tabIndex={-1}>
            {titulo}
          </h1>
          <BotaoGuia />
        </div>
      </div>
      {children}
    </div>
  )
}

type PropsCampo = {
  rotulo: string
  valor: string
  muda: (v: string) => void
  obrig?: boolean
  dica?: string
  erro?: string
  placeholder?: string
  campoRef?: Ref<HTMLInputElement>
  aoEnter?: () => void
  tipo?: string
  auto?: string
  className?: string
  id?: string
  max?: number
}

export function Campo({
  rotulo,
  valor,
  muda,
  obrig,
  dica,
  erro,
  placeholder,
  campoRef,
  aoEnter,
  tipo,
  auto,
  className,
  id: idFixo,
  max,
}: Readonly<PropsCampo>) {
  const gerado = useId()
  const id = idFixo ?? gerado
  const descr = [dica ? id + '-d' : '', erro ? id + '-e' : ''].filter(Boolean).join(' ') || undefined
  return (
    <label className={className}>
      <span className="frotx">
        {rotulo}
        {obrig && (
          <span className="obrig" aria-hidden="true">
            *
          </span>
        )}
      </span>
      <input
        ref={campoRef}
        id={idFixo}
        className="inp"
        type={tipo}
        autoComplete={auto ?? 'off'}
        maxLength={max}
        value={valor}
        placeholder={placeholder}
        aria-required={obrig || undefined}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descr}
        onChange={(e) => muda(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && aoEnter) {
            e.preventDefault()
            aoEnter()
          }
        }}
      />
      {dica && (
        <span className="dica" id={id + '-d'}>
          {dica}
        </span>
      )}
      {erro && (
        <span className="dica erro" id={id + '-e'}>
          {erro}
        </span>
      )}
    </label>
  )
}

type PropsAbre = { aberto: boolean; children: ReactNode }

export function Abre({ aberto, children }: Readonly<PropsAbre>) {
  const nivel = useNivel()
  const t = { duration: duracao(nivel, DUR.tela), ease: CURVA.move }
  return (
    <AnimatePresence initial={false}>
      {aberto && (
        <motion.div
          className="abre"
          style={{ overflow: 'hidden' }}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }}
          exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
          transition={t}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
