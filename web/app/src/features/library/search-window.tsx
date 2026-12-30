import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as TeclaReact } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { rotaDeConfiguracoes } from '@/shared/navigation/routes'
import { mensagemDeErro } from '@/shared/lib/api'
import { useGuia } from '@/shared/state/guide'
import { carregaCatalogo, lojaBiblioteca, refDoc, useBiblioteca } from '@/shared/state/catalog'
import { abrirPdf } from './open-book'
import {
  assuntosDaBusca,
  buscaCampanha,
  buscaNosLivros,
  buscaReferencia,
  carregaIndice,
  dadosDaBusca,
  iaNome,
  iaPergunta,
  indiceAgora,
  emBlocos,
  paginaDoIndice,
  partesMarcadas,
  perguntaIa,
  type AlvoBusca,
  type Assunto,
  type Indice,
  type ResultadoCampanha,
  type ResultadoLivro,
  type ResultadoReferencia,
  type TrechoIa,
} from './search'
import { carregaFichas, useFichas } from '@/features/sheets/sheets'
import { teclaDaCamada } from '@/shared/lib/shortcuts'
import { lojaApp, useApp } from '@/shared/state/state'
import { criaLoja, useLoja } from '@/shared/state/store'
import { janela, mudaJanela } from '@/shared/layers/layers'
import { abrirFicha } from '@/features/sheets/sheet-window'
import { abreDoElenco } from '@/features/cast/open-item'
import { comandosDe, filtraComandos, type Comando } from '@/shared/lib/commands'
import { ligaComandosDoGrimorio } from './commands'

/* ---------- MARCA ---------- */

function Marcado({ texto, q }: Readonly<{ texto: string; q: string }>) {
  return (
    <>{partesMarcadas(texto, q).map((p) => (p.m ? <mark key={p.ini}>{p.t}</mark> : <span key={p.ini}>{p.t}</span>))}</>
  )
}

/* ---------- ABRIR O QUE ACHOU ---------- */

function voltaBusca(): void {
  abrirBusca()
}

function rotaDaCampanha(view: 'mesa' | 'elenco' | 'home' | 'sessao', sub = '', extra = ''): void {
  const cid = lojaApp.get().cid
  if (cid !== null) navega({ tela: 'campanha', cid, view, sub, extra })
}

function vaiPara(a: AlvoBusca): void {
  if (a.tipo === 'mesa') rotaDaCampanha('mesa', a.sub)
  else if (a.tipo === 'elenco') rotaDaCampanha('elenco', a.sub)
  else if (a.tipo === 'home') rotaDaCampanha('home')
  else if (a.tipo === 'cena') rotaDaCampanha('sessao', a.sessao, a.cena)
  else if (a.tipo === 'ficha') abrirFicha(a.f)
  else if (a.tipo === 'item') abreDoElenco(a.tp, a.x)
  else abrirPdf(a.ab, a.p, { voltar: voltaBusca })
}

function abreResultado(ab: string, p: number, q: string): void {
  if (lojaBiblioteca.get().docs[ab.toUpperCase()]) abrirPdf(ab.toUpperCase(), p, { voltar: voltaBusca })
  else abrePagina(ab, p, q, voltaBusca).catch(() => undefined)
}

/* ---------- JANELA DA BUSCA ---------- */

const BUSCA = { q: '', fdoc: 'todos', fcat: 'tudo' }

type Item = { chave: string; faz: () => void }

type PropsItem = {
  i: number
  sel: number
  marca: (i: number) => void
  fonte: string
  classe: string
  titulo: string
  sub: string
  trecho: string
  q: string
  faz: () => void
  cmd?: string
}

function ItemBusca({ i, sel, marca, fonte, classe, titulo, sub, trecho, q, faz, cmd }: Readonly<PropsItem>) {
  return (
    <button
      type="button"
      data-cmd={cmd}
      className={'rit' + (i === sel ? ' sel' : '')}
      aria-current={i === sel ? 'true' : undefined}
      onPointerOver={() => marca(i)}
      onClick={faz}
    >
      <span className={'rsrc ' + classe}>{fonte}</span>
      <span>
        <span className="rti">
          <Marcado texto={titulo} q={q} />
        </span>
        {sub && <span className="rsub">{sub}</span>}
        {trecho && (
          <span className="rsn">
            <Marcado texto={trecho} q={q} />
          </span>
        )}
      </span>
    </button>
  )
}

