import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { navega } from '@/shared/navigation/navigation'
import {
  rotuloDaVisao,
  secaoDaTela,
  secoesDaTela,
  secoesDaVisao,
  type Direcao,
  type ViewDoJogador,
} from '@/shared/navigation/routes'
import { Troca } from '@/shared/ui/stage'
import { ComGuia, EsqueletoLista } from '@/shared/ui/guide-gate'
import { IniciativaPublica } from '@/features/sessions/initiative'
import { Cabeca } from '@/shared/ui/page'
import { usePaginacao } from '@/shared/ui/pagination'
import { SubNav, useDirecaoSub } from '@/shared/ui/subnav'
import { Jogadores } from './Players'
import { PassosDoJogador } from './player-steps'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { lojaGuia, mudaCampanha, useGuia } from '@/shared/state/guide'
import { IMG } from '@/shared/lib/media'
import type { Vocab } from '@/shared/lib/vocab'
import { paginaInicial } from '@/shared/state/pages'
import { lojaApp, publicaCampanhaNaMesa, salvarMesa, useApp, useVocab } from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { tomaResumo } from '@/features/sessions/summaries'
import { comDesfazer } from '@/shared/state/undo'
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
import { aviso } from '@/shared/layers/layers'
import { abrirLiberar } from './release'
import { projetar } from '@/features/cast/viewer'
import { FichasDaMesa } from '@/features/sheets/SheetList'

const PARADA: Direcao = { tipo: 'nenhuma' }

type Resumo = { n?: number | string; titulo?: string; data?: string; texto?: string }
type Retrato = { id?: string; nome: string; img?: string; desc?: string; texto?: string }
type Grupo = { t: string; itens: string[] }
type Post = { id: number; usuarioId?: number; autor?: string; em?: string; texto?: string }

function txt(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

function listaDa<T>(m: Record<string, unknown> | null, k: string): T[] {
  const v = m?.[k]
  return Array.isArray(v) ? (v as T[]) : []
}

function grupos(v: unknown): Grupo[] {
  if (!Array.isArray(v)) return []
  return v.map((g: unknown) => {
    const o = (g && typeof g === 'object' ? g : {}) as { t?: unknown; itens?: unknown }
    return { t: txt(o.t), itens: Array.isArray(o.itens) ? o.itens.map((x) => String(x ?? '')) : [] }
  })
}

/* ---------- DATAS ---------- */

const DATA = /^(\d{2})\/(\d{2})\/(\d{4})$/

function dataValida(s: string): boolean {
  const m = DATA.exec(s)
  if (!m) return false
  const [d, mes, a] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const x = new Date(a, mes - 1, d)
  return x.getFullYear() === a && x.getMonth() === mes - 1 && x.getDate() === d
}

function dataNum(s: unknown): number {
  const m = DATA.exec(txt(s))
  return m ? Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]) : 0
}

function hoje(): string {
  const d = new Date()
  return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear()
}

function mascaraData(v: string): string {
  const d = v.replaceAll(/\D/g, '').slice(0, 8)
  let o = d.slice(0, 2)
  if (d.length > 2) o += '/' + d.slice(2, 4)
  if (d.length > 4) o += '/' + d.slice(4)
  return o
}

function quando(t: string | undefined): string {
  if (!t) return ''
  const d = new Date(t)
  return (
    d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) +
    ' ' +
    d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  )
}

/* ---------- RESUMOS ---------- */

function resumosAgora(): Resumo[] {
  return listaDa<Resumo>(lojaApp.get().mesaBruta, 'resumos')
}

function mudaResumo(ix: number, parte: Partial<Resumo>): void {
  salvarMesa({ resumos: resumosAgora().map((r, j) => (j === ix ? { ...r, ...parte } : r)) })
}

function tiraResumo(ix: number): void {
  salvarMesa({ resumos: resumosAgora().filter((_, j) => j !== ix) })
}

