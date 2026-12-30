import { doSite } from '@/shared/i18n/site'
import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLoja } from '@/shared/state/store'
import { lojaDespertar } from '@/shared/state/wakeup'
import { useManifesto } from '@/immersion/registry'
import { revelaTexto } from '@/immersion/text-reveal'
import { useNivel } from '@/motion/level'
import { DUR, transicao } from '@/motion/tokens'
import { focar } from './focus'
import { lojaCamadas } from './layers'

/* ---------- DESPERTAR ---------- */

function Circulo() {
  return (
    <svg className="despcirculo" viewBox="0 0 48 48" aria-hidden="true">
      <circle className="trilho" cx="24" cy="24" r="20" />
      <circle className="arco" cx="24" cy="24" r="20" pathLength={100} />
      <circle className="arco dois" cx="24" cy="24" r="14" pathLength={100} />
    </svg>
  )
}

function Texto() {
  const m = useManifesto()
  const raiz = useRef<HTMLDivElement>(null)
  const tit = useRef<HTMLParagraphElement>(null)

  useLayoutEffect(() => {
    if (tit.current) void revelaTexto(tit.current, m.revela, 1200)
  }, [m])

  useEffect(() => {
    const fundo = document.getElementById('fundo')
    const antes = document.activeElement
    if (fundo) fundo.inert = true
    focar(raiz.current)
    return () => {
      if (fundo) fundo.inert = lojaCamadas.get().lista.some((c) => c.tipo === 'janela')
      if (antes instanceof HTMLElement && antes.isConnected) antes.focus({ preventScroll: true })
    }
  }, [])

  return (
    <div className="desptexto" ref={raiz} tabIndex={-1}>
      <Circulo />
      <p className="desptit" ref={tit}>
        {m.rotulos.despertando}…
      </p>
      <p className="despsub">
        {t('Quando a mesa fica vazia, o Grimório tira um cochilo. Ele já está acordando, leva só uns segundos.')}
      </p>
      <p className="despapoio">
        {frase(
          t(
            '<1>Por enquanto, manter o Grimório acordado o tempo todo custa mais do que o projeto consegue pagar.</1> Com o apoio de quem joga, essa espera pode acabar para todo mundo.',
          ),
          [(x) => <b>{x}</b>],
        )}
      </p>
      <a className="btn sec m" href={doSite('/sobre#apoie')} target="_blank" rel="noopener">
        {t('Apoiar o Grimório')}
      </a>
    </div>
  )
}

export function Despertar() {
  const acordando = useLoja(lojaDespertar, (e) => e.acordando)
  const nivel = useNivel()
  return (
    <AnimatePresence>
      {acordando && (
        <motion.div
          className="despertar"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: transicao(nivel, DUR.painel) }}
          transition={transicao(nivel, DUR.longa)}
        >
          <Texto />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
