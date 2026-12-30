import { t as traduz } from '@/shared/i18n/i18n'
import { AnimatePresence, motion } from 'motion/react'
import { useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { useNivel } from '@/motion/level'
import { BotaoGuia } from './guide-button'
import { IconeOlho } from './icons'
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
  sensivel?: boolean
  modo?: 'tel' | 'email' | 'text' | 'numeric'
  antes?: ReactNode
}

function BotaoOlho({ rotulo, visto, troca }: Readonly<{ rotulo: string; visto: boolean; troca: () => void }>) {
  return (
    <button
      type="button"
      className="ibtn ico olho"
      aria-pressed={visto}
      title={visto ? traduz('Esconder') : traduz('Mostrar')}
      onClick={troca}
    >
      <IconeOlho aberto={!visto} />
      <span className="sr-only">{traduz('Mostrar {{rotulo}}', { rotulo: rotulo.toLowerCase() })}</span>
    </button>
  )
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
  sensivel,
  modo,
  antes,
}: Readonly<PropsCampo>) {
  const gerado = useId()
  const [visto, setVisto] = useState(false)
  const id = idFixo ?? gerado
  const descr = [dica ? id + '-d' : '', erro ? id + '-e' : ''].filter(Boolean).join(' ') || undefined
  const grupo = !!(sensivel || antes || tipo === 'password')
  const senha = tipo === 'password'
  const comOlho = sensivel || senha
  const entradaRef = useRef<HTMLInputElement | null>(null)
  const entrada = (
    <input
      ref={(el) => {
        entradaRef.current = el
        if (typeof campoRef === 'function') campoRef(el)
        else if (campoRef) campoRef.current = el
      }}
      id={idFixo}
      className="inp"
      type={senha && visto ? 'text' : tipo}
      inputMode={modo}
      autoComplete={auto ?? 'off'}
      maxLength={max}
      value={valor}
      placeholder={placeholder}
      aria-labelledby={grupo ? id + '-r' : undefined}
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
  )
  return (
    <label className={className}>
      <span className="frotx" id={grupo ? id + '-r' : undefined}>
        {rotulo}
        {obrig && (
          <span className="obrig" aria-hidden="true">
            *
          </span>
        )}
      </span>
      {grupo ? (
        <span className="inpgrupo" data-oculto={sensivel && !senha && !visto ? '' : undefined}>
          {antes}
          {entrada}
          {comOlho && (
            <BotaoOlho
              rotulo={rotulo}
              visto={visto}
              troca={() => {
                const naTela = entradaRef.current?.value ?? ''
                if (senha && naTela && naTela !== valor) muda(naTela)
                setVisto((v) => !v)
              }}
            />
          )}
        </span>
      ) : (
        entrada
      )}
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
