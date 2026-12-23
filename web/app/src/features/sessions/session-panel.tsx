import { useRef, type KeyboardEvent as EventoTecla, type ReactNode } from 'react'
import { alternaLib, EL, jaLib, type TipoElenco } from '@/features/cast/cast-state'
import { useGuia, type ItemElenco, type SessaoGuia } from '@/shared/state/guide'
import { IMG } from '@/shared/lib/media'
import { caminho, grava } from '@/shared/lib/paths'
import { lojaSessao, mudaSessao, obrigatorios, sessaoAgora, txt, useSessaoUi } from './session-state'
import { useApp, useVocab } from '@/shared/state/state'
import { FimEdicao, ICONE_TIRAR, Lapis, teclaDeLista, teclaDoBloco, TextoNl, useBloco } from '@/shared/edit/inline'
import { editarElenco } from '@/features/cast/cast-forms'
import { adicionarNaSessao, tiraDaSessao } from './session-forms'
import { aviso } from '@/shared/layers/layers'
import { abrirItem } from '@/features/cast/viewer'

/* ---------- CAIXA ---------- */

function Caixa({
  k,
  titulo,
  aberta,
  children,
}: Readonly<{ k: string; titulo: ReactNode; aberta?: boolean; children: ReactNode }>) {
  const atual = useSessaoUi((e) => e.rbox)
  const open = aberta || atual === k
  return (
    <details className="rbox" data-rb={k} open={open}>
      <summary
        onClick={(e) => {
          e.preventDefault()
          lojaSessao.set((x) => ({ ...x, rbox: x.rbox === k ? '' : k }))
        }}
      >
        {titulo}
      </summary>
      {children}
    </details>
  )
}

/* ---------- LISTA EDITAVEL ---------- */

type PropsLista = {
  k: string
  base: string
  itens: readonly string[]
  rotulo: (j: number) => string
  muda: (p: string, v: unknown) => void
  foco?: boolean
}

function ListaEd({ k, base, itens, rotulo, muda, foco }: Readonly<PropsLista>) {
  return (
    <ul>
      {itens.map((x, j) => (
        <li key={j} /* NOSONAR */>
          <span className="nlrow">
            <TextoNl
              nl={base + '.' + j}
              valor={x}
              foco={foco && j === 0}
              rotulo={rotulo(j)}
              muda={(v) => muda(base + '.' + j, v)}
              onKeyDown={(e) => teclaDeLista(e, k, base, itens, j, (nova) => muda(base, nova))}
            />
            <button
              type="button"
              className="nlx"
              aria-label={'Tirar o item ' + (j + 1)}
              onClick={() =>
                muda(
                  base,
                  itens.filter((_, i) => i !== j),
                )
              }
            >
              {ICONE_TIRAR}
            </button>
          </span>
        </li>
      ))}
    </ul>
  )
}

function ListaVista({ itens }: Readonly<{ itens: readonly string[] }>) {
  if (!itens.length) return <p className="muted sm m0">Nada ainda.</p>
  return (
    <ul>
      {itens.map((x, j) => (
        <li key={j} /* NOSONAR */>{x}</li>
      ))}
    </ul>
  )
}

function textos(v: unknown): string[] {
  return Array.isArray(v) ? v.map(txt) : []
}

function semVazios(l: unknown): string[] {
  return textos(l).filter((x) => x.trim())
}

function useCaixaEd(sid: string, qual: string, raiz: React.RefObject<HTMLElement | null>) {
  const k = 'rb:' + qual
  const ed = useBloco(k, raiz, {
    abre: () => {
      const s = sessaoAgora(sid)
      if (!s) return
      const fixos = s.eventosFixos as { lista?: unknown[] }
      const prep = s.prep as { terPronto?: unknown[]; mecanicas?: unknown[] }
      if (qual === 'fixos' && !textos(fixos.lista).length) muda(sid)('eventosFixos.lista', [''])
      if (qual === 'prep') {
        if (!textos(prep.terPronto).length) muda(sid)('prep.terPronto', [''])
        if (!textos(prep.mecanicas).length) muda(sid)('prep.mecanicas', [''])
      }
    },
    limpa: () =>
      mudaSessao(sid, (s) => {
        const fixos = s.eventosFixos as Record<string, unknown>
        const prep = s.prep as Record<string, unknown>
        return {
          ...s,
          eventosFixos: { ...fixos, lista: semVazios(fixos.lista) },
          prep: { ...prep, terPronto: semVazios(prep.terPronto), mecanicas: semVazios(prep.mecanicas) },
        }
      }),
  })
  return { k, ed }
}

function muda(sid: string) {
  return (p: string, v: unknown) => mudaSessao(sid, (s) => grava(s, caminho(p), v))
}

/* ---------- PARTES ---------- */

