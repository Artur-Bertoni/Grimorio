import { t as traduz } from '@/shared/i18n/i18n'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { anunciar } from '@/shared/layers/layers'
import { IconeFechar } from '@/shared/ui/icons'
import { respondeNaEntrada, soltaAVez } from '@/shared/layers/notice-queue'
import { criaLoja, useLoja } from '@/shared/state/store'
import { lojaApp, marcaTourVisto, tourVisto, useApp } from '@/shared/state/state'
import { useNivel } from '@/motion/level'
import { desloca, DUR, transicao } from '@/motion/tokens'
import { lojaTour } from '@/tour/state'
import { aparelho, instalaAgora, rodandoInstalado, useInstalar } from './install'
import { abreInstalar } from './install-window'

/* ---------- AVISO DE INSTALAR ---------- */

const CHAVE = 'aviso-instalar'
const ESPERA_AO_ABRIR = 2500

const lojaMostra = criaLoja({ n: 0 })

export function mostraInstalar(): void {
  lojaMostra.set((e) => ({ n: e.n + 1 }))
}

function IconeInstalar() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M12 3v11m0 0-4-4m4 4 4-4M5 17v3h14v-3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function AvisoDeInstalar() {
  const nivel = useNivel()
  const uid = useApp((e) => e.eu?.id)
  const pronto = useApp((e) => e.fase === 'pronto')
  const guiaAberto = useLoja(lojaTour, (e) => !!e.aberto)
  const forca = useLoja(lojaMostra, (e) => e.n)
  const { pedido, instalado } = useInstalar()
  const [mostra, setMostra] = useState(false)

  useEffect(() => {
    if (forca) setMostra(true)
  }, [forca])

  useEffect(() => {
    if (!uid || !pronto || guiaAberto) return undefined
    if (tourVisto(CHAVE)) {
      respondeNaEntrada(uid, 'instalar', null)
      return undefined
    }
    const t = setTimeout(() => {
      if (!lojaApp.get().eu?.toursVistos?.length) {
        respondeNaEntrada(uid, 'instalar', null)
        return
      }
      if (rodandoInstalado()) {
        marcaTourVisto(CHAVE)
        respondeNaEntrada(uid, 'instalar', null)
        return
      }
      respondeNaEntrada(uid, 'instalar', () => {
        marcaTourVisto(CHAVE)
        setMostra(true)
        anunciar(traduz('Dá para instalar o Grimório como um app.'))
      })
    }, ESPERA_AO_ABRIR)
    return () => clearTimeout(t)
  }, [uid, pronto, guiaAberto])

  useEffect(() => {
    if (instalado) setMostra(false)
  }, [instalado])

  useEffect(() => {
    if (!mostra) soltaAVez('instalar')
  }, [mostra])

  const fecha = () => setMostra(false)
  const noPc = aparelho() === 'computador'

  return (
    <AnimatePresence>
      {mostra && (
        <motion.aside
          className="novaviso instaviso"
          aria-label={traduz('Instalar o Grimório')}
          initial={{ opacity: 0, ...desloca(nivel, { x: 24 }) }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, ...desloca(nivel, { x: 24 }), transition: transicao(nivel, DUR.curta) }}
          transition={transicao(nivel, DUR.tela)}
        >
          <div className="pdcorpo">
            <span className="nvic">
              <IconeInstalar />
            </span>
            <span className="nvtx">
              <b>{traduz('Instale o Grimório')}</b>
              <span>
                {noPc
                  ? traduz('No computador e no celular, ele abre direto, como um app.')
                  : traduz('Ele abre direto da tela inicial, como um app.')}
              </span>
              <span className="pdlinha">
                {pedido && (
                  <button
                    type="button"
                    className="btn m"
                    id="instAviso"
                    onClick={() => {
                      void instalaAgora().then((r) => {
                        if (r === 'aceito') fecha()
                      })
                    }}
                  >
                    {traduz('Instalar')}
                  </button>
                )}
                <button
                  type="button"
                  className={pedido ? 'btn sec m' : 'btn m'}
                  id="instComo"
                  onClick={(e) => {
                    abreInstalar(e.currentTarget)
                    fecha()
                  }}
                >
                  {pedido && noPc ? traduz('No celular') : traduz('Como instalar')}
                </button>
              </span>
            </span>
          </div>
          <button
            type="button"
            className="btn fant m ico"
            aria-label={traduz('Fechar o aviso de instalar')}
            title={traduz('Fechar')}
            onClick={fecha}
          >
            <IconeFechar />
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
