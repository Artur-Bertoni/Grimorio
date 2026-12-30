import { useEffect, useRef, useState, type ReactNode } from 'react'
import { alternaLib, jaLib, type TipoElenco } from './cast-state'
import type { ItemElenco } from '@/shared/state/guide'
import { IMG } from '@/shared/lib/media'
import { useApp, useVocab } from '@/shared/state/state'
import { LAPIS } from '@/shared/edit/inline'
import { IconeOlho } from '@/shared/ui/icons'
import { aviso, janela } from '@/shared/layers/layers'
import { focar } from '@/shared/layers/focus'
import { navega } from '@/shared/navigation/navigation'
import { t } from '@/shared/i18n/i18n'
import { useMedia } from '@/shared/lib/viewport'

/* ---------- TELA CHEIA ---------- */

type OpcoesProjecao = {
  origem?: Element | null
  so?: boolean
  extra?: (fechar: () => void) => ReactNode
}

const SEM_MOUSE = '(hover: none)'
const TEMPO_DA_DICA = 3600

function ComoFechar() {
  const toque = useMedia(SEM_MOUSE)
  const [foi, setFoi] = useState(false)
  useEffect(() => {
    const espera = setTimeout(() => setFoi(true), TEMPO_DA_DICA)
    return () => clearTimeout(espera)
  }, [])
  return (
    <p className={'projdica' + (foi ? ' foi' : '')} role="status">
      {toque ? (
        t('Volte no aparelho para fechar')
      ) : (
        <>
          <kbd>{t('Esc')}</kbd> {t('fecha')}
        </>
      )}
    </p>
  )
}

function Projetada({
  src,
  legenda,
  o,
  fechar,
}: Readonly<{ src: string; legenda: string; o: OpcoesProjecao; fechar: () => void }>) {
  const [so, setSo] = useState(!!o.so)
  const imagem = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (so) focar(imagem.current)
  }, [so])
  const figura = <img src={IMG(src)} alt={legenda || t('Imagem em tela cheia')} />
  if (so)
    return (
      <>
        <button
          ref={imagem}
          type="button"
          className="projso"
          data-close
          aria-label={t('Fechar a imagem')}
          onClick={fechar}
        >
          {figura}
        </button>
        <ComoFechar />
      </>
    )
  return (
    <>
      {figura}
      {legenda && <div className="cap">{legenda}</div>}
      <div className="projbar">
        <button type="button" className="btn sec" data-close onClick={fechar}>
          {t('Fechar')}
        </button>
        {o.extra?.(fechar)}
        <button type="button" className="btn sec" data-projso onClick={() => setSo(true)}>
          {t('Só a imagem')}
        </button>
      </div>
      <ComoFechar />
    </>
  )
}

export function projetar(src: string, legenda = '', o: OpcoesProjecao = {}): void {
  janela(
    legenda ? t('Imagem: {{legenda}}', { legenda }) : t('Imagem em tela cheia'),
    (fechar) => <Projetada src={src} legenda={legenda} o={o} fechar={fechar} />,
    { projecao: src, origem: o.origem },
  )
}

/* ---------- LIBERAR ---------- */

export function BotaoLiberar({ tp, x, id }: Readonly<{ tp: TipoElenco; x: ItemElenco; id?: string }>) {
  const { vmin } = useVocab()
  const on = useApp((e) => jaLib(tp, x, e.mesaBruta))
  const j = vmin('jogadores')
  return (
    <button
      type="button"
      id={id}
      className={'btn sec libbtn' + (on ? ' on' : '')}
      aria-pressed={on}
      title={on ? t('Os {{j}} veem. Clique para esconder.', { j }) : t('Só você vê. Clique para mostrar.')}
      onClick={() =>
        aviso(
          alternaLib(tp, x)
            ? t('Os {{j}} veem {{nome}}', { j, nome: x.nome })
            : t('{{nome}} escondido dos {{j}}', { nome: x.nome, j }),
          'ok',
        )
      }
    >
      <IconeOlho aberto={on} />
      {t('Mostrar aos {{j}}', { j })}
    </button>
  )
}

