import { t } from '@/shared/i18n/i18n'
import { useRef, type ReactNode } from 'react'
import { EL, type TipoElenco } from '@/features/cast/cast-state'
import { useGuia, type ItemElenco, type SessaoGuia } from '@/shared/state/guide'
import { IMG } from '@/shared/lib/media'
import { caminho, grava } from '@/shared/lib/paths'
import { lojaSessao, mudaSessao, obrigatorios, sessaoAgora, txt, useSessaoUi } from './session-state'
import { useVocab } from '@/shared/state/state'
import { corta } from '@/shared/lib/text'
import { FimEdicao, ICONE_TIRAR, Lapis, teclaDeLista, teclaDoBloco, TextoNl, useBloco } from '@/shared/edit/inline'
import { editarElenco } from '@/features/cast/cast-forms'
import { adicionarNaSessao, tiraDaSessao } from './session-forms'
import { abreDoElenco } from '@/features/cast/open-item'
import { OlhoLiberar } from '@/features/cast/viewer'

/* ---------- CAIXA ---------- */

type PropsCaixa = {
  k: string
  titulo: ReactNode
  aberta?: boolean
  vazia: boolean
  children: ReactNode
}

function Caixa({ k, titulo, aberta, vazia, children }: Readonly<PropsCaixa>) {
  const atual = useSessaoUi((e) => e.rbox)
  const open = aberta || atual === k
  return (
    <details className={'rbox' + (vazia ? ' vazia' : '')} data-rb={k} open={open}>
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
              aria-label={t('Tirar o item {{j}}', { j: j + 1 })}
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
  if (!itens.length) return <p className="muted sm m0">{t('Nada ainda.')}</p>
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

type PropsParte = { s: SessaoGuia }

function Obrigatorios({ s, vai }: Readonly<PropsParte & { vai: (cid: string, origem: Element) => void }>) {
  const { vmin } = useVocab()
  const lista = obrigatorios(s)
  return (
    <Caixa k="obrig" titulo={t('Não pode faltar')} vazia={!lista.length}>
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
            {t('Nada marcado como obrigatório. Marque uma {{cena}} ou um item de “Para avançar”.', {
              cena: vmin('cena'),
            })}
          </p>
        )}
      </div>
    </Caixa>
  )
}

function Fixos({ s }: Readonly<PropsParte>) {
  const raiz = useRef<HTMLDivElement>(null)
  const { k, ed } = useCaixaEd(s.id, 'fixos', raiz)
  const fixos = s.eventosFixos as { intro?: string; lista?: unknown[] }
  const lista = textos(fixos.lista)
  const m = muda(s.id)
  return (
    <Caixa k="fixos" titulo={t('Eventos fixos')} aberta={ed} vazia={!lista.length && !fixos.intro}>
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
                placeholder={t('Explicação (opcional)')}
                rotulo={t('Explicação (opcional)')}
                muda={(v) => m('eventosFixos.intro', v)}
              />
            </p>
            <ListaEd
              foco
              k={k}
              base="eventosFixos.lista"
              itens={lista}
              rotulo={(j) => t('Evento {{j}}', { j: j + 1 })}
              muda={m}
            />
            <button
              type="button"
              className="nladd"
              data-nl-add="eventosFixos.lista"
              onClick={() => m('eventosFixos.lista', [...lista, ''])}
            >
              {t('+ item')}
            </button>
            <FimEdicao />
          </>
        ) : (
          <>
            {fixos.intro && <p className="muted sm m0">{fixos.intro}</p>}
            <ListaVista itens={lista} />
            <div className="addrow">
              <Lapis k={k} rotulo={t('os eventos fixos')} />
            </div>
          </>
        )}
      </div>
    </Caixa>
  )
}