type PropsFiltros = {
  ix: Indice | null
  assuntos: Assunto[]
  fd: string
  fc: string
  poeFd: (v: string) => void
  poeFc: (v: string) => void
}

function Filtros({ ix, assuntos, fd, fc, poeFd, poeFc }: Readonly<PropsFiltros>) {
  const docs = ix?.docs ?? []
  if (!docs.length) return null
  return (
    <>
      <div className="fchips">
        <span className="flbl">{traduz('Livros')}</span>
        <button
          type="button"
          className="fchip"
          data-fd="todos"
          aria-pressed={fd === 'todos'}
          onClick={() => poeFd('todos')}
        >
          {traduz('Todos')}
        </button>
        {docs.map((d) => (
          <button
            key={d.id}
            type="button"
            className="fchip"
            data-fd={d.id}
            aria-pressed={fd === d.id}
            onClick={() => poeFd(d.id)}
          >
            {d.nome || d.abrev}
          </button>
        ))}
      </div>
      {assuntos.length > 1 && (
        <div className="fchips">
          <span className="flbl">{traduz('Assunto')}</span>
          {assuntos.map((c) => (
            <button
              key={c.id}
              type="button"
              className="fchip"
              data-fc={c.id}
              aria-pressed={fc === c.id}
              onClick={() => poeFc(c.id)}
            >
              {c.nome}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

type PropsResultados = {
  q: string
  ix: Indice | null
  sel: number
  marca: (i: number) => void
  fazDe: (i: number) => () => void
  mestre: boolean
  ref: ResultadoReferencia[]
  camp: ResultadoCampanha[]
  total: number
  livros: ResultadoLivro[]
  filtrado: boolean
}

function contaLivros(ix: Indice | null, n: number): string {
  if (!ix) return '…'
  return String(n) + (n >= 50 ? '+' : '')
}

type PropsComandos = {
  grupo: 'acoes' | 'telas'
  titulo: string
  lista: Comando[]
  base: number
  sel: number
  marca: (i: number) => void
  fazDe: (i: number) => () => void
  q: string
}

function Comandos({ grupo, titulo, lista, base, sel, marca, fazDe, q }: Readonly<PropsComandos>) {
  if (!lista.length) return null
  return (
    <div className="grp" data-grp={grupo}>
      <div className="grph">
        <span>{titulo}</span>
      </div>
      {lista.map((c, i) => (
        <ItemBusca
          key={c.id}
          i={base + i}
          sel={sel}
          marca={marca}
          fonte={c.grupo === 'acao' ? traduz('Ação') : traduz('Ir para')}
          classe="cmd"
          titulo={c.rotulo}
          sub={c.dica ?? ''}
          trecho=""
          q={q}
          faz={fazDe(base + i)}
          cmd={c.id}
        />
      ))}
    </div>
  )
}

function Dica({
  q,
  ix,
  dentro,
  comandos,
}: Readonly<{ q: string; ix: Indice | null; dentro: boolean; comandos: number }>) {
  if (!dentro) {
    if (comandos) return null
    return (
      <p className="empty">{q ? traduz('Nada encontrado.') : traduz('Digite o nome de uma ação ou de uma tela.')}</p>
    )
  }
  const paginas = ix?.pages.length ?? 0
  return (
    <p className="empty">
      {traduz('Digite ao menos 2 letras para buscar na campanha{{x}}, ou o nome de uma ação ou tela.', {
        x: paginas ? ' ' + traduz('e em {{paginas}} páginas dos livros', { paginas }) : '',
      })}
    </p>
  )
}

function Resultados(p: Readonly<PropsResultados & { acoes: Comando[]; telas: Comando[]; dentro: boolean }>) {
  const { q, sel, marca, fazDe, acoes, telas } = p
  const comuns = { sel, marca, fazDe, q }
  return (
    <>
      <Comandos grupo="acoes" titulo={traduz('Ações')} lista={acoes} base={0} {...comuns} />
      <Comandos grupo="telas" titulo={traduz('Telas')} lista={telas} base={acoes.length} {...comuns} />
      {!p.dentro || q.length < 2 ? (
        <Dica q={q} ix={p.ix} dentro={p.dentro} comandos={acoes.length + telas.length} />
      ) : (
        <Conteudo {...p} base={acoes.length + telas.length} />
      )}
    </>
  )
}

function Conteudo({
  q,
  ix,
  sel,
  marca,
  fazDe,
  mestre,
  ref,
  camp,
  total,
  livros,
  filtrado,
  base,
  acoes,
  telas,
}: Readonly<PropsResultados & { base: number; acoes: Comando[]; telas: Comando[] }>) {
  if (ix && !ref.length && !camp.length && !livros.length)
    return acoes.length || telas.length ? null : <p className="empty">{traduz('Nada encontrado.')}</p>
  const baseCamp = base + ref.length
  const baseLivros = baseCamp + camp.length
  return (
    <>
      {ref.length > 0 && (
        <div className="grp">
          <div className="grph">
            <span>{traduz('Consulta rápida')}</span>
          </div>
          {ref.map((r, i) => (
            <ItemBusca
              key={'r' + i}
              i={base + i}
              sel={sel}
              marca={marca}
              fonte={traduz('Regra')}
              classe="reg"
              titulo={r.t}
              sub={traduz('Resumo de mesa')}
              trecho={r.x}
              q={q}
              faz={fazDe(base + i)}
            />
          ))}
        </div>
      )}
      {camp.length > 0 && (
        <div className="grp">
          <div className="grph">
            <span>{mestre ? traduz('Na sua campanha') : traduz('Na mesa')}</span>
            <span className="grpn">{total}</span>
          </div>
          {camp.map((x, i) => (
            <ItemBusca
              key={'c' + i}
              i={baseCamp + i}
              sel={sel}
              marca={marca}
              fonte={x.src}
              classe="camp"
              titulo={x.ti}
              sub={x.sub}
              trecho={x.sn}
              q={q}
              faz={fazDe(baseCamp + i)}
            />
          ))}
        </div>
      )}
      <div className="grp">
        <div className="grph">
          <span>{traduz('Nos livros')}</span>
          <span className="grpn" id="bn">
            {contaLivros(ix, livros.length)}
          </span>
        </div>
        {ix && !livros.length && (
          <p className="empty">
            {filtrado
              ? traduz('Nada nos livros com esse termo dentro dos filtros atuais.')
              : traduz('Nada nos livros com esse termo.')}
          </p>
        )}
        {livros.map((x, i) => (
          <ItemBusca
            key={'l' + x.ab + x.p + x.i}
            i={baseLivros + i}
            sel={sel}
            marca={marca}
            fonte={refDoc(x.ab, x.p)}
            classe={x.canon ? 'canon' : ''}
            titulo={x.s || traduz('(sem seção)')}
            sub={x.canon ? traduz('Página canônica desse termo') : traduz('Ler a página')}
            trecho={x.sn}
            q={q}
            faz={fazDe(baseLivros + i)}
          />
        ))}
      </div>
    </>
  )
}

function Busca({ fechar }: Readonly<{ fechar: () => void }>) {
  const mestre = useApp((e) => e.papel === 'MESTRE')
  const cid = useApp((e) => e.cid)
  const admin = useApp((e) => !!e.eu?.admin)
  const dentro = cid !== null
  const iaLigada = useApp((e) => !!e.eu?.iaConfigurada)
  const mesa = useApp((e) => e.mesaBruta)
  const guia = useGuia((e) => e.guia)
  const fichas = useFichas((e) => e.lista)
  useBiblioteca((e) => e.docs)
  const [texto, setTexto] = useState(BUSCA.q)
  const [q, setQ] = useState(BUSCA.q.trim())
  const [fd, setFd] = useState(BUSCA.fdoc)
  const [fc, setFc] = useState(BUSCA.fcat)
  const [ix, setIx] = useState<Indice | null>(indiceAgora)
  const caixa = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let vivo = true
    carregaIndice()
      .then((v) => {
        if (vivo) setIx(v)
      })
      .catch(() => undefined)
    if (cid !== null) {
      carregaCatalogo(cid).catch(() => undefined)
      carregaFichas(cid).catch(() => undefined)
    }
    const t = setTimeout(() => {
      campo.current?.focus()
      campo.current?.select()
    }, 30)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [cid])

  useEffect(() => {
    const t = setTimeout(() => {
      BUSCA.q = texto.trim()
      setQ(texto.trim())
    }, 200)
    return () => clearTimeout(t)
  }, [texto])

  const dados = useMemo(() => dadosDaBusca(guia, mesa), [guia, mesa])
  const assuntos = useMemo(() => assuntosDaBusca(dados), [dados])
  const fcValido = assuntos.some((a) => a.id === fc) ? fc : 'tudo'
  const fdValido = fd === 'todos' || ix?.docs.some((d) => d.id === fd) ? fd : 'todos'
  const curta = q.length < 2 || !dentro
  const cmds = useMemo(
    () => filtraComandos(comandosDe({ cid, mestre: cid !== null && mestre, admin }, q), q, 10),
    [cid, mestre, admin, q],
  )
  const ref = useMemo(() => (curta ? [] : buscaReferencia(q, dados)), [q, curta, dados])
  const camp = useMemo(() => (curta ? [] : buscaCampanha(q, { guia, mesa, fichas })), [q, curta, guia, mesa, fichas])
  const livros = useMemo(
    () => (curta ? [] : buscaNosLivros(ix, q, fdValido, fcValido, dados)),
    [ix, q, curta, fdValido, fcValido, dados],
  )
  const porGrupo = ref.length + camp.length + livros.length ? 3 : 5
  const acoes = cmds.filter((c) => c.grupo === 'acao').slice(0, porGrupo)
  const telas = cmds.filter((c) => c.grupo === 'tela').slice(0, porGrupo)

  const assinatura = q + '|' + fdValido + '|' + fcValido + '|' + (ix ? 1 : 0)
  const nComandos = acoes.length + telas.length
  const temConteudo = ref.length + camp.length + livros.length > 0
  let selPadrao = temConteudo ? nComandos : 0
  if (!q) selPadrao = -1
  const [selDe, setSelDe] = useState({ k: assinatura, i: selPadrao })
  const sel = selDe.k === assinatura ? selDe.i : selPadrao
  const rola = useRef(false)

  const itens: Item[] = []
  const abre = (faz: () => void) => () => {
    fechar()
    faz()
  }
  const vistosRef = ref.slice(0, 4)
  const vistosCamp = camp.slice(0, 14)
  for (const c of [...acoes, ...telas]) itens.push({ chave: 'k' + c.id, faz: abre(c.faz) })
  vistosRef.forEach((_, i) => itens.push({ chave: 'r' + i, faz: abre(() => rotaDaCampanha('mesa', 'regras')) }))
  vistosCamp.forEach((x, i) => itens.push({ chave: 'c' + i, faz: abre(() => vaiPara(x.alvo)) }))
  livros.forEach((x) => itens.push({ chave: 'l' + x.ab + x.p, faz: abre(() => abreResultado(x.ab, x.p, q)) }))

  const marca = (i: number) => {
    if (i !== sel) setSelDe({ k: assinatura, i })
  }

  useEffect(() => {
    if (!rola.current) return
    rola.current = false
    caixa.current?.querySelector('.rit.sel')?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  function tecla(e: TeclaReact<HTMLDivElement>): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!itens.length) return
      e.preventDefault()
      const d = e.key === 'ArrowDown' ? 1 : -1
      rola.current = true
      const de = sel < 0 && d < 0 ? 0 : sel
      setSelDe({ k: assinatura, i: (de + d + itens.length) % itens.length })
    } else if (e.key === 'Enter' && e.target === campo.current) {
      const it = sel >= 0 ? itens[sel] : undefined
      if (it) {
        e.preventDefault()
        it.faz()
      }
    }
  }

  function perguntar(): void {
    const qq = texto.trim()
    if (qq.length < 2) {
      campo.current?.focus()
      return
    }
    const trechos: TrechoIa[] = livros
      .slice(0, 6)
      .map((x) => ({ ab: x.ab, p: x.p, s: x.s, t: ix?.pages[x.i]?.t ?? '' }))
    fechar()
    abrirPerguntaIa(qq, trechos, voltaBusca)
  }

  const poeFd = (v: string) => {
    BUSCA.fdoc = v
    setFd(v)
  }
  const poeFc = (v: string) => {
    BUSCA.fcat = v
    setFc(v)
  }
  const fazDe = (i: number) => itens[i]?.faz ?? fechar
  const props = {
    q,
    ix,
    sel,
    marca,
    fazDe,
    mestre,
    ref: vistosRef,
    camp: vistosCamp,
    total: camp.length,
    livros,
    filtrado: fdValido !== 'todos' || fcValido !== 'tudo',
    acoes,
    telas,
    dentro,
  }

  return (
    <div // NOSONAR
      className="busca"
      onKeyDown={tecla}
    >
      <div className="sfield" role="search">
        <svg
          aria-hidden="true"
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          stroke="var(--fg3)"
          strokeWidth="1.6"
        >
          <circle cx="7" cy="7" r="4.6" />
          <path d="M10.4 10.4 14 14" />
        </svg>
        <input
          ref={campo}
          id="bq"
          type="search"
          aria-label={dentro ? traduz('Buscar na campanha, nos livros, ações e telas') : traduz('Buscar ações e telas')}
          placeholder={dentro ? traduz('uma regra, um nome, uma ação, uma tela…') : traduz('uma ação ou uma tela…')}
          autoComplete="off"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <span className="kbd" title={traduz('Navegar')}>
          ↕
        </span>
        <span className="kbd" title={traduz('Abrir')}>
          {traduz('enter')}
        </span>
      </div>
      <div className="askrow">
        <button
          type="button"
          className="btn sec"
          id="askAI"
          hidden={!dentro || !iaLigada || texto.trim().length < 2}
          onClick={perguntar}
        >
          {iaPergunta()}
        </button>
      </div>
      <div id="bf">
        {dentro && <Filtros ix={ix} assuntos={assuntos} fd={fdValido} fc={fcValido} poeFd={poeFd} poeFc={poeFc} />}
      </div>
      <div className="res" id="br" ref={caixa}>
        <Resultados {...props} />
      </div>
    </div>
  )
}

export function abrirBusca(origem?: Element | null): void {
  ligaComandosDoGrimorio()
  janela(traduz('Buscar'), (fechar) => <Busca fechar={fechar} />, { larga: true, origem })
}

/* ---------- PAGINA DO LIVRO EM TEXTO ---------- */

type EstadoPagina = { n: number }

function paragrafos(t: string, q: string) {
  return emBlocos(t.replaceAll('­', ''), /\n{2,}/g).map((b) => ({
    ini: b.ini,
    partes: partesMarcadas(
      b.v
        .split('\n')
        .map((l) => l.trim())
        .join(' '),
      q,
    ),
  }))
}

function CabecaPagina({ loja, ab }: Readonly<{ loja: ReturnType<typeof criaLoja<EstadoPagina>>; ab: string }>) {
  const n = useLoja(loja, (e) => e.n)
  return (
    <>
      <button
        type="button"
        className="ibtn"
        id="pgPrev"
        title={traduz('Página anterior')}
        aria-label={traduz('Página anterior')}
        disabled={n <= 1}
        onClick={() => loja.set({ n: n - 1 })}
      >
        ‹
      </button>
      <span className="sm muted">{refDoc(ab, n)}</span>
      <button
        type="button"
        className="ibtn"
        id="pgNext"
        title={traduz('Próxima página')}
        aria-label={traduz('Próxima página')}
        onClick={() => loja.set({ n: n + 1 })}
      >
        ›
      </button>
    </>
  )
}

type PropsPagina = {
  loja: ReturnType<typeof criaLoja<EstadoPagina>>
  alca: { id: number }
  ab: string
  q: string
  voltar?: () => void
  fechar: () => void
}

function TextoPagina({ loja, alca, ab, q, voltar, fechar }: Readonly<PropsPagina>) {
  const n = useLoja(loja, (e) => e.n)
  const temPdf = useBiblioteca((e) => !!e.docs[ab.toUpperCase()])
  const pg = paginaDoIndice(ab, n)
  const caixa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (alca.id) mudaJanela(alca.id, { titulo: pg?.s || traduz('Página {{n}}', { n }) })
    caixa.current?.closest('.sbodyscroll')?.scrollTo({ top: 0 })
  }, [alca, pg, n])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!teclaDaCamada(e, alca.id)) return
      const atual = loja.get().n
      if (e.key === 'ArrowLeft' && atual > 1) {
        e.preventDefault()
        loja.set({ n: atual - 1 })
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        loja.set({ n: atual + 1 })
      }
    }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [alca, loja])

  function abrePdfAqui(): void {
    fechar()
    abrirPdf(ab.toUpperCase(), n, {
      voltar: () => {
        abrePagina(ab, n, q, voltar).catch(() => undefined)
      },
    })
  }

  return (
    <div ref={caixa}>
      {pg ? (
        <div className="pgtxt">
          {paragrafos(pg.t ?? '', q).map((b) => (
            <p key={b.ini}>
              {b.partes.map((p) => (p.m ? <mark key={p.ini}>{p.t}</mark> : <span key={p.ini}>{p.t}</span>))}
            </p>
          ))}
        </div>
      ) : (
        <p className="empty">{traduz('Esta página não tem texto para ler aqui.')}</p>
      )}
      <div className="addrow mt-4">
        {temPdf ? (
          <button type="button" className="btn" id="pgPdf" onClick={abrePdfAqui}>
            {traduz('Abrir o PDF nesta página')}
          </button>
        ) : (
          <span className="sm muted">{traduz('O PDF deste livro não está disponível.')}</span>
        )}
      </div>
      <p className="sm muted mt-3">{traduz('Tabelas podem sair embaralhadas; na dúvida, confira o livro.')}</p>
    </div>
  )
}

