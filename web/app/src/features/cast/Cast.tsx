import { useEffect, useState } from 'react'
import { t } from '@/shared/i18n/i18n'
import { inicial } from '@/shared/lib/text'
import { IMG } from '@/shared/lib/media'
import { navega } from '@/shared/navigation/navigation'
import type { ItemElenco } from '@/shared/state/guide'
import { paginaInicial } from '@/shared/state/pages'
import { soltaAoSairDaCampanha, useApp, useVocab } from '@/shared/state/state'
import { LAPIS } from '@/shared/edit/inline'
import { Vazio } from '@/shared/ui/empty'
import { ComGuia, EsqueletoLista, useGuiaDaTela } from '@/shared/ui/guide-gate'
import { IconeBusca, IconeEngrenagem } from '@/shared/ui/icons'
import { BotaoMais } from '@/shared/ui/item-menu'
import { Cabeca } from '@/shared/ui/page'
import { usePaginacao } from '@/shared/ui/pagination'
import { Troca } from '@/shared/ui/stage'
import { SubNav, useDirecaoSub } from '@/shared/ui/subnav'
import { abrirRef, refLivro } from '@/features/library/refs'
import { abrirModeloDaFicha } from '@/features/sheets/sheet-model'
import { DonoDaFicha } from '@/features/sheets/sheet-owner'
import { abrirFicha, abrirPessoa, usarComoModelo } from '@/features/sheets/sheet-window'
import { carregaFichas, conteudoDe, iconeDe, useFichas, type FichaResumo } from '@/features/sheets/sheets'
import { apagaPessoa, criarPessoa, editarElenco } from './cast-forms'
import { ehPessoa, filtraPessoas, pessoasDoElenco, type Pessoa, type TipoPessoa } from './cast-people'
import { EL, ehTipoElenco, novaPessoa, passaPara, type TipoElenco } from './cast-state'
import { abrirItem, OlhoLiberar } from './viewer'

const POR_PAGINA = 24
const SEM_FICHAS: FichaResumo[] = []

