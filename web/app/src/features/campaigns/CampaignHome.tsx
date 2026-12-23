import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { api } from '@/shared/lib/api'
import {
  lojaGuia,
  mudaCampanha,
  type CampanhaGuia,
  type ItemCartao,
  type SecaoCampanha,
  type SessaoGuia,
} from '@/shared/state/guide'
import { comDesfazer } from '@/shared/state/undo'
import { useBiblioteca } from '@/shared/state/catalog'
import { moverNaLista, uid } from '@/shared/lib/paths'
import {
  marcaTourVisto,
  publicaCampanhaNaMesa,
  recarregaSessao,
  tourVisto,
  useApp,
  useVocab,
} from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { navega } from '@/shared/navigation/navigation'
import type { View } from '@/shared/navigation/routes'
import { ALCA, useOrdena } from '@/shared/ui/sortable'
import { useArranjo } from '@/shared/ui/masonry'
import {
  abreEdicao,
  FimEdicao,
  ICONE_TIRAR,
  Lapis,
  LinhaNl,
  pedeFoco,
  teclaDeLista,
  teclaDoBloco,
  TextoNl,
  useBloco,
} from '@/shared/edit/inline'
import { Cabeca } from '@/shared/ui/page'
import { BotaoGuia } from '@/shared/ui/guide-button'
import { menu } from '@/shared/layers/layers'
import { useNivel } from '@/motion/level'
import { CURVA, DUR } from '@/motion/tokens'
import { IndiceDosLivros } from '@/features/library/BookIndex'
import { ComGuia, useGuiaDaTela } from '@/shared/ui/guide-gate'
import { estadoSessao } from '@/features/sessions/session-list'
import { carregaFichas, useFichas } from '@/features/sheets/sheets'

const TIPOS_SEC: [string, string][] = [
  ['texto', 'Texto corrido'],
  ['lista', 'Lista de itens'],
  ['cartoes', 'Cartões (título e explicação)'],
]

/* ---------- DADOS ---------- */

function secaoAtual(id: string): SecaoCampanha | undefined {
  return lojaGuia.get().guia?.campanha.secoes.find((s) => s.id === id)
}

function mudaSecao(id: string, fn: (s: SecaoCampanha) => SecaoCampanha): void {
  mudaCampanha((c) => ({ ...c, secoes: c.secoes.map((s) => (s.id === id ? fn(s) : s)) }))
}

function tiraSecao(id: string): void {
  mudaCampanha((c) => ({ ...c, secoes: c.secoes.filter((s) => s.id !== id) }))
}

function cartao(x: string | ItemCartao): ItemCartao {
  return typeof x === 'string' ? { t: x, d: '' } : { t: String(x?.t ?? ''), d: String(x?.d ?? '') }
}

function itemVazio(x: string | ItemCartao): boolean {
  if (typeof x === 'string') return !x.trim()
  return !String(x?.t ?? '').trim() && !String(x?.d ?? '').trim()
}

function vaiPara(cid: number, view: View, sub = ''): void {
  navega({ tela: 'campanha', cid, view, sub, extra: '' })
}

/* ---------- CABECALHO ---------- */

