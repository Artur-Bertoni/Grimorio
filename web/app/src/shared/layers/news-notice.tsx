import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ULTIMA_NOVIDADE } from 'virtual:novidades'
import { lojaApp, marcaTourVisto, tourVisto, useApp } from '@/shared/state/state'
import { criaLoja, useLoja } from '@/shared/state/store'
import { useNivel } from '@/motion/level'
import { desloca, transicao, DUR } from '@/motion/tokens'
import { lojaTour } from '@/tour/state'
import { anunciar } from './layers'

/* ---------- AVISO DE NOVIDADES ---------- */

const ESPERA_AO_ABRIR = 1200

const lojaMostra = criaLoja({ n: 0 })
const lojaNaTela = criaLoja({ na: false })

export function useNovidadeNaTela(): boolean {
  return useLoja(lojaNaTela, (e) => e.na)
}

export function mostraNovidades(): void {
  lojaMostra.set((e) => ({ n: e.n + 1 }))
}

function Estrela() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z" />
    </svg>
  )
}

export function AvisoDeNovidades() {
  const nivel = useNivel()
  const eu = useApp((e) => e.eu)
  const pronto = useApp((e) => e.fase === 'pronto')
  const guiaAberto = useLoja(lojaTour, (e) => !!e.aberto)
  const [mostra, setMostra] = useState(false)
  const forca = useLoja(lojaMostra, (e) => e.n)
  const uid = eu?.id

  useEffect(() => {
    if (forca && ULTIMA_NOVIDADE) setMostra(true)
  }, [forca])

  useEffect(() => {
    if (!ULTIMA_NOVIDADE || !uid || !pronto || guiaAberto) return undefined
    const chave = 'novidades-' + ULTIMA_NOVIDADE.id
    if (tourVisto(chave)) return undefined
    const t = setTimeout(() => {
      const contaNova = !lojaApp.get().eu?.toursVistos?.length
      marcaTourVisto(chave)
      if (contaNova) return
      setMostra(true)
      anunciar('O Grimório tem novidades: ' + ULTIMA_NOVIDADE?.titulo)
    }, ESPERA_AO_ABRIR)
    return () => clearTimeout(t)
  }, [uid, pronto, guiaAberto])

  useEffect(() => {
    lojaNaTela.set({ na: mostra })
  }, [mostra])

  const fecha = () => setMostra(false)

  return (
    <AnimatePresence>
      {mostra && ULTIMA_NOVIDADE && (
        <motion.aside
          className="novaviso"
          aria-label="Novidades"
          initial={{ opacity: 0, ...desloca(nivel, { x: 24 }) }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, ...desloca(nivel, { x: 24 }), transition: transicao(nivel, DUR.curta) }}
          transition={transicao(nivel, DUR.tela)}
        >
          <a href="/novidades" onClick={fecha}>
            <span className="nvic">
              <Estrela />
            </span>
            <span className="nvtx">
              <b>O Grimório tem novidades</b>
              <span>{ULTIMA_NOVIDADE.titulo}</span>
              <small>Ver o que mudou</small>
            </span>
          </a>
          <button
            type="button"
            className="btn fant m ico"
            aria-label="Fechar aviso de novidades"
            title="Fechar"
            onClick={fecha}
          >
            ✕
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
