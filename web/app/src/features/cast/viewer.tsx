import type { ReactNode } from 'react'
import { alternaLib, jaLib, type TipoElenco } from './cast-state'
import type { ItemElenco } from '@/shared/state/guide'
import { IMG } from '@/shared/lib/media'
import { useApp, useVocab } from '@/shared/state/state'
import { LAPIS } from '@/shared/edit/inline'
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
  return (
    <button
      type="button"
      id={id}
      className={'btn sec libbtn' + (on ? ' on' : '')}
      aria-pressed={on}
      onClick={() => aviso(alternaLib(tp, x) ? 'Liberado para a ' + vmin('mesa') : 'Tirado da ' + vmin('mesa'), 'ok')}
    >
      {on ? '✓ Liberado para a ' + vmin('mesa') : 'Liberar para a ' + vmin('mesa')}
    </button>
  )
}

export function ChipLiberar({ tp, x }: Readonly<{ tp: TipoElenco; x: ItemElenco }>) {
  const { vmin } = useVocab()
  const on = useApp((e) => jaLib(tp, x, e.mesaBruta))
  const titulo = on
    ? 'Os ' + vmin('jogadores') + ' veem. Clique para tirar.'
    : 'Os ' + vmin('jogadores') + ' não veem. Clique para liberar.'
  return (
    <button
      type="button"
      className={'chip btn' + (on ? ' g' : '')}
      data-ellib={x.id}
      aria-pressed={on}
      title={titulo}
      onClick={(e) => {
        e.stopPropagation()
        aviso(alternaLib(tp, x) ? 'Liberado para a ' + vmin('mesa') : 'Tirado da ' + vmin('mesa'), 'ok')
      }}
    >
      {on ? '✓ na ' + vmin('mesa') : 'liberar'}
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
  const texto = String((tp === 'pistas' ? x.texto : x.desc) ?? '')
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