function Cabecalho({ c, cid }: Readonly<{ c: CampanhaGuia; cid: number }>) {
  const raiz = useRef<HTMLDivElement>(null)
  const antes = useRef({ titulo: '', sistema: '' })
  const { vmin } = useVocab()

  const ed = useBloco('cp', raiz, {
    abre: () => {
      const g = lojaGuia.get().guia?.campanha
      antes.current = { titulo: g?.titulo ?? '', sistema: g?.sistema ?? '' }
    },
    fecha: () => {
      const g = lojaGuia.get().guia?.campanha
      if (!g) return
      const titulo = g.titulo.trim() || antes.current.titulo || 'Sem título'
      const sistema = g.sistema.trim()
      if (titulo !== g.titulo || sistema !== g.sistema) mudaCampanha((x) => ({ ...x, titulo, sistema }))
      publicaCampanhaNaMesa()
      if (titulo === antes.current.titulo && sistema === antes.current.sistema) return
      api('/api/campanhas/' + cid, { method: 'PUT', body: { nome: titulo, sistema } })
        .then(() => recarregaSessao())
        .catch(() => undefined)
    },
  })

  const muda = (parte: Partial<CampanhaGuia>) => mudaCampanha((x) => ({ ...x, ...parte }))

  return (
    <div // NOSONAR
      ref={raiz}
      data-nlb={ed ? 'cp' : undefined}
      data-monta
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <div className="pagehd">
        <div>
          <p className="eyebrow">
            {ed ? (
              <LinhaNl
                nl="sistema"
                valor={c.sistema}
                placeholder="Sistema de regras"
                rotulo="Sistema de regras"
                curto
                muda={(v) => muda({ sistema: v })}
              />
            ) : (
              c.sistema || 'sistema não definido'
            )}
          </p>
          <div className="titlinha">
            <h1 className="page" tabIndex={-1}>
              {ed ? (
                <LinhaNl
                  nl="titulo"
                  valor={c.titulo}
                  placeholder="Nome da campanha"
                  rotulo="Nome da campanha"
                  foco
                  muda={(v) => muda({ titulo: v })}
                />
              ) : (
                c.titulo || 'Sem título'
              )}
            </h1>
            <Lapis k="cp" rotulo={'o nome e a apresentação da ' + vmin('campanha')} />
            <BotaoGuia />
          </div>
        </div>
      </div>
      {ed && (
        <p className="lead sectxt mt-3">
          <TextoNl
            nl="apresentacao"
            valor={c.apresentacao}
            placeholder="Uma ou duas frases: do que se trata"
            rotulo="Uma ou duas frases: do que se trata"
            muda={(v) => muda({ apresentacao: v })}
          />
        </p>
      )}
      {!ed && c.apresentacao && <p className="lead sectxt mt-3">{c.apresentacao}</p>}
      {ed && <FimEdicao />}
    </div>
  )
}

/* ---------- PROXIMA SESSAO ---------- */

function Proxima({ sessoes, cid }: Readonly<{ sessoes: SessaoGuia[]; cid: number }>) {
  const { V, Vm, vmin } = useVocab()
  const prox = sessoes.find((s) => s.status !== 'encerrada')
  if (!sessoes.length) return null
  const todas = (
    <button type="button" className="btn fant m" onClick={() => vaiPara(cid, 'sessoes')}>
      Ver todas ({sessoes.length})
    </button>
  )
  if (!prox) {
    return (
      <p className="muted sm mt-4" data-monta>
        Todas as {vmin('sessoes')} estão encerradas. {todas}
      </p>
    )
  }
  return (
    <section className="proxima" aria-labelledby="proxT" data-monta>
      <div className="proxtx">
        <span className="eyebrow">Próxima {vmin('sessao')}</span>
        <h2 id="proxT">{prox.titulo || 'Sem título'}</h2>
        {prox.resumo && <p className="lead sm m0">{prox.resumo}</p>}
        <span className="sm muted">
          {Vm('sessao')} {prox.numero} · {estadoSessao(prox, V)}
        </span>
      </div>
      <div className="proxacoes">
        <button type="button" className="btn" onClick={() => vaiPara(cid, 'sessao', prox.id)}>
          Abrir a {vmin('sessao')}
        </button>
        {todas}
      </div>
    </section>
  )
}

/* ---------- PRIMEIROS PASSOS ---------- */

type Passo = { ok: boolean | null; t: string; d: string; b: string; faz: () => void }

function chavePassos(cid: number, eu: number | undefined): string {
  return 'grim_passos_' + cid + '_' + (eu ?? '0')
}