export function OlhoLiberar({
  tp,
  x,
  garante,
}: Readonly<{ tp: TipoElenco; x: ItemElenco; garante?: () => ItemElenco }>) {
  const { vmin } = useVocab()
  const on = useApp((e) => jaLib(tp, x, e.mesaBruta))
  const j = vmin('jogadores')
  const titulo = on ? t('Os {{j}} veem. Clique para esconder.', { j }) : t('Só você vê. Clique para mostrar.')
  return (
    <button
      type="button"
      className={'ibtn ico olholib' + (on ? ' on' : '')}
      data-ellib={x.id}
      data-tp={tp}
      aria-pressed={on}
      aria-label={t('Mostrar aos {{j}}: {{nome}}', { j, nome: x.nome })}
      title={titulo}
      onClick={(e) => {
        e.stopPropagation()
        aviso(
          alternaLib(tp, garante?.() ?? x)
            ? t('Os {{j}} veem {{nome}}', { j, nome: x.nome })
            : t('{{nome}} escondido dos {{j}}', { nome: x.nome, j }),
          'ok',
        )
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <IconeOlho aberto={on} />
    </button>
  )
}

/* ---------- ITEM DO ELENCO ---------- */

export type OpcoesItem = { origem?: Element | null; editar?: () => void; tiraDaSessao?: () => void }

function CorpoItem({
  tp,
  x,
  o,
  fechar,
}: Readonly<{ tp: TipoElenco; x: ItemElenco; o: OpcoesItem; fechar: () => void }>) {
  const { vmin } = useVocab()
  const img = typeof x.img === 'string' ? x.img : ''
  const bruto = tp === 'pistas' ? x.texto : x.desc
  const texto = typeof bruto === 'string' || typeof bruto === 'number' ? String(bruto) : ''
  const cid = useApp((e) => e.cid)
  const mapaId = Number(x.mapaId) || 0
  const mostra = (e: { currentTarget: Element }) =>
    projetar(img, x.nome, { origem: e.currentTarget, so: tp === 'pistas' })
  return (
    <div className={'itemel' + (tp === 'pistas' ? ' largo' : '')}>
      {img && (
        <button
          type="button"
          className="itemimg"
          aria-label={t('Mostrar em tela cheia: {{nome}}', { nome: x.nome })}
          onClick={mostra}
        >
          <img src={IMG(img)} alt={t('Imagem de {{nome}}', { nome: x.nome })} />
        </button>
      )}
      <div className="itemtx">
        {texto ? <p className="lead sectxt m0">{texto}</p> : <p className="muted sm m0">{t('Sem descrição ainda.')}</p>}
        <div className="addrow">
          {img && (
            <button type="button" className="btn" data-proj onClick={(e) => mostra(e)}>
              {t('Mostrar em tela cheia')}
            </button>
          )}
          <BotaoLiberar tp={tp} x={x} id="itLib" />
          {tp === 'locais' && mapaId > 0 && cid !== null && (
            <button
              type="button"
              className="btn sec"
              id="itMapa"
              onClick={() => {
                fechar()
                navega({ tela: 'campanha', cid, view: 'mapa', sub: String(mapaId), extra: '' })
              }}
            >
              {t('Abrir o {{mapa}}', { mapa: vmin('mapa') })}
            </button>
          )}
          {o.editar && (
            <button
              type="button"
              className="btn sec ico"
              id="itEd"
              title={t('Editar')}
              aria-label={t('Editar')}
              onClick={() => {
                fechar()
                o.editar?.()
              }}
            >
              {LAPIS}
            </button>
          )}
          {o.tiraDaSessao && (
            <button
              type="button"
              className="btn sec"
              id="itTira"
              onClick={() => {
                fechar()
                o.tiraDaSessao?.()
              }}
            >
              {t('Tirar desta {{sessao}}', { sessao: vmin('sessao') })}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function abrirItem(tp: TipoElenco, x: ItemElenco, o: OpcoesItem = {}): void {
  janela(x.nome, (fechar) => <CorpoItem tp={tp} x={x} o={o} fechar={fechar} />, {
    larga: tp === 'pistas',
    origem: o.origem,
  })
}