function Prep({ s }: Readonly<PropsParte>) {
  const raiz = useRef<HTMLDivElement>(null)
  const { k, ed } = useCaixaEd(s.id, 'prep', raiz)
  const prep = s.prep as { terPronto?: unknown[]; mecanicas?: unknown[] }
  const ter = textos(prep.terPronto)
  const mec = textos(prep.mecanicas)
  const m = muda(s.id)
  return (
    <Caixa k="prep" titulo={t('Preparação')} aberta={ed} vazia={!ter.length && !mec.length}>
      <div // NOSONAR
        className="rbody"
        ref={raiz}
        data-nlb={ed ? k : undefined}
        onKeyDown={ed ? teclaDoBloco : undefined}
      >
        <b className="subtit">{t('O que ter pronto')}</b>
        {ed ? (
          <>
            <ListaEd
              foco
              k={k}
              base="prep.terPronto"
              itens={ter}
              rotulo={(j) => t('O que ter pronto {{j}}', { j: j + 1 })}
              muda={m}
            />
            <button
              type="button"
              className="nladd"
              data-nl-add="prep.terPronto"
              onClick={() => m('prep.terPronto', [...ter, ''])}
            >
              {t('+ item')}
            </button>
          </>
        ) : (
          <ListaVista itens={ter} />
        )}
        <b className="subtit">{t('Regras que vão aparecer')}</b>
        {ed ? (
          <>
            <ListaEd k={k} base="prep.mecanicas" itens={mec} rotulo={(j) => t('Regra {{j}}', { j: j + 1 })} muda={m} />
            <button
              type="button"
              className="nladd"
              data-nl-add="prep.mecanicas"
              onClick={() => m('prep.mecanicas', [...mec, ''])}
            >
              {t('+ item')}
            </button>
          </>
        ) : (
          <ListaVista itens={mec} />
        )}
        {ed ? (
          <FimEdicao />
        ) : (
          <div className="addrow">
            <Lapis k={k} rotulo={t('a preparação')} />
          </div>
        )}
      </div>
    </Caixa>
  )
}

function Notas({ s }: Readonly<PropsParte>) {
  const { vmin } = useVocab()
  const raiz = useRef<HTMLDivElement>(null)
  const { k, ed } = useCaixaEd(s.id, 'notas', raiz)
  const plantado = txt(s.plantado)
  return (
    <Caixa k="notas" titulo={t('Notas da {{sessao}}', { sessao: vmin('sessao') })} aberta={ed} vazia={!plantado.trim()}>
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
              placeholder={t('Lembretes, o que foi plantado, o que ficou em aberto')}
              rotulo={t('Lembretes, o que foi plantado, o que ficou em aberto')}
              muda={(v) => muda(s.id)('plantado', v)}
            />
          </p>
        )}
        {!ed &&
          (plantado ? (
            <p className="muted sm sectxt m0">{plantado}</p>
          ) : (
            <p className="muted sm m0">{t('Nada ainda.')}</p>
          ))}
        {ed ? (
          <FimEdicao />
        ) : (
          <div className="addrow">
            <Lapis k={k} rotulo={t('as notas')} />
          </div>
        )}
      </div>
    </Caixa>
  )
}

function LinhaElenco({
  sid,
  tp,
  x,
  mestre,
}: Readonly<{ sid: string; tp: TipoElenco; x: ItemElenco; mestre: boolean }>) {
  const img = typeof x.img === 'string' ? x.img : ''
  const inteiro = txt(tp === 'pistas' ? x.texto : x.desc)
  const texto = inteiro.length > 110 ? corta(inteiro, 110) + '…' : inteiro
  function abre(alvo: Element): void {
    abreDoElenco(tp, x, {
      origem: alvo,
      editar: mestre
        ? () => {
            void editarElenco(tp, x, { origem: alvo })
          }
        : undefined,
      tiraDaSessao: mestre ? () => tiraDaSessao(sid, tp, x.id) : undefined,
    })
  }
  return (
    <div className="npcrow" data-tp={tp} data-id={x.id}>
      {img && <img src={IMG(img, 'mini')} alt="" loading="lazy" />}
      <div className="cresce minw0">
        <button
          type="button"
          className="npcabre"
          data-act="el-ver"
          data-tp={tp}
          data-id={x.id}
          onClick={(e) => abre(e.currentTarget.closest('.npcrow') ?? e.currentTarget)}
        >
          <b>{x.nome}</b>
        </button>
        {texto && <p>{texto}</p>}
      </div>
      {mestre && <OlhoLiberar tp={tp} x={x} />}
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
    <Caixa k={tp} titulo={Vm(EL[tp].vocs) + ' (' + itens.length + ')'} vazia={!itens.length}>
      <div className="rbody">
        {itens.map((x) => (
          <LinhaElenco key={x.id} sid={s.id} tp={tp} x={x} mestre={mestre} />
        ))}
        {!itens.length && <p className="muted sm m0">{t('Nenhum nesta {{sessao}}.', { sessao: vmin('sessao') })}</p>}
        {mestre && (
          <div className="addrow">
            <button
              type="button"
              className="edb"
              data-act="el-add"
              data-tp={tp}
              onClick={(e) => adicionarNaSessao(s.id, tp, e.currentTarget)}
            >
              {t('+ adicionar')}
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
