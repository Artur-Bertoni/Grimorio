import { Vazio } from '@/shared/ui/empty'
import { useEffect } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { Troca } from '@/shared/ui/stage'
import { ComGuia, EsqueletoLista, useGuiaDaTela } from '@/shared/ui/guide-gate'
import { Cabeca } from '@/shared/ui/page'
import { usePaginacao } from '@/shared/ui/pagination'
import { SubNav, useDirecaoSub } from '@/shared/ui/subnav'
import { EL, ehTipoElenco, type TipoElenco } from './cast-state'
import type { ItemElenco } from '@/shared/state/guide'
import { IMG } from '@/shared/lib/media'
import { abrirRef, refLivro } from '@/features/library/refs'
import { useApp, useVocab } from '@/shared/state/state'
import { LAPIS } from '@/shared/edit/inline'
import { editarElenco } from './cast-forms'
import { abrirFichaPorId } from '@/features/sheets/sheet'
import { abrirFichasP, abrirItem, ChipLiberar } from './viewer'
import { carregaFichas, useFichas } from '@/features/sheets/sheets'
import { FichasDaMesa } from '@/features/sheets/SheetList'

const POR_PAGINA = 24

function txt(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

function BotaoEditar({ tp, x, className }: Readonly<{ tp: TipoElenco; x: ItemElenco; className?: string }>) {
  return (
    <button
      type="button"
      className={'edb ico' + (className ? ' ' + className : '')}
      data-eled={x.id}
      title={'Editar ' + x.nome}
      aria-label={'Editar ' + x.nome}
      onClick={(e) => {
        e.stopPropagation()
        editarElenco(tp, x, { origem: e.currentTarget.closest('article') }).catch(() => undefined)
      }}
    >
      {LAPIS}
    </button>
  )
}

/* ---------- PERSONAGENS ---------- */

function CartaoPersonagem({ p }: Readonly<{ p: ItemElenco }>) {
  const { Vm, vmin } = useVocab()
  const img = txt(p.img)
  const alt = txt(p.imgAlt)
  const ref = txt(p.ref)
  const fichas = Array.isArray(p.fichas) ? p.fichas : []
  const fichaId = Number(p.fichaId) || 0
  const cid = useApp((e) => e.cid)
  return (
    <article className="pc" data-monta>
      <div className="por">
        {img ? <img src={IMG(img, 'mini')} alt={p.nome} loading="lazy" /> : <div className="semfoto">sem foto</div>}
        {img && alt && <img className="mk" src={IMG(alt, 'mini')} alt="" loading="lazy" />}
      </div>
      <div className="bd">
        <b>{p.nome}</b>
        {txt(p.subtitulo) && <span className="alc">{txt(p.subtitulo)}</span>}
        {txt(p.jogador) && (
          <span className="sm quem">
            {Vm('jogador')}: {txt(p.jogador)}
          </span>
        )}
        {txt(p.etiquetas) && <span className="termos">{txt(p.etiquetas)}</span>}
        {txt(p.notas) && <span className="termos sectxt">{txt(p.notas)}</span>}
        <div className="row">
          {fichaId > 0 && cid !== null && (
            <button
              type="button"
              className="chip g btn"
              data-elficha={fichaId}
              aria-label={'Abrir a ' + vmin('ficha') + ' de ' + p.nome}
              onClick={(e) => {
                abrirFichaPorId(cid, fichaId, e.currentTarget).catch(() => undefined)
              }}
            >
              Abrir a {vmin('ficha')}
            </button>
          )}
          {ref && (
            <button type="button" className="chip g btn" data-doc={ref} onClick={() => abrirRef(ref)}>
              {refLivro(ref)}
            </button>
          )}
          {fichas.length > 0 && (
            <button
              type="button"
              className="chip btn"
              data-fichas={p.id}
              onClick={(e) => abrirFichasP(p, Vm('fichas'), e.currentTarget)}
            >
              {vmin('fichas')} ({fichas.length})
            </button>
          )}
          <BotaoEditar tp="personagens" x={p} className="empurra" />
        </div>
      </div>
    </article>
  )
}

/* ---------- NPCS, LOCAIS E PISTAS ---------- */

function CartaoItem({ tp, x }: Readonly<{ tp: TipoElenco; x: ItemElenco }>) {
  const img = txt(x.img)
  const texto = txt(tp === 'pistas' ? x.texto : x.desc)
  const abre = (alvo: Element) =>
    abrirItem(tp, x, {
      origem: alvo.closest('article'),
      editar: () => {
        editarElenco(tp, x).catch(() => undefined)
      },
    })
  return (
    <article className="cad" data-monta>
      <div className="ci">{img ? <img src={IMG(img, 'mini')} alt="" loading="lazy" /> : 'sem imagem'}</div>
      <div className="cb">
        <b>
          <button
            type="button"
            className="cadabre"
            data-elver={x.id}
            onClick={(e) => {
              e.stopPropagation()
              abre(e.currentTarget)
            }}
          >
            {x.nome}
          </button>
        </b>
        {texto && <p>{texto}</p>}
        <div className="ct2">
          <ChipLiberar tp={tp} x={x} />
          <span className="cresce" />
          <BotaoEditar tp={tp} x={x} />
        </div>
      </div>
    </article>
  )
}

/* ---------- PAGINA ---------- */

function Parte({ tp, lista }: Readonly<{ tp: TipoElenco; lista: ItemElenco[] }>) {
  const { V, vmin } = useVocab()
  const pg = usePaginacao('elenco:' + tp, lista, POR_PAGINA, 'Páginas de ' + vmin(EL[tp].vocs))
  if (!lista.length) {
    return (
      <Vazio chave="elenco" monta>
        Nada aqui ainda. Use “+ {V(EL[tp].voc).toLowerCase()}” para criar o primeiro.
      </Vazio>
    )
  }
  return (
    <>
      {tp === 'personagens' ? (
        <div className="grid pcs">
          {pg.itens.map((p) => (
            <CartaoPersonagem key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="cadgrid">
          {pg.itens.map((x) => (
            <CartaoItem key={x.id} tp={tp} x={x} />
          ))}
        </div>
      )}
      {pg.nav}
    </>
  )
}

const FICHAS = 'fichas'
const PARTES_DO_ELENCO: readonly string[] = ['personagens', FICHAS, 'npcs', 'locais', 'pistas']

function Elenco({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  const guia = useGuiaDaTela()
  const { V, Vm, vmin } = useVocab()
  const nome = useApp((e) => e.campanhas.find((c) => c.id === cid)?.nome ?? '')
  const nFichas = useFichas((e) => (e.cid === cid && e.carregado ? e.lista.length : null))
  const parte = sub === FICHAS || ehTipoElenco(sub) ? sub : 'personagens'
  const tp: TipoElenco | null = ehTipoElenco(parte) ? parte : null
  const dir = useDirecaoSub(PARTES_DO_ELENCO, parte)
  const itens = PARTES_DO_ELENCO.map((k) => {
    if (!ehTipoElenco(k)) return { id: k, rotulo: Vm('fichas') + (nFichas === null ? '' : ' (' + nFichas + ')') }
    return { id: k, rotulo: Vm(EL[k].vocs) + ' (' + guia.elenco[k].length + ')' }
  })

  useEffect(() => {
    carregaFichas(cid).catch(() => undefined)
  }, [cid])

  return (
    <>
      <Cabeca eyebrow={nome} titulo="Elenco">
        {tp && (
          <button
            type="button"
            className="btn"
            id="elNovo"
            onClick={(e) => {
              editarElenco(tp, null, { origem: e.currentTarget }).catch(() => undefined)
            }}
          >
            + {V(EL[tp].voc).toLowerCase()}
          </button>
        )}
      </Cabeca>
      <p className="lead mt-2 mb-3" data-monta>
        Cadastre uma vez e use em qualquer {vmin('sessao')}.
      </p>
      <div data-monta>
        <SubNav
          rotulo="Partes do elenco"
          itens={itens}
          atual={parte}
          traco="traco-el"
          dado="el"
          vai={(k) => navega({ tela: 'campanha', cid, view: 'elenco', sub: k, extra: '' }, { manterRolagem: true })}
        />
      </div>
      <Troca chave={parte} dir={dir} modo="parte">
        {tp ? <Parte tp={tp} lista={guia.elenco[tp]} /> : <FichasDaMesa cid={cid} mestre />}
      </Troca>
    </>
  )
}

export function TelaElenco({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  return (
    <ComGuia cid={cid} esqueleto={<EsqueletoLista titulo="Elenco" />}>
      <Elenco cid={cid} sub={sub} />
    </ComGuia>
  )
}
