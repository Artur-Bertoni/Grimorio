import type { ReactNode } from 'react'
import { alternaLib, jaLib, type TipoElenco } from './cast-state'
import type { ItemElenco } from '@/shared/state/guide'
import { IMG } from '@/shared/lib/media'
import { useApp, useVocab } from '@/shared/state/state'
import { LAPIS } from '@/shared/edit/inline'
import { IconeOlho } from '@/shared/ui/icons'
import { aviso, janela } from '@/shared/layers/layers'

/* ---------- TELA CHEIA ---------- */

export function projetar(src: string, legenda = '', o: { origem?: Element | null; extra?: ReactNode } = {}): void {
  janela(
    legenda ? 'Imagem: ' + legenda : 'Imagem em tela cheia',
    (fechar) => (
      <>
        <img src={IMG(src)} alt={legenda || 'Imagem em tela cheia'} />
        {legenda && <div className="cap">{legenda}</div>}
        <div className="projbar">
          {o.extra}
          <button type="button" className="btn sec" data-close onClick={fechar}>
            Fechar
          </button>
        </div>
      </>
    ),
    { projecao: src, origem: o.origem },
  )
}

/* ---------- LIBERAR ---------- */

function BotaoLiberar({ tp, x, id }: Readonly<{ tp: TipoElenco; x: ItemElenco; id?: string }>) {
  const { vmin } = useVocab()
  const on = useApp((e) => jaLib(tp, x, e.mesaBruta))
  const j = vmin('jogadores')
  return (
    <button
      type="button"
      id={id}
      className={'btn sec libbtn' + (on ? ' on' : '')}
      aria-pressed={on}
      title={on ? 'Os ' + j + ' veem. Clique para esconder.' : 'Só você vê. Clique para mostrar.'}
      onClick={() => aviso(alternaLib(tp, x) ? 'Os ' + j + ' veem ' + x.nome : x.nome + ' escondido dos ' + j, 'ok')}
    >
      <IconeOlho aberto={on} />
      Mostrar aos {j}
    </button>
  )
}

export function OlhoLiberar({ tp, x }: Readonly<{ tp: TipoElenco; x: ItemElenco }>) {
  const { vmin } = useVocab()
  const on = useApp((e) => jaLib(tp, x, e.mesaBruta))
  const j = vmin('jogadores')
  const titulo = on ? 'Os ' + j + ' veem. Clique para esconder.' : 'Só você vê. Clique para mostrar.'
  return (
    <button
      type="button"
      className={'ibtn ico olholib' + (on ? ' on' : '')}
      data-ellib={x.id}
      data-tp={tp}
      aria-pressed={on}
      aria-label={'Mostrar aos ' + j + ': ' + x.nome}
      title={titulo}
      onClick={(e) => {
        e.stopPropagation()
        aviso(alternaLib(tp, x) ? 'Os ' + j + ' veem ' + x.nome : x.nome + ' escondido dos ' + j, 'ok')
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <IconeOlho aberto={on} />
    </button>
  )
}

/* ---------- ITEM DO ELENCO ---------- */

type OpcoesItem = { origem?: Element | null; editar?: () => void; tiraDaSessao?: () => void }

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
  const segredo = typeof x.segredo === 'string' ? x.segredo : ''
  const mostra = (e: { currentTarget: Element }) => projetar(img, x.nome, { origem: e.currentTarget })
  return (
    <div className={'itemel' + (tp === 'pistas' ? ' largo' : '')}>
      {img && (
        <button type="button" className="itemimg" aria-label={'Mostrar em tela cheia: ' + x.nome} onClick={mostra}>
          <img src={IMG(img)} alt={'Imagem de ' + x.nome} />
        </button>
      )}
      <div className="itemtx">
        {texto ? <p className="lead sectxt m0">{texto}</p> : <p className="muted sm m0">Sem descrição ainda.</p>}
        {segredo && (
          <div className="segredo">
            <span className="lb">Só você vê</span>
            <span className="sectxt">{segredo}</span>
          </div>
        )}
        <div className="addrow">
          {img && (
            <button type="button" className="btn" data-proj onClick={(e) => mostra(e)}>
              Mostrar em tela cheia
            </button>
          )}
          <BotaoLiberar tp={tp} x={x} id="itLib" />
          {o.editar && (
            <button
              type="button"
              className="btn sec ico"
              id="itEd"
              title="Editar"
              aria-label="Editar"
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
              Tirar desta {vmin('sessao')}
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

/* ---------- FICHAS EM IMAGEM ---------- */

export function abrirFichasP(p: ItemElenco, titulo: string, origem?: Element | null): void {
  const fichas = Array.isArray(p.fichas) ? (p.fichas as string[]) : []
  janela(
    titulo + ' · ' + p.nome,
    () => (
      <>
        <div className="imgrow">
          {fichas.map((f, i) => (
            <button
              key={f + i}
              type="button"
              className="fichaimg"
              aria-label={'Abrir a imagem ' + (i + 1) + ' em tela cheia'}
              onClick={(e) => projetar(f, p.nome, { origem: e.currentTarget })}
            >
              <img src={IMG(f)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
        <p className="sm muted mt-3">Clique para abrir em tela cheia.</p>
      </>
    ),
    { larga: true, origem },
  )
}