export async function abrePagina(ab: string, n: number, q: string, voltar?: () => void): Promise<void> {
  const cid = lojaApp.get().cid
  await carregaIndice()
  if (cid !== null) await carregaCatalogo(cid).catch(() => undefined)
  const pg = paginaDoIndice(ab, n)
  if (!pg) {
    abrirPdf(ab.toUpperCase(), n, { voltar })
    return
  }
  const loja = criaLoja<EstadoPagina>({ n })
  const alca = { id: 0 }
  const h = janela(
    pg.s || traduz('Página {{n}}', { n }),
    (fechar) => <TextoPagina loja={loja} alca={alca} ab={ab} q={q} voltar={voltar} fechar={fechar} />,
    {
      larga: true,
      classe: 'pgsheet',
      voltar,
      cabeca: () => <CabecaPagina loja={loja} ab={ab} />,
    },
  )
  alca.id = h.id
}

/* ---------- PERGUNTAR A IA ---------- */

type Resposta = { fase: 'lendo' } | { fase: 'pronta'; texto: string } | { fase: 'erro'; msg: string }

function RespostaIa({
  pedido,
  ia,
  comTrechos,
  fechar,
}: Readonly<{ pedido: Promise<string>; ia: string; comTrechos: boolean; fechar: () => void }>) {
  const admin = useApp((e) => !!e.eu?.admin)
  const [r, setR] = useState<Resposta>({ fase: 'lendo' })

  useEffect(() => {
    let vivo = true
    pedido
      .then((texto) => {
        if (vivo) setR({ fase: 'pronta', texto })
      })
      .catch((e: unknown) => {
        if (vivo) setR({ fase: 'erro', msg: mensagemDeErro(e) || traduz('Não deu certo') })
      })
    return () => {
      vivo = false
    }
  }, [pedido])

  if (r.fase === 'lendo')
    return (
      <div id="aiTxt" className="pgtxt">
        <p className="muted">{traduz('Lendo os livros e pensando…')}</p>
      </div>
    )
  if (r.fase === 'erro') {
    return (
      <div id="aiTxt" className="pgtxt">
        <p className="empty">{r.msg}</p>
        {admin && (
          <div className="addrow centro mt-3">
            <button
              type="button"
              className="btn sec"
              id="aiCfg"
              onClick={() => {
                fechar()
                navega(rotaDeConfiguracoes(lojaApp.get().cid, 'integracoes'))
              }}
            >
              {traduz('Configurar a chave da API')}
            </button>
          </div>
        )}
      </div>
    )
  }
  return (
    <div id="aiTxt" className="pgtxt">
      {emBlocos(r.texto, /\n{2,}/g).map((b) => (
        <p key={b.ini}>
          {emBlocos(b.v, /\n/g).map((l) => (
            <span key={l.ini}>
              {l.ini > 0 && <br />}
              {l.v}
            </span>
          ))}
        </p>
      ))}
      <p className="sm muted mt-4">
        {comTrechos
          ? traduz('Resposta montada por {{ia}} com base nos seus livros. Confira a página citada.', { ia })
          : traduz('Resposta montada por {{ia}}. Confira nos seus livros.', { ia })}
      </p>
    </div>
  )
}

function abrirPerguntaIa(q: string, trechos: TrechoIa[], voltar?: () => void): void {
  const ia = iaNome()
  const pedido = perguntaIa(q, trechos)
  pedido.catch(() => undefined)
  janela(
    ia + ' · ' + q,
    (fechar) => <RespostaIa pedido={pedido} ia={ia} comTrechos={trechos.length > 0} fechar={fechar} />,
    { larga: true, voltar },
  )
}