type PropsResumo = {
  r: Resumo
  ix: number
  aberto: boolean
  mestre: boolean
  abre: (ix: number) => void
  fecha: (ix: number) => void
}

function ItemResumo({ r, ix, aberto, mestre, abre, fecha }: Readonly<PropsResumo>) {
  const { Vm, vmin } = useVocab()
  const raiz = useRef<HTMLDetailsElement>(null)
  const k = 'res:' + ix
  const titulo = txt(r.titulo)
  const texto = txt(r.texto)

  const ed = useBloco(k, raiz, {
    vazio: () => {
      const x = resumosAgora()[ix]
      return !x || (!txt(x.titulo).trim() && !txt(x.texto).trim())
    },
    tira: () => tiraResumo(ix),
    fecha: () => {
      const x = resumosAgora()[ix]
      if (!x) return
      let data = txt(x.data)
      if (data && !dataValida(data)) {
        aviso('A data não ficou certa e saiu do resumo. Use dd/mm/aaaa.', 'aviso')
        data = ''
      }
      const limpo = { titulo: txt(x.titulo).trim(), n: Number(x.n) || 1, data }
      if (limpo.titulo !== x.titulo || limpo.n !== x.n || limpo.data !== x.data) mudaResumo(ix, limpo)
    },
  })

  const remove = () => comDesfazer('Resumo removido', () => tiraResumo(ix))

  return (
    <details // NOSONAR
      ref={raiz}
      className="resitem"
      data-res={ix}
      data-monta
      open={aberto || ed}
      data-nlb={ed ? k : undefined}
      onToggle={(e) => {
        if (ed) return
        if (e.currentTarget.open) abre(ix)
        else fecha(ix)
      }}
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <summary onClick={ed ? (e) => e.preventDefault() : undefined}>
        <span className="rnum">
          {Vm('sessao')}{' '}
          {ed ? (
            <LinhaNl
              nl="n"
              valor={String(r.n ?? '')}
              rotulo={'Número da ' + vmin('sessao')}
              curto
              numerico
              muda={(v) => mudaResumo(ix, { n: v.replaceAll(/\D/g, '').slice(0, 4) })}
            />
          ) : (
            r.n || '?'
          )}
        </span>
        <b>
          {ed ? (
            <LinhaNl
              nl="titulo"
              valor={titulo}
              placeholder="Título"
              rotulo="Título"
              foco
              muda={(v) => mudaResumo(ix, { titulo: v })}
            />
          ) : (
            titulo || 'Sem título'
          )}
        </b>
        {ed && (
          <span className="rsdata">
            <LinhaNl
              nl="data"
              valor={txt(r.data)}
              placeholder="dd/mm/aaaa"
              rotulo="Data, dd/mm/aaaa"
              curto
              numerico
              muda={(v) => mudaResumo(ix, { data: mascaraData(v) })}
            />
          </span>
        )}
        {!ed && r.data && <span className="rsdata">{r.data}</span>}
      </summary>
      <div className="resbody">
        <div className="restxt">
          {ed && (
            <TextoNl
              nl="texto"
              valor={texto}
              placeholder="O que aconteceu"
              rotulo="O que aconteceu"
              muda={(v) => mudaResumo(ix, { texto: v })}
            />
          )}
          {!ed && (texto ? <span className="sectxt">{texto}</span> : <span className="muted">Sem texto.</span>)}
        </div>
        {ed && <FimEdicao tira={{ rot: 'Remover resumo', faz: remove }} />}
        {!ed && mestre && (
          <div className="resacts">
            <Lapis k={k} rotulo={'o resumo ' + (titulo || 'sem título')} />
            <button type="button" className="tbtn d" data-mresd={ix} onClick={remove}>
              Remover
            </button>
          </div>
        )}
      </div>
    </details>
  )
}