function txt(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

function BotaoEditar({ tp, x, className }: Readonly<{ tp: TipoElenco; x: ItemElenco; className?: string }>) {
  return (
    <button
      type="button"
      className={'edb ico' + (className ? ' ' + className : '')}
      data-eled={x.id}
      title={t('Editar {{nome}}', { nome: x.nome })}
      aria-label={t('Editar {{nome}}', { nome: x.nome })}
      onClick={(e) => {
        e.stopPropagation()
        editarElenco(tp, x, { origem: e.currentTarget.closest('article') }).catch(() => undefined)
      }}
    >
      {LAPIS}
    </button>
  )
}

/* ---------- PERSONAGENS E NPCS ---------- */

function itemDe(p: Pessoa): ItemElenco {
  return p.item ?? novaPessoa(p.tp, p.nome, p.ficha?.id)
}

function Retrato({ p }: Readonly<{ p: Pessoa }>) {
  const img = txt(p.item?.img)
  const alt = txt(p.item?.imgAlt)
  const src = img ? IMG(img, 'mini') : p.ficha ? iconeDe(p.ficha) : ''
  return (
    <div className="por" aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" /> : <div className="semfoto">{inicial(p.nome)}</div>}
      {src && alt && <img className="mk" src={IMG(alt, 'mini')} alt="" loading="lazy" />}
    </div>
  )
}

function Barras({ f }: Readonly<{ f: FichaResumo }>) {
  const barras = conteudoDe(f)
    .campos.filter((x) => x.tipo === 'barra' && x.max)
    .slice(0, 2)
  if (!barras.length) return null
  return (
    <span className="pcbarras">
      {barras.map((x, i) => (
        <span key={x.rot + i} className="chip">
          {x.rot} {x.val || 0}/{x.max}
        </span>
      ))}
    </span>
  )
}

function CartaoPessoa({ p }: Readonly<{ p: Pessoa }>) {
  const { vmin } = useVocab()
  const { item, ficha, tp } = p
  const outro: TipoPessoa = tp === 'npcs' ? 'personagens' : 'npcs'
  const ref = txt(item?.ref)
  const texto = txt(tp === 'npcs' ? item?.desc : item?.notas)
  const deQuem = vmin('ficha')
  const abre = (alvo: Element) => {
    const origem = alvo.closest('article')
    if (item) abrirPessoa(tp, item, { origem })
    else if (ficha) abrirFicha(ficha, { origem })
  }
  return (
    <article className="pc pessoa" data-monta>
      <Retrato p={p} />
      <div className="bd">
        <b>
          <button type="button" className="cadabre" data-elver={p.chave} onClick={(e) => abre(e.currentTarget)}>
            {p.nome}
          </button>
        </b>
        {tp === 'personagens' && txt(item?.subtitulo) && <span className="alc">{txt(item?.subtitulo)}</span>}
        {ficha?.jogador && (
          <span className="sm quem">
            <DonoDaFicha f={ficha} />
          </span>
        )}
        {ficha && <Barras f={ficha} />}
        {txt(item?.etiquetas) && <span className="termos">{txt(item?.etiquetas)}</span>}
        {texto && <span className="termos pctexto">{texto}</span>}
        <div className="row">
          {tp === 'npcs' && (
            <OlhoLiberar
              tp="npcs"
              x={item ?? { id: p.chave, nome: p.nome }}
              garante={item ? undefined : () => itemDe(p)}
            />
          )}
          <span className="cresce" />
          <BotaoMais
            nome={p.nome}
            data-elmais={p.chave}
            acoes={[
              !!ficha && {
                rotulo: t('Abrir a {{ficha}}', { ficha: deQuem }),
                faz: (a) => abrirFicha(ficha, { origem: a.closest('article') }),
              },
              !!ref && { rotulo: t('Abrir no livro'), dica: refLivro(ref), faz: () => abrirRef(ref) },
              !!ficha && {
                rotulo: t('Usar como modelo'),
                dica: t('Os campos dela viram os das próximas'),
                faz: () => usarComoModelo(ficha.id),
              },
              !!item &&
                !(tp === 'personagens' && ficha?.jogador) && {
                  rotulo: tp === 'npcs' ? t('Passar para jogável') : t('Passar para {{npc}}', { npc: vmin('npc') }),
                  faz: () => {
                    passaPara(item, outro)
                  },
                },
              { rotulo: t('Apagar'), perigo: true, faz: () => void apagaPessoa(p) },
            ]}
          />
          <button
            type="button"
            className="edb ico"
            data-eled={p.chave}
            title={t('Editar {{nome}}', { nome: p.nome })}
            aria-label={t('Editar {{nome}}', { nome: p.nome })}
            onClick={(e) => {
              editarElenco(tp, itemDe(p), { origem: e.currentTarget.closest('article') }).catch(() => undefined)
            }}
          >
            {LAPIS}
          </button>
        </div>
      </div>
    </article>
  )
}

function Grupo({ tp, titulo, lista }: Readonly<{ tp: TipoPessoa; titulo: string; lista: Pessoa[] }>) {
  const pg = usePaginacao(
    'elenco:' + tp,
    lista,
    POR_PAGINA,
    t('Páginas de {{titulo}}', { titulo: titulo.toLowerCase() }),
  )
  if (!lista.length) return null
  return (
    <section className="fxgrupo" aria-label={titulo} data-elgrupo={tp} data-monta>
      <h2 className="fxgtit">
        {titulo}
        <span className="chip">{lista.length}</span>
      </h2>
      <div className="grid pcs">
        {pg.itens.map((p) => (
          <CartaoPessoa key={p.chave} p={p} />
        ))}
      </div>
      {pg.nav}
    </section>
  )
}

let buscaGuardada = ''

soltaAoSairDaCampanha(() => {
  buscaGuardada = ''
})

function Pessoas({ grupos }: Readonly<{ grupos: Record<TipoPessoa, Pessoa[]> }>) {
  const { Vm, vmin } = useVocab()
  const [busca, setBusca] = useState(buscaGuardada)
  const total = grupos.personagens.length + grupos.npcs.length
  const jog = filtraPessoas(grupos.personagens, busca)
  const npcs = filtraPessoas(grupos.npcs, busca)
  const buscar = t('Buscar pelo nome')

  function procura(v: string): void {
    buscaGuardada = v
    setBusca(v)
    paginaInicial('elenco:personagens')
    paginaInicial('elenco:npcs')
  }

  return (
    <>
      <div className="addrow fxbarra mb-4" data-monta>
        <button
          type="button"
          className="btn"
          id="elNovo"
          onClick={(e) => {
            criarPessoa({ origem: e.currentTarget, aoCriar: (x, tp) => abrirPessoa(tp, x) }).catch(() => undefined)
          }}
        >
          + {Vm('personagem')}
        </button>
        <div className="sfield fxbusca">
          <IconeBusca />
          <input
            id="elBusca"
            type="search"
            value={busca}
            placeholder={buscar}
            aria-label={buscar}
            autoComplete="off"
            onChange={(e) => procura(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="edb ico"
          id="fxModelo"
          title={t('Modelo da {{ficha}}', { ficha: vmin('ficha') })}
          aria-label={t('Modelo da {{ficha}}', { ficha: vmin('ficha') })}
          onClick={(e) => abrirModeloDaFicha(e.currentTarget)}
        >
          <IconeEngrenagem />
        </button>
      </div>
      {!total && (
        <Vazio chave="elenco" monta>
          {t('Ninguém aqui ainda. Crie o primeiro {{personagem}} ou {{npc}} e a {{ficha}} vem junto.', {
            personagem: vmin('personagem'),
            npc: vmin('npc'),
            ficha: vmin('ficha'),
          })}
        </Vazio>
      )}
      {total > 0 && !jog.length && !npcs.length && <p className="empty">{t('Ninguém com esse nome.')}</p>}
      <Grupo tp="personagens" titulo={t('Jogáveis')} lista={jog} />
      <Grupo tp="npcs" titulo={Vm('npcs')} lista={npcs} />
    </>
  )
}

/* ---------- LOCAIS E PISTAS ---------- */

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
      <div className="ci">{img ? <img src={IMG(img, 'mini')} alt="" loading="lazy" /> : t('sem imagem')}</div>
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
          <OlhoLiberar tp={tp} x={x} />
          <span className="cresce" />
          <BotaoEditar tp={tp} x={x} />
        </div>
      </div>
    </article>
  )
}

/* ---------- PAGINA ---------- */

function Parte({ tp, lista }: Readonly<{ tp: TipoElenco; lista: ItemElenco[] }>) {
  const { Vm, vmin } = useVocab()
  const pg = usePaginacao('elenco:' + tp, lista, POR_PAGINA, t('Páginas de {{vmin}}', { vmin: vmin(EL[tp].vocs) }))
  return (
    <>
      <div className="addrow mb-4">
        <button
          type="button"
          className="btn"
          id="elNovo"
          onClick={(e) => {
            editarElenco(tp, null, { origem: e.currentTarget }).catch(() => undefined)
          }}
        >
          + {Vm(EL[tp].voc)}
        </button>
      </div>
      {lista.length ? (
        <>
          <div className="cadgrid">
            {pg.itens.map((x) => (
              <CartaoItem key={x.id} tp={tp} x={x} />
            ))}
          </div>
          {pg.nav}
        </>
      ) : (
        <Vazio chave="elenco" monta>
          {t('Nada aqui ainda. Use “+ {{Vm}}” para criar o primeiro.', { Vm: Vm(EL[tp].voc) })}
        </Vazio>
      )}
    </>
  )
}

const PARTES_DO_ELENCO: readonly TipoElenco[] = ['personagens', 'locais', 'pistas']

function Elenco({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  const guia = useGuiaDaTela()
  const { Vm, vmin } = useVocab()
  const nome = useApp((e) => e.campanhas.find((c) => c.id === cid)?.nome ?? '')
  const fichas = useFichas((e) => (e.cid === cid ? e.lista : SEM_FICHAS))
  const grupos = pessoasDoElenco(guia.elenco, fichas)
  const parte = ehTipoElenco(sub) && !ehPessoa(sub) ? sub : 'personagens'
  const dir = useDirecaoSub(PARTES_DO_ELENCO, parte)
  const quantos = (k: TipoElenco) =>
    ehPessoa(k) ? grupos.personagens.length + grupos.npcs.length : guia.elenco[k].length
  const itens = PARTES_DO_ELENCO.map((k) => ({ id: k, rotulo: Vm(EL[k].vocs) + ' (' + quantos(k) + ')' }))

  useEffect(() => {
    carregaFichas(cid, true).catch(() => undefined)
  }, [cid])

  return (
    <>
      <Cabeca eyebrow={nome} titulo={t('Elenco')} />
      <p className="lead mt-2 mb-3" data-monta>
        {t('Cadastre uma vez e use em qualquer {{sessao}}.', { sessao: vmin('sessao') })}
      </p>
      <div data-monta>
        <SubNav
          rotulo={t('Partes do elenco')}
          itens={itens}
          atual={parte}
          traco="traco-el"
          dado="el"
          vai={(k) => navega({ tela: 'campanha', cid, view: 'elenco', sub: k, extra: '' }, { manterRolagem: true })}
        />
      </div>
      <Troca chave={parte} dir={dir} modo="parte">
        {ehPessoa(parte) ? <Pessoas grupos={grupos} /> : <Parte tp={parte} lista={guia.elenco[parte]} />}
      </Troca>
    </>
  )
}

export function TelaElenco({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  return (
    <ComGuia cid={cid} esqueleto={<EsqueletoLista titulo={t('Elenco')} />}>
      <Elenco cid={cid} sub={sub} />
    </ComGuia>
  )
}