function PrimeirosPassos({
  c,
  cid,
  nPistas,
  nSessoes,
}: Readonly<{ c: CampanhaGuia; cid: number; nPistas: number; nSessoes: number }>) {
  const { V, vmin } = useVocab()
  const eu = useApp((e) => e.eu)
  const bibliotecaOk = useBiblioteca((e) => e.ok)
  const nFichas = useFichas((e) => (e.cid === cid && e.carregado ? e.lista.length : 0))
  const [dispensou, setDispensou] = useState(
    () => tourVisto('passos-' + cid) || lerLocal(chavePassos(cid, eu?.id)) === '1',
  )

  useEffect(() => {
    if (!dispensou) carregaFichas(cid).catch(() => undefined)
  }, [cid, dispensou])

  const passos: Passo[] = [
    {
      ok: !!(c.apresentacao || c.secoes.length),
      t: 'Apresente a ' + V('campanha').toLowerCase(),
      d: 'Uma ou duas frases sobre o que ela é. Depois, as seções que quiser: tom, regras da casa, o que for.',
      b: 'Escrever',
      faz: () => abreEdicao('cp'),
    },
    {
      ok: bibliotecaOk,
      t: 'Suba livros, trilha e imagens',
      d: 'Os PDFs entram na busca, e você decide quais os ' + vmin('jogadores') + ' veem.',
      b: 'Abrir a biblioteca',
      faz: () => vaiPara(cid, 'biblioteca'),
    },
    {
      ok: nPistas > 0,
      t: 'Monte as ' + vmin('evidencias'),
      d: 'Imagens e textos que a ' + vmin('mesa') + ' vai descobrir. Ficam no Elenco e só aparecem quando você libera.',
      b: 'Criar',
      faz: () => vaiPara(cid, 'elenco', 'pistas'),
    },
    {
      ok: nFichas > 0,
      t: 'Crie as ' + vmin('fichas'),
      d:
        'Uma para cada ' +
        vmin('personagem') +
        '. Abra a ' +
        vmin('ficha') +
        ' para entregá-la a quem joga e pôr o ' +
        vmin('token') +
        ' no ' +
        vmin('mapa') +
        '.',
      b: 'Criar',
      faz: () => vaiPara(cid, 'elenco', 'fichas'),
    },
    {
      ok: nSessoes > 0,
      t: 'Crie a primeira ' + V('sessao').toLowerCase(),
      d: 'Cenas num quadro, com texto para ler, ' + vmin('evidencias') + ', testes e trilha.',
      b: 'Criar',
      faz: () => vaiPara(cid, 'sessoes'),
    },
    {
      ok: null,
      t: 'Convide a mesa',
      d: 'Um link por pessoa. Quem não tem conta cria na hora.',
      b: 'Convidar',
      faz: () => vaiPara(cid, 'ajustes', 'mesa'),
    },
  ]

  if (dispensou || c.semPassos || !passos.some((p) => p.ok === false)) return null

  function dispensa(): void {
    gravarLocal(chavePassos(cid, eu?.id), '1')
    marcaTourVisto('passos-' + cid)
    setDispensou(true)
  }

  return (
    <section className="sec-wrap" aria-labelledby="passosT" data-monta>
      <div className="sechd">
        <h2 className="sec" id="passosT">
          Primeiros passos
        </h2>
        <button type="button" className="tbtn" onClick={dispensa}>
          Dispensar
        </button>
      </div>
      <ol className="passos">
        {passos.map((p, i) => (
          <li key={p.t} className={'passo' + (p.ok ? ' ok' : '')}>
            <span className="pn" aria-hidden="true">
              {p.ok ? '✓' : i + 1}
            </span>
            <div>
              <b>
                {p.t}
                {p.ok && <span className="sr-only"> (feito)</span>}
              </b>
              <p>{p.d}</p>
            </div>
            <button type="button" className="btn sec m" onClick={p.faz}>
              {p.b}
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ---------- SECAO ---------- */

type PropsCorpo = {
  s: SecaoCampanha
  ed: boolean
  k: string
  textos: string[]
  tem: boolean
  mudaItens: (itens: (string | ItemCartao)[]) => void
  tiraItem: (j: number) => void
}

function CorpoDaSecao({ s, ed, k, textos, tem, mudaItens, tiraItem }: Readonly<PropsCorpo>) {
  const lista = s.tipo === 'lista'
  const cartoes = s.tipo === 'cartoes'
  if (ed && lista) {
    return (
      <ul className="fl">
        {textos.map((x, j) => (
          <li key={j} /* NOSONAR */>
            <span className="nlrow">
              <TextoNl
                nl={'itens.' + j}
                valor={x}
                rotulo={'Item ' + (j + 1)}
                muda={(v) => mudaItens(textos.map((t, n) => (n === j ? v : t)))}
                onKeyDown={(e) => teclaDeLista(e, k, 'itens', textos, j, mudaItens)}
              />
              <button type="button" className="nlx" aria-label={'Tirar o item ' + (j + 1)} onClick={() => tiraItem(j)}>
                {ICONE_TIRAR}
              </button>
            </span>
          </li>
        ))}
      </ul>
    )
  }
  if (lista && tem) {
    return (
      <ul className="fl">
        {textos.map((x, j) => (
          <li key={j} /* NOSONAR */>{x}</li>
        ))}
      </ul>
    )
  }
  if (ed && cartoes) {
    const cs = s.itens.map(cartao)
    const mudaCartao = (j: number, parte: Partial<ItemCartao>) =>
      mudaItens(cs.map((m, n) => (n === j ? { ...m, ...parte } : m)))
    return (
      <div className="grid met">
        {cs.map((m, j) => (
          <div key={j} className="c nlit" /* NOSONAR */>
            <h3 className="ctit">
              <LinhaNl
                nl={'itens.' + j + '.t'}
                valor={m.t}
                placeholder="Título"
                rotulo={'Título do cartão ' + (j + 1)}
                muda={(v) => mudaCartao(j, { t: v })}
              />
            </h3>
            <p className="sectxt">
              <TextoNl
                nl={'itens.' + j + '.d'}
                valor={m.d}
                placeholder="Explicação"
                rotulo={'Explicação do cartão ' + (j + 1)}
                muda={(v) => mudaCartao(j, { d: v })}
              />
            </p>
            <button type="button" className="nlx" aria-label={'Tirar o cartão ' + (j + 1)} onClick={() => tiraItem(j)}>
              {ICONE_TIRAR}
            </button>
          </div>
        ))}
      </div>
    )
  }
  if (cartoes && tem) {
    return (
      <div className="grid met">
        {s.itens.map(cartao).map((m, j) => (
          <div key={j} className="c" /* NOSONAR */>
            <h3 className="ctit">{m.t}</h3>
            <p className="sectxt">{m.d}</p>
          </div>
        ))}
      </div>
    )
  }
  return null
}

type PropsSecao = {
  s: SecaoCampanha
  i: number
  origem: boolean
  ordem: string
  cabeca: ReturnType<ReturnType<typeof useOrdena>['cabeca']>
  alca: ReturnType<ReturnType<typeof useOrdena>['alca']>
}

function Secao({ s, i, origem, ordem, cabeca, alca }: Readonly<PropsSecao>) {
  const raiz = useRef<HTMLElement>(null)
  const nivel = useNivel()
  const k = 'sec:' + s.id
  const titulo = s.titulo || 'sem título'

  const ed = useBloco(k, raiz, {
    abre: () => {
      const x = secaoAtual(s.id)
      if (!x || x.itens.length) return
      if (x.tipo === 'lista') mudaSecao(s.id, (y) => ({ ...y, itens: [''] }))
      if (x.tipo === 'cartoes') mudaSecao(s.id, (y) => ({ ...y, itens: [{ t: '', d: '' }] }))
    },
    limpa: () => {
      const x = secaoAtual(s.id)
      if (x?.itens.some(itemVazio)) mudaSecao(s.id, (y) => ({ ...y, itens: y.itens.filter((it) => !itemVazio(it)) }))
    },
    vazio: () => {
      const x = secaoAtual(s.id)
      return !x || (!x.titulo.trim() && !x.texto.trim() && x.itens.every(itemVazio))
    },
    tira: () => tiraSecao(s.id),
  })

  const muda = (parte: Partial<SecaoCampanha>) => mudaSecao(s.id, (y) => ({ ...y, ...parte }))
  const mudaItens = (itens: (string | ItemCartao)[]) => mudaSecao(s.id, (y) => ({ ...y, itens }))
  const lista = s.tipo === 'lista'
  const cartoes = s.tipo === 'cartoes'
  const textos = s.itens.map((x) => (typeof x === 'string' ? x : x.t))
  const tem = s.itens.length > 0 && (lista || cartoes)

  function poeItem(): void {
    pedeFoco(k, 'itens.' + s.itens.length)
    mudaItens([...s.itens, cartoes ? { t: '', d: '' } : ''])
  }

  function tiraItem(j: number): void {
    const foco = s.itens.length > 1 ? 'itens.' + Math.max(0, j - 1) : 'titulo'
    const sem = (y: SecaoCampanha) => ({ ...y, itens: y.itens.filter((_, n) => n !== j) })
    pedeFoco(k, foco)
    if (cartoes && !itemVazio(s.itens[j] ?? '')) {
      comDesfazer('Item removido', () => mudaSecao(s.id, sem))
      return
    }
    mudaSecao(s.id, sem)
  }

  const adds: { rot: string; faz: () => void }[] = []
  if (lista) adds.push({ rot: 'item', faz: poeItem })
  if (cartoes) adds.push({ rot: 'cartão', faz: poeItem })

  const corpo = <CorpoDaSecao s={s} ed={ed} k={k} textos={textos} tem={tem} mudaItens={mudaItens} tiraItem={tiraItem} />

  const rotuloTexto = s.tipo === 'texto' ? 'Texto' : 'Texto de abertura (opcional)'

  return (
    <motion.section // NOSONAR
      ref={raiz}
      layout={nivel === 'completo' ? 'position' : false}
      layoutDependency={ordem}
      transition={{ layout: { duration: DUR.media, ease: CURVA.move } }}
      className={'sec-wrap' + (ed ? ' nled' : '') + (origem ? ' ord-origem' : '')}
      data-item={i}
      data-monta
      aria-label={s.titulo || 'Seção sem título'}
      data-nlb={ed ? k : undefined}
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <div className="sechd" {...cabeca}>
        <button
          {...alca}
          aria-label={'Mover a seção ' + titulo + ' (arraste, use as setas ou clique para escolher a posição)'}
        >
          {ALCA}
        </button>
        <h2 className="sec">
          {ed ? (
            <LinhaNl
              nl="titulo"
              valor={s.titulo}
              placeholder="Título da seção"
              rotulo="Título da seção"
              foco
              muda={(v) => muda({ titulo: v })}
            />
          ) : (
            s.titulo || 'Sem título'
          )}
        </h2>
        <span className="blktools">
          <Lapis k={k} rotulo={'a seção ' + titulo} />
        </span>
      </div>
      {ed && (
        <p className="lead sectxt m0">
          <TextoNl
            nl="texto"
            valor={s.texto}
            placeholder={rotuloTexto}
            rotulo={rotuloTexto}
            muda={(v) => muda({ texto: v })}
          />
        </p>
      )}
      {!ed && s.texto && <p className="lead sectxt m0">{s.texto}</p>}
      {corpo}
      {!ed && !s.texto && !tem && <p className="muted sm m0">Seção vazia.</p>}
      {ed && (
        <FimEdicao
          adds={adds}
          tira={{ rot: 'Remover seção', faz: () => comDesfazer('Seção removida', () => tiraSecao(s.id)) }}
        />
      )}
    </motion.section>
  )
}

/* ---------- GRADE ---------- */

function Secoes({
  c,
  cid,
  nPistas,
  nSessoes,
}: Readonly<{ c: CampanhaGuia; cid: number; nPistas: number; nSessoes: number }>) {
  const secoes = c.secoes
  const ord = useOrdena<HTMLDivElement>({
    n: secoes.length,
    rotulo: (i) => secoes[i]?.titulo || 'Seção sem título',
    move: (de, para) => mudaCampanha((x) => ({ ...x, secoes: moverNaLista(x.secoes, de, para) })),
  })
  useArranjo(ord.lista)
  const ordem = ord.ordem()
  const chaveOrdem = ordem.map((i) => secoes[i]?.id).join('|')

  return (
    <div className="seccols" ref={ord.lista}>
      <PrimeirosPassos c={c} cid={cid} nPistas={nPistas} nSessoes={nSessoes} />
      {ordem.map((i) => {
        const s = secoes[i]
        if (!s) return null
        return (
          <Secao
            key={s.id}
            s={s}
            i={i}
            origem={ord.arrastando === i}
            ordem={chaveOrdem}
            cabeca={ord.cabeca(i)}
            alca={ord.alca(i)}
          />
        )
      })}
    </div>
  )
}

function novaSecao(tipo: string): void {
  const id = uid('q')
  let itens: (string | ItemCartao)[] = []
  if (tipo === 'lista') itens = ['']
  else if (tipo === 'cartoes') itens = [{ t: '', d: '' }]
  mudaCampanha((c) => ({ ...c, secoes: [...c.secoes, { id, titulo: '', tipo, texto: '', itens }] }))
  abreEdicao('sec:' + id, { novo: true })
}

function escolheSecao(ancora: HTMLElement, temIndice: boolean): void {
  const itens = TIPOS_SEC.map(([valor, rotulo]) => ({ valor, rotulo }))
  if (!temIndice) itens.push({ valor: 'indice', rotulo: 'Índice de livro (atalhos para páginas do PDF)' })
  menu(
    ancora,
    'Que tipo de seção?',
    itens,
    (t) => {
      if (t === 'indice') abreEdicao('idx', { novo: true })
      else novaSecao(t)
    },
    { alinha: 'esquerda' },
  )
}

/* ---------- TELA ---------- */

const ESQUELETO = [
  ['e1', 'alto'],
  ['e2', 'medio'],
  ['e3', 'baixo'],
  ['e4', 'medio'],
] as const

function Esqueleto({ cid }: Readonly<{ cid: number }>) {
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))
  return (
    <>
      <Cabeca eyebrow={c?.sistema || 'sistema não definido'} titulo={c?.nome || 'Sem título'} />
      <div className="seccols" aria-hidden="true">
        {ESQUELETO.map(([id, b]) => (
          <div key={id} className={'caixa esqueleto ' + b} data-monta />
        ))}
      </div>
    </>
  )
}

function Pronta({ cid }: Readonly<{ cid: number }>) {
  const guia = useGuiaDaTela()
  const c = guia.campanha
  const sessoes = guia.sessoes
  const nPistas = guia.elenco.pistas.length
  return (
    <>
      <Cabecalho c={c} cid={cid} />
      <Proxima sessoes={sessoes} cid={cid} />
      <Secoes c={c} cid={cid} nPistas={nPistas} nSessoes={sessoes.length} />
      <div className="addrow mt-7" data-monta>
        <button
          type="button"
          className="addbtn"
          id="secAdd"
          aria-haspopup="menu"
          aria-expanded="false"
          onClick={(e) => escolheSecao(e.currentTarget, c.indiceAS.length > 0)}
        >
          + seção
        </button>
      </div>
      <IndiceDosLivros indice={c.indiceAS} titulo={c.indiceTitulo} />
    </>
  )
}

export function TelaCampanha({ cid }: Readonly<{ cid: number }>) {
  return (
    <ComGuia cid={cid} esqueleto={<Esqueleto cid={cid} />}>
      <Pronta cid={cid} />
    </ComGuia>
  )
}