function Resumos({ mestre }: Readonly<{ mestre: boolean }>) {
  const { vmin } = useVocab()
  const bruta = useApp((e) => e.mesaBruta)
  const resumos = useMemo(() => listaDa<Resumo>(bruta, 'resumos'), [bruta])
  const ordem = useMemo(
    () =>
      resumos
        .map((r, ix) => ({ r, ix }))
        .sort((a, b) => (Number(b.r.n) || 0) - (Number(a.r.n) || 0) || dataNum(b.r.data) - dataNum(a.r.data)),
    [resumos],
  )
  const [aberto, setAberto] = useState<number | null>(null)
  const abertoAgora = aberto ?? ordem[0]?.ix ?? -1
  const pg = usePaginacao('mesa:resumos', ordem, 10, 'Páginas dos resumos')

  function novo(pre?: Resumo): void {
    const l = resumosAgora()
    const prox = l.reduce((m, x) => Math.max(m, Number(x.n) || 0), 0) + 1
    const ix = l.length
    salvarMesa({ resumos: [...l, pre ?? { n: prox, titulo: '', data: hoje(), texto: '' }] })
    paginaInicial('mesa:resumos')
    setAberto(ix)
    pedeFoco('res:' + ix, pre ? 'texto' : 'titulo')
    abreEdicao('res:' + ix, { novo: true })
  }

  const novoAgora = useRef(novo)
  novoAgora.current = novo
  useEffect(() => {
    const r = mestre ? tomaResumo() : null
    if (r) novoAgora.current(r)
  }, [mestre])

  function fecha(ix: number): void {
    if (abertoAgora === ix) setAberto(-1)
  }

  return (
    <>
      {mestre && (
        <div className="addrow mb-3" data-monta>
          <button type="button" className="btn sec" id="mAddRes" onClick={() => novo()}>
            + Resumo de {vmin('sessao')}
          </button>
        </div>
      )}
      {ordem.length ? (
        <div className="reslist">
          {pg.itens.map((o) => (
            <ItemResumo
              key={o.ix}
              r={o.r}
              ix={o.ix}
              aberto={abertoAgora === o.ix}
              mestre={mestre}
              abre={setAberto}
              fecha={fecha}
            />
          ))}
        </div>
      ) : (
        <Vazio chave="resumos" monta>
          Nenhum resumo publicado ainda.
        </Vazio>
      )}
      {pg.nav}
    </>
  )
}

/* ---------- EVIDENCIAS E QUEM E QUEM ---------- */

function chaveDe(x: Retrato, i: number): string {
  return x.id ?? x.nome + ':' + i
}

function Evidencias({ cid, mestre }: Readonly<{ cid: number; mestre: boolean }>) {
  const { vmin } = useVocab()
  const bruta = useApp((e) => e.mesaBruta)
  const ev = useMemo(() => listaDa<Retrato>(bruta, 'ev'), [bruta])
  const pg = usePaginacao('mesa:ev', ev, 24, 'Páginas de ' + vmin('evidencias'))
  if (!ev.length && mestre) {
    return (
      <Vazio
        chave="evidencias"
        monta
        acao={
          <button
            type="button"
            className="btn sec m"
            id="mEvCriar"
            onClick={() => navega({ tela: 'campanha', cid, view: 'elenco', sub: 'pistas', extra: '' })}
          >
            Criar no Elenco
          </button>
        }
      >
        Nenhuma {vmin('evidencia')} liberada. Crie no Elenco e libere quando a {vmin('mesa')} encontrar.
      </Vazio>
    )
  }
  if (!ev.length)
    return (
      <Vazio chave="evidencias" monta>
        Nada encontrado ainda.
      </Vazio>
    )
  return (
    <>
      <div className="evgrid">
        {pg.itens.map((x, i) => (
          <figure key={chaveDe(x, pg.ini + i)} className="evcard" data-monta>
            {x.img ? (
              <button
                type="button"
                className="evimg"
                aria-label={'Ver em tela cheia: ' + x.nome}
                onClick={(e) => projetar(txt(x.img), x.nome, { origem: e.currentTarget })}
              >
                <img src={IMG(x.img, 'mini')} alt="" loading="lazy" />
              </button>
            ) : (
              <div className="evno">sem imagem</div>
            )}
            <figcaption>
              <b>{x.nome}</b>
              {x.texto && <p>{x.texto}</p>}
            </figcaption>
          </figure>
        ))}
      </div>
      {pg.nav}
    </>
  )
}