function Obrigatorios({ s, vai }: Readonly<{ s: SessaoGuia; vai: (cid: string, origem: Element) => void }>) {
  const { vmin } = useVocab()
  const lista = obrigatorios(s)
  return (
    <Caixa k="obrig" titulo="Não pode faltar">
      <div className="rbody">
        {lista.length ? (
          <ul>
            {lista.map((o, i) => (
              <li key={o.cid + i}>
                <button
                  type="button"
                  className="chip b btn"
                  data-act="go"
                  data-c={o.cid}
                  onClick={(e) => vai(o.cid, e.currentTarget)}
                >
                  {o.n}
                </button>{' '}
                {o.texto}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted sm m0">
            Nada marcado como obrigatório. Marque uma {vmin('cena')} ou um item de “Para avançar”.
          </p>
        )}
      </div>
    </Caixa>
  )
}

function Fixos({ s }: Readonly<{ s: SessaoGuia }>) {
  const raiz = useRef<HTMLDivElement>(null)
  const { k, ed } = useCaixaEd(s.id, 'fixos', raiz)
  const fixos = s.eventosFixos as { intro?: string; lista?: unknown[] }
  const lista = textos(fixos.lista)
  const m = muda(s.id)
  return (
    <Caixa k="fixos" titulo="Eventos fixos" aberta={ed}>
      <div // NOSONAR
        className="rbody"
        ref={raiz}
        data-nlb={ed ? k : undefined}
        onKeyDown={ed ? teclaDoBloco : undefined}
      >
        {ed ? (
          <>
            <p className="muted sm m0">
              <TextoNl
                nl="eventosFixos.intro"
                valor={txt(fixos.intro)}
                placeholder="Explicação (opcional)"
                rotulo="Explicação (opcional)"
                muda={(v) => m('eventosFixos.intro', v)}
              />
            </p>
            <ListaEd foco k={k} base="eventosFixos.lista" itens={lista} rotulo={(j) => 'Evento ' + (j + 1)} muda={m} />
            <button
              type="button"
              className="nladd"
              data-nl-add="eventosFixos.lista"
              onClick={() => m('eventosFixos.lista', [...lista, ''])}
            >
              + item
            </button>
            <FimEdicao />
          </>
        ) : (
          <>
            {fixos.intro && <p className="muted sm m0">{fixos.intro}</p>}
            <ListaVista itens={lista} />
            <div className="addrow">
              <Lapis k={k} rotulo="os eventos fixos" />
            </div>
          </>
        )}
      </div>
    </Caixa>
  )
}

function Prep({ s }: Readonly<{ s: SessaoGuia }>) {
  const raiz = useRef<HTMLDivElement>(null)
  const { k, ed } = useCaixaEd(s.id, 'prep', raiz)
  const prep = s.prep as { terPronto?: unknown[]; mecanicas?: unknown[] }
  const ter = textos(prep.terPronto)
  const mec = textos(prep.mecanicas)
  const m = muda(s.id)
  return (
    <Caixa k="prep" titulo="Preparação" aberta={ed}>
      <div // NOSONAR
        className="rbody"
        ref={raiz}
        data-nlb={ed ? k : undefined}
        onKeyDown={ed ? teclaDoBloco : undefined}
      >
        <b className="subtit">O que ter pronto</b>
        {ed ? (
          <>
            <ListaEd
              foco
              k={k}
              base="prep.terPronto"
              itens={ter}
              rotulo={(j) => 'O que ter pronto ' + (j + 1)}
              muda={m}
            />
            <button
              type="button"
              className="nladd"
              data-nl-add="prep.terPronto"
              onClick={() => m('prep.terPronto', [...ter, ''])}
            >
              + item
            </button>
          </>
        ) : (
          <ListaVista itens={ter} />
        )}
        <b className="subtit">Regras que vão aparecer</b>
        {ed ? (
          <>
            <ListaEd k={k} base="prep.mecanicas" itens={mec} rotulo={(j) => 'Regra ' + (j + 1)} muda={m} />
            <button
              type="button"
              className="nladd"
              data-nl-add="prep.mecanicas"
              onClick={() => m('prep.mecanicas', [...mec, ''])}
            >
              + item
            </button>
          </>
        ) : (
          <ListaVista itens={mec} />
        )}
        {ed ? (
          <FimEdicao />
        ) : (
          <div className="addrow">
            <Lapis k={k} rotulo="a preparação" />
          </div>
        )}
      </div>
    </Caixa>
  )
}

function Notas({ s }: Readonly<{ s: SessaoGuia }>) {
  const { vmin } = useVocab()
  const raiz = useRef<HTMLDivElement>(null)
  const { k, ed } = useCaixaEd(s.id, 'notas', raiz)
  const plantado = txt(s.plantado)
  return (
    <Caixa k="notas" titulo={'Notas da ' + vmin('sessao')} aberta={ed}>
      <div // NOSONAR
        className="rbody"
        ref={raiz}
        data-nlb={ed ? k : undefined}
        onKeyDown={ed ? teclaDoBloco : undefined}
      >
        {ed && (
          <p className="muted sm sectxt m0">
            <TextoNl
              nl="plantado"
              valor={plantado}
              placeholder="Lembretes, o que foi plantado, o que ficou em aberto"
              rotulo="Lembretes, o que foi plantado, o que ficou em aberto"
              muda={(v) => muda(s.id)('plantado', v)}
            />
          </p>
        )}
        {!ed &&
          (plantado ? <p className="muted sm sectxt m0">{plantado}</p> : <p className="muted sm m0">Nada ainda.</p>)}
        {ed ? (
          <FimEdicao />
        ) : (
          <div className="addrow">
            <Lapis k={k} rotulo="as notas" />
          </div>
        )}
      </div>
    </Caixa>
  )
}

function corta(t: string, n: number): string {
  return t.length > n ? t.slice(0, n) + '…' : t
}

function LinhaElenco({
  sid,
  tp,
  x,
  mestre,
}: Readonly<{ sid: string; tp: TipoElenco; x: ItemElenco; mestre: boolean }>) {
  const { vmin } = useVocab()
  const on = useApp((e) => jaLib(tp, x, e.mesaBruta))
  const img = typeof x.img === 'string' ? x.img : ''
  const texto = corta(txt(tp === 'pistas' ? x.texto : x.desc), 110)
  function abre(alvo: Element): void {
    abrirItem(tp, x, {
      origem: alvo,
      editar: mestre
        ? () => {
            void editarElenco(tp, x, { origem: alvo })
          }
        : undefined,
      tiraDaSessao: mestre ? () => tiraDaSessao(sid, tp, x.id) : undefined,
    })
  }
  function tecla(e: EventoTecla<HTMLDivElement>): void {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    abre(e.currentTarget)
  }
  return (
    <div // NOSONAR
      className="npcrow"
      data-act="el-ver"
      data-tp={tp}
      data-id={x.id}
      tabIndex={0}
      role="button"
      aria-label={'Abrir ' + x.nome}
      onClick={(e) => abre(e.currentTarget)}
      onKeyDown={tecla}
    >
      {img && <img src={IMG(img, 'mini')} alt="" loading="lazy" />}
      <div className="cresce minw0">
        <b>{x.nome}</b>
        {texto && <p>{texto}</p>}
      </div>
      {mestre && (
        <button
          type="button"
          className={'libdot' + (on ? ' on' : '')}
          aria-pressed={on}
          aria-label={
            (on ? 'Liberado para a ' + vmin('mesa') + ': ' : 'Liberar para a ' + vmin('mesa') + ': ') + x.nome
          }
          title={on ? 'Liberado para a ' + vmin('mesa') + '. Clique para tirar.' : 'Liberar para a ' + vmin('mesa')}
          data-act="lib"
          data-tp={tp}
          data-id={x.id}
          onClick={(e) => {
            e.stopPropagation()
            aviso(alternaLib(tp, x) ? 'Liberado para a ' + vmin('mesa') : 'Tirado da ' + vmin('mesa'), 'ok')
          }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M2 6.3 4.6 9 10 3.2" />
          </svg>
        </button>
      )}
    </div>
  )
}

function GrupoElenco({ s, tp, mestre }: Readonly<{ s: SessaoGuia; tp: TipoElenco; mestre: boolean }>) {
  const { Vm, vmin } = useVocab()
  const k = EL[tp].ids
  const ids = k && Array.isArray(s[k]) ? (s[k] as string[]) : []
  const todos = useGuia((e) => e.guia?.elenco[tp])
  const itens = ids.map((id) => todos?.find((x) => x.id === id)).filter((x): x is ItemElenco => !!x)
  return (
    <Caixa k={tp} titulo={Vm(EL[tp].vocs) + ' (' + itens.length + ')'}>
      <div className="rbody">
        {itens.map((x) => (
          <LinhaElenco key={x.id} sid={s.id} tp={tp} x={x} mestre={mestre} />
        ))}
        {!itens.length && <p className="muted sm m0">Nenhum nesta {vmin('sessao')}.</p>}
        {mestre && (
          <div className="addrow">
            <button
              type="button"
              className="edb"
              data-act="el-add"
              data-tp={tp}
              onClick={(e) => adicionarNaSessao(s.id, tp, e.currentTarget)}
            >
              + adicionar
            </button>
          </div>
        )}
      </div>
    </Caixa>
  )
}

/* ---------- PAINEL ---------- */

export function PainelSessao({ s, vai }: Readonly<{ s: SessaoGuia; vai: (cid: string, origem: Element) => void }>) {
  return (
    <>
      <Obrigatorios s={s} vai={vai} />
      <Fixos s={s} />
      <Prep s={s} />
      {(['npcs', 'locais', 'pistas'] as const).map((tp) => (
        <GrupoElenco key={tp} s={s} tp={tp} mestre />
      ))}
      <Notas s={s} />
    </>
  )
}
