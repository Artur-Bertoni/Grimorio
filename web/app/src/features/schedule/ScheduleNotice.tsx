import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { api } from '@/shared/lib/api'
import { dataEHora, quantoFalta } from '@/shared/lib/when'
import { anunciar } from '@/shared/layers/layers'
import { mostraQuandoLivre, respondeNaEntrada, soltaAVez } from '@/shared/layers/notice-queue'
import { navega } from '@/shared/navigation/navigation'
import { useApp } from '@/shared/state/state'
import { criaLoja, gravarLocal, lerLocal, useLoja } from '@/shared/state/store'
import { IconeCalendario } from '@/shared/ui/date-picker'
import { IconeFechar } from '@/shared/ui/icons'
import { useNivel } from '@/motion/level'
import { desloca, DUR, transicao } from '@/motion/tokens'
import { t } from '@/shared/i18n/i18n'
import { ouveAgendaDaConta } from '@/features/social/social-state'
import { lojaMinhaAgenda } from './schedule-state'
import { avisoDaAgenda, chaveDoAviso, type Proximo } from './schedule-notice'

/* ---------- AVISO DA PROXIMA SESSAO ---------- */

const ESPERA_AO_ABRIR = 1300
const VISTOS = 'grim_agenda_vistos'

const lojaMostra = criaLoja<{ x: Proximo | null }>({ x: null })

export function mostraAgenda(): void {
  const quando = new Date(Date.now() + 26 * 3_600_000).toISOString()
  lojaMostra.set({
    x: {
      id: 0,
      campanhaId: 0,
      campanha: t('A Cripta Esquecida'),
      titulo: t('Sessão 4'),
      quando,
      minha: '',
      mestre: false,
    },
  })
}

function vistos(): string[] {
  try {
    const l: unknown = JSON.parse(lerLocal(VISTOS) || '[]')
    return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

async function busca(): Promise<Proximo | null> {
  const l = await api<Proximo[]>('/api/eu/agenda')
  const lista = Array.isArray(l) ? l : []
  const por: Record<number, string> = {}
  for (const p of lista) por[p.campanhaId] ??= p.quando
  lojaMinhaAgenda.set({ por })
  return avisoDaAgenda(lista, vistos(), Date.now())
}

export function AvisoDaAgenda() {
  const nivel = useNivel()
  const uid = useApp((e) => e.eu?.id)
  const pronto = useApp((e) => e.fase === 'pronto')
  const [x, setX] = useState<Proximo | null>(null)
  const [vez, setVez] = useState(0)
  const mostra = useLoja(lojaMostra, (e) => e.x)

  useEffect(() => ouveAgendaDaConta(() => setVez((v) => v + 1)), [])
  useEffect(() => {
    if (mostra) setX(mostra)
  }, [mostra])

  useEffect(() => {
    if (!uid || !pronto) return undefined
    const r = setTimeout(
      () => {
        busca()
          .then((p) => {
            const poe = () => {
              if (!p) return
              gravarLocal(VISTOS, JSON.stringify([...vistos(), chaveDoAviso(p, Date.now())].slice(-40)))
              setX(p)
              anunciar(p.campanha + ': ' + p.titulo + ', ' + dataEHora(Date.parse(p.quando)))
            }
            if (!vez) respondeNaEntrada(uid, 'agenda', p ? poe : null)
            else if (p) mostraQuandoLivre(uid, 'agenda', poe)
          })
          .catch(() => {
            if (!vez) respondeNaEntrada(uid, 'agenda', null)
          })
      },
      vez ? 300 : ESPERA_AO_ABRIR,
    )
    return () => clearTimeout(r)
  }, [uid, pronto, vez])

  useEffect(() => {
    if (!x) soltaAVez('agenda')
  }, [x])

  const fecha = () => {
    setX(null)
    lojaMostra.set({ x: null })
  }
  const ms = x ? Date.parse(x.quando) : 0

  return (
    <AnimatePresence>
      {x && (
        <motion.aside
          className="novaviso agaviso"
          aria-label={t('Próxima sessão')}
          initial={{ opacity: 0, ...desloca(nivel, { x: 24 }) }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, ...desloca(nivel, { x: 24 }), transition: transicao(nivel, DUR.curta) }}
          transition={transicao(nivel, DUR.tela)}
        >
          <button
            type="button"
            className="agabre"
            onClick={() => {
              fecha()
              if (x.campanhaId)
                navega({
                  tela: 'campanha',
                  cid: x.campanhaId,
                  view: x.mestre ? 'home' : 'diario',
                  sub: '',
                  extra: '',
                })
            }}
          >
            <span className="nvic">
              <IconeCalendario />
            </span>
            <span className="nvtx">
              <b>
                {x.titulo}: {quantoFalta(ms, Date.now())}
              </b>
              <span>
                {x.campanha} · {dataEHora(ms)}
              </span>
              <small>{x.minha || x.mestre ? t('Ver quem vai') : t('Dizer se você vai')}</small>
            </span>
          </button>
          <button
            type="button"
            className="btn fant m ico"
            aria-label={t('Fechar o aviso')}
            title={t('Fechar')}
            onClick={fecha}
          >
            <IconeFechar />
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