function QuemEQuem() {
  const bruta = useApp((e) => e.mesaBruta)
  const npcs = useMemo(() => listaDa<Retrato>(bruta, 'npcs'), [bruta])
  const locais = useMemo(() => listaDa<Retrato>(bruta, 'locais'), [bruta])
  const pn = usePaginacao('mesa:npcs', npcs, 24, 'Páginas das pessoas')
  const pl = usePaginacao('mesa:locais', locais, 24, 'Páginas dos lugares')
  return (
    <>
      <h2 className="sec" data-monta>
        Pessoas
      </h2>
      {npcs.length ? (
        <div className="qgrid">
          {pn.itens.map((x, i) => (
            <div key={chaveDe(x, pn.ini + i)} className="qcard" data-monta>
              {x.img && <img src={IMG(x.img, 'mini')} alt={'Retrato de ' + x.nome} loading="lazy" />}
              <div>
                <b>{x.nome}</b>
                <p>{x.desc ?? ''}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Vazio chave="quem">Ninguém conhecido ainda.</Vazio>
      )}
      {pn.nav}
      <h2 className="sec mt-6" data-monta>
        Lugares
      </h2>
      {locais.length ? (
        <div className="cadgrid">
          {pl.itens.map((x, i) => (
            <article key={chaveDe(x, pl.ini + i)} className="cad mloc" data-monta>
              {x.img ? (
                <button
                  type="button"
                  className="ci"
                  aria-label={'Ver em tela cheia: ' + x.nome}
                  onClick={(e) => projetar(txt(x.img), x.nome, { origem: e.currentTarget })}
                >
                  <img src={IMG(x.img, 'mini')} alt="" loading="lazy" />
                </button>
              ) : (
                <div className="ci">sem imagem</div>
              )}
              <div className="cb">
                <b>{x.nome}</b>
                {x.desc && <p>{x.desc}</p>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Vazio chave="locais">Nenhum lugar registrado ainda.</Vazio>
      )}
      {pl.nav}
    </>
  )
}

/* ---------- CONSULTA RAPIDA ---------- */

function refAgora(): Grupo[] {
  return grupos(lojaGuia.get().guia?.campanha.referencia)
}

function mudaRef(l: Grupo[]): void {
  mudaCampanha((c) => ({ ...c, referencia: l }))
  publicaCampanhaNaMesa()
}

function poeGrupo(): void {
  const l = refAgora()
  pedeFoco('ref', 'referencia.' + l.length + '.t')
  mudaRef([...l, { t: '', itens: [''] }])
}

function GrupoEditavel({ g, i, total }: Readonly<{ g: Grupo; i: number; total: number }>) {
  const base = 'referencia.' + i + '.itens'
  const mudaGrupo = (parte: Partial<Grupo>) => mudaRef(refAgora().map((x, j) => (j === i ? { ...x, ...parte } : x)))
  const mudaItens = (itens: string[]) => mudaGrupo({ itens })

  function tiraItem(j: number): void {
    pedeFoco('ref', g.itens.length > 1 ? base + '.' + Math.max(0, j - 1) : 'referencia.' + i + '.t')
    mudaItens(g.itens.filter((_, n) => n !== j))
  }

  function tiraGrupo(): void {
    pedeFoco('ref', total > 1 ? 'referencia.' + Math.max(0, i - 1) + '.t' : '')
    comDesfazer('Grupo removido', () => mudaRef(refAgora().filter((_, j) => j !== i)))
  }

  return (
    <section className="regblk nlit">
      <h2 className="regtit">
        <LinhaNl
          nl={'referencia.' + i + '.t'}
          valor={g.t}
          placeholder="Título do grupo"
          rotulo={'Título do grupo ' + (i + 1)}
          muda={(v) => mudaGrupo({ t: v })}
        />
      </h2>
      <ul className="fl">
        {g.itens.map((x, j) => (
          <li key={j} /* NOSONAR */>
            <span className="nlrow">
              <TextoNl
                nl={base + '.' + j}
                valor={x}
                rotulo={'Item ' + (j + 1)}
                muda={(v) => mudaItens(g.itens.map((t, n) => (n === j ? v : t)))}
                onKeyDown={(e) => teclaDeLista(e, 'ref', base, g.itens, j, mudaItens)}
              />
              <button type="button" className="nlx" aria-label={'Tirar o item ' + (j + 1)} onClick={() => tiraItem(j)}>
                {ICONE_TIRAR}
              </button>
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="nladd"
        onClick={() => {
          pedeFoco('ref', base + '.' + g.itens.length)
          mudaItens([...g.itens, ''])
        }}
      >
        + item
      </button>
      <button type="button" className="nlx" aria-label={'Tirar o grupo ' + (g.t || i + 1)} onClick={tiraGrupo}>
        {ICONE_TIRAR}
      </button>
    </section>
  )
}

function Consulta({ mestre, lista }: Readonly<{ mestre: boolean; lista: Grupo[] }>) {
  const { vmin } = useVocab()
  const raiz = useRef<HTMLDivElement>(null)
  const ed = useBloco('ref', raiz, {
    abre: () => {
      if (!refAgora().length) mudaRef([{ t: '', itens: [''] }])
    },
    limpa: () => {
      const l = refAgora()
      const limpo = l
        .map((g) => ({ t: g.t.trim(), itens: g.itens.filter((x) => x.trim()) }))
        .filter((g) => g.t || g.itens.length)
      if (JSON.stringify(limpo) !== JSON.stringify(l)) mudaRef(limpo)
    },
  })

  let corpo: ReactNode = null
  if (ed) {
    corpo = (
      <div className="reggrid">
        {lista.map((g, i) => (
          <GrupoEditavel key={i} /* NOSONAR */ g={g} i={i} total={lista.length} />
        ))}
      </div>
    )
  } else if (lista.length) {
    corpo = (
      <div className="reggrid">
        {lista.map((g, i) => (
          <section key={i} /* NOSONAR */ className="regblk" data-monta>
            <h2 className="regtit">{g.t}</h2>
            <ul className="fl">
              {g.itens.map((x, j) => (
                <li key={j} /* NOSONAR */>{x}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    )
  }

  return (
    <div // NOSONAR
      ref={raiz}
      data-nlb={ed ? 'ref' : undefined}
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      {(lista.length > 0 || mestre) && (
        <p className="lead" data-monta>
          Resumo das mecânicas para não travar a {vmin('mesa')}. Em caso de dúvida, o livro manda.
          {mestre && (
            <>
              {' '}
              <Lapis k="ref" rotulo={'a ' + vmin('referencia')} />
            </>
          )}
        </p>
      )}
      {!lista.length && !ed && mestre && (
        <p className="empty" data-monta>
          Nada aqui ainda. Use o lápis para escrever o resumo de regras da sua {vmin('mesa')}.
        </p>
      )}
      {!lista.length && !mestre && (
        <Vazio chave="consulta" monta>
          Quando o {vmin('mestre')} escrever o resumo de regras, ele aparece aqui.
        </Vazio>
      )}
      {corpo}
      {ed && <FimEdicao adds={[{ rot: 'grupo', faz: poeGrupo }]} />}
    </div>
  )
}

function ConsultaDoMestre() {
  const bruta = useGuia((e) => e.guia?.campanha.referencia)
  const lista = useMemo(() => grupos(bruta), [bruta])
  return <Consulta mestre lista={lista} />
}

function ConsultaDaMesa() {
  const bruta = useApp((e) => e.mesaBruta?.referencia)
  const lista = useMemo(() => grupos(bruta), [bruta])
  return <Consulta mestre={false} lista={lista} />
}

/* ---------- ANOTACOES ---------- */

const CHAVE_TAM = 'grim_notas_tam'

function tamanhoGuardado(): { w: number; h: number } | null {
  try {
    const g = JSON.parse(lerLocal(CHAVE_TAM) || 'null') as { w?: number; h?: number } | null
    return g?.w && g.h ? { w: g.w, h: g.h } : null
  } catch {
    return null
  }
}

function Notas({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const eu = useApp((e) => e.eu?.id ?? 0)
  const chave = 'grim_notas_' + cid + '_' + eu
  const [texto, setTexto] = useState(() => lerLocal(chave))
  const [estado, setEstado] = useState('')
  const [tam, setTam] = useState(tamanhoGuardado)
  const mexeu = useRef(false)
  const puxou = useRef(false)
  const caixa = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    let vivo = true
    api<{ texto?: unknown }>('/api/c/' + cid + '/notas')
      .then((r) => {
        if (!vivo) return
        if (typeof r?.texto === 'string' && !mexeu.current) setTexto(r.texto)
        setEstado('na sua conta')
      })
      .catch(() => {
        if (vivo) setEstado('guardado só neste aparelho')
      })
    return () => {
      vivo = false
    }
  }, [cid])

  useEffect(() => {
    const t = caixa.current
    if (!t || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      if (!puxou.current || !t.offsetWidth) return
      gravarLocal(CHAVE_TAM, JSON.stringify({ w: t.offsetWidth, h: t.offsetHeight }))
    })
    ro.observe(t)
    return () => ro.disconnect()
  }, [])

  function salva(): void {
    gravarLocal(chave, texto)
    setEstado('salvando…')
    api('/api/c/' + cid + '/notas', { method: 'PUT', body: { texto } })
      .then(() => setEstado('salvo'))
      .catch(() => setEstado('não consegui salvar na conta, ficou neste aparelho'))
  }

  function padrao(): void {
    puxou.current = false
    setTam(null)
    const t = caixa.current
    if (t) {
      t.style.width = ''
      t.style.height = ''
    }
    gravarLocal(CHAVE_TAM, '')
  }

  return (
    <>
      <p className="lead" id="mNotasDica" data-monta>
        Só você vê isto, nem o {vmin('mestre')}.
      </p>
      <label className="sr-only" htmlFor="mNotas">
        Minhas anotações
      </label>
      <textarea
        ref={caixa}
        id="mNotas"
        className="nota"
        data-monta
        aria-describedby="mNotasDica"
        placeholder="Teorias, nomes, números de telefone, o que for…"
        value={texto}
        style={tam ? { width: tam.w, height: tam.h } : undefined}
        onPointerDown={() => {
          puxou.current = true
        }}
        onChange={(e) => {
          mexeu.current = true
          setTexto(e.target.value)
        }}
      />
      <div className="notaft">
        <button type="button" className="btn" id="mNotaSave" onClick={salva}>
          Salvar
        </button>
        <output className="muted sm" id="mNotaSt">
          {estado}
        </output>
        <span className="esp" />
        <button
          type="button"
          className="tbtn"
          id="mNotaTam"
          title="Arraste o canto da caixa para mudar o tamanho"
          onClick={padrao}
        >
          Tamanho padrão
        </button>
      </div>
    </>
  )
}

/* ---------- MURAL ---------- */

function Mural({ cid, mestre }: Readonly<{ cid: number; mestre: boolean }>) {
  const { vmin } = useVocab()
  const eu = useApp((e) => e.eu?.id ?? 0)
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const pg = usePaginacao('mural', posts ?? [], 10, 'Páginas do mural')

  const carrega = useCallback(() => {
    api<Post[]>('/api/c/' + cid + '/mural')
      .then((r) => {
        setPosts(Array.isArray(r) ? r : [])
        setFalhou(false)
      })
      .catch(() => setFalhou(true))
  }, [cid])

  useEffect(() => {
    carrega()
  }, [carrega])

  function publica(): void {
    const t = texto.trim()
    if (!t || enviando) return
    setEnviando(true)
    api('/api/c/' + cid + '/mural', { method: 'POST', body: { texto: t.slice(0, 2000) } })
      .then(() => {
        setTexto('')
        paginaInicial('mural')
        carrega()
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e) || 'Não consegui postar', 'erro'))
      .finally(() => setEnviando(false))
  }

  function apaga(id: number): void {
    api('/api/c/' + cid + '/mural/' + encodeURIComponent(id), { method: 'DELETE' })
      .then(carrega)
      .catch(() => aviso('Não consegui apagar', 'erro'))
  }

  let lista: ReactNode
  if (falhou && !posts)
    lista = (
      <ErroAoCarregar
        texto="Não consegui ler o mural."
        tentar={() => {
          setFalhou(false)
          carrega()
        }}
      />
    )
  else if (!posts) lista = <CarregandoLista />
  else if (!posts.length) lista = <Vazio chave="mural">Nenhum recado ainda. Começa você.</Vazio>
  else {
    lista = (
      <>
        {pg.itens.map((p) => (
          <article key={p.id} className="post" data-monta>
            <header>
              <b>{p.autor || 'Alguém'}</b>
              <span className="muted sm">{quando(p.em)}</span>
              {(mestre || String(p.usuarioId) === String(eu)) && (
                <button type="button" className="tbtn d" data-mdel={p.id} onClick={() => apaga(p.id)}>
                  Apagar
                </button>
              )}
            </header>
            <p className="sectxt">{p.texto}</p>
          </article>
        ))}
        {pg.nav}
      </>
    )
  }

  return (
    <>
      <p className="lead" id="mPostDica" data-monta>
        Visível para todo mundo da {vmin('mesa')}, inclusive o {vmin('mestre')}.
      </p>
      <div className="composer" data-monta>
        <label className="sr-only" htmlFor="mPost">
          Novo recado no mural
        </label>
        <textarea
          id="mPost"
          aria-describedby="mPostDica"
          placeholder="Uma teoria, uma pergunta, um lembrete…"
          value={texto}
          maxLength={2000}
          onChange={(e) => setTexto(e.target.value)}
        />
        <button type="button" className="btn" id="mPostGo" disabled={enviando} onClick={publica}>
          {enviando ? 'Publicando…' : 'Publicar'}
        </button>
      </div>
      <div id="mural" className="mural" aria-live="polite">
        {lista}
      </div>
    </>
  )
}

/* ---------- SECOES ---------- */

function Secao({ k, cid, mestre }: Readonly<{ k: string; cid: number; mestre: boolean }>) {
  if (k === 'ev') return <Evidencias cid={cid} mestre={mestre} />
  if (k === 'quem') return <QuemEQuem />
  if (k === 'regras') return mestre ? <ConsultaDoMestre /> : <ConsultaDaMesa />
  if (k === 'fichas') return <FichasDaMesa cid={cid} mestre={mestre} />
  if (k === 'notas') return <Notas cid={cid} />
  if (k === 'mural') return <Mural cid={cid} mestre={mestre} />
  if (k === 'jogadores') return <Jogadores cid={cid} />
  if (mestre) return <Resumos mestre />
  return (
    <>
      <PassosDoJogador cid={cid} />
      <Resumos mestre={false} />
    </>
  )
}

function MesaDoMestre({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  const { Vm, vmin } = useVocab()
  const nome = useApp((e) => e.campanhas.find((c) => c.id === cid)?.nome ?? '')
  const secoes = secoesDaVisao(Vm)
  const ids = secoes.map(([id]) => id)
  const atual = ids.includes(sub) ? sub : 'resumos'
  const dir = useDirecaoSub(ids, atual)
  const mostrar = 'Mostrar aos ' + vmin('jogadores')

  return (
    <>
      <Cabeca eyebrow={nome} titulo={rotuloDaVisao(vmin)} />
      <IniciativaPublica />
      <div className="gmstrip" data-monta>
        <span>
          {atual === 'notas' ? 'Só você vê estas anotações.' : 'Isto é o que os ' + vmin('jogadores') + ' veem.'}
        </span>
        <button
          type="button"
          className="btn sec m"
          id="mLib"
          onClick={(e) => abrirLiberar({ titulo: mostrar, origem: e.currentTarget })}
        >
          {mostrar}
        </button>
      </div>
      <div data-monta>
        <SubNav
          rotulo={'Partes da ' + rotuloDaVisao(vmin).toLowerCase()}
          itens={secoes.map(([id, rotulo]) => ({ id, rotulo }))}
          atual={atual}
          traco="traco-mesa"
          dado="msec"
          vai={(k) => navega({ tela: 'campanha', cid, view: 'mesa', sub: k, extra: '' }, { manterRolagem: true })}
        />
      </div>
      <Troca chave={atual} dir={dir} modo="parte">
        <div className="mesabody">
          <Secao k={atual} cid={cid} mestre />
        </div>
      </Troca>
    </>
  )
}

function tituloDaTela(view: ViewDoJogador, Vm: Vocab): string {
  if (view === 'personagem') return Vm('meuPersonagem')
  if (view === 'consulta') return Vm('consulta')
  return view === 'diario' ? 'Diário' : 'Descobertas'
}

function PartesDoJogador({ cid, view, sub }: Readonly<{ cid: number; view: ViewDoJogador; sub: string }>) {
  const { Vm } = useVocab()
  const secoes = secoesDaTela(view, Vm)
  const ids = secoes.map(([id]) => id)
  const atual = secaoDaTela(view, sub)
  const dir = useDirecaoSub(ids, atual)
  if (secoes.length < 2)
    return (
      <div className="mesabody mt-4">
        <Secao k={atual} cid={cid} mestre={false} />
      </div>
    )
  return (
    <>
      <div data-monta>
        <SubNav
          rotulo={'Partes de ' + tituloDaTela(view, Vm)}
          itens={secoes.map(([id, rotulo]) => ({ id, rotulo }))}
          atual={atual}
          traco={'traco-' + view}
          dado="msec"
          vai={(k) =>
            navega({ tela: 'campanha', cid, view, sub: k === ids[0] ? '' : k, extra: '' }, { manterRolagem: true })
          }
        />
      </div>
      <Troca chave={atual} dir={dir} modo="parte">
        <div className="mesabody">
          <Secao k={atual} cid={cid} mestre={false} />
        </div>
      </Troca>
    </>
  )
}

export function TelaDoJogador({ cid, view, sub }: Readonly<{ cid: number; view: ViewDoJogador; sub: string }>) {
  const nome = useApp((e) => e.campanhas.find((c) => c.id === cid)?.nome ?? '')
  const pronta = useApp((e) => e.cid === cid && e.mesaBruta !== null)
  const { Vm } = useVocab()
  const titulo = tituloDaTela(view, Vm)
  return (
    <Troca chave={pronta ? 'pronta' : 'esqueleto'} dir={PARADA} modo="parte">
      {pronta ? (
        <>
          <Cabeca eyebrow={nome} titulo={titulo} />
          <IniciativaPublica />
          <PartesDoJogador cid={cid} view={view} sub={sub} />
        </>
      ) : (
        <EsqueletoLista titulo={titulo} />
      )}
    </Troca>
  )
}

export function TelaMesa({ cid, sub }: Readonly<{ cid: number; sub: string }>) {
  const { vmin } = useVocab()
  return (
    <ComGuia cid={cid} esqueleto={<EsqueletoLista titulo={rotuloDaVisao(vmin)} />}>
      <MesaDoMestre cid={cid} sub={sub} />
    </ComGuia>
  )
}
