import { editaNumero, leNumero } from '@/shared/i18n/format'
import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect, useId, useRef, useState, type KeyboardEvent as EventoTecla, type ReactNode } from 'react'
import { Dica } from '@/shared/ui/hint'
import { ALCA, useOrdena } from '@/shared/ui/sortable'
import { CampoData } from '@/shared/ui/date-picker'
import { EntradaSecreta } from '@/shared/ui/secret-field'
import { mensagemDeErro } from '@/shared/lib/api'
import { useBiblioteca } from '@/shared/state/catalog'
import { IMG } from '@/shared/lib/media'
import { caminho, grava, ler, moverNaLista, uid } from '@/shared/lib/paths'
import { ICONE_TIRAR } from '@/shared/edit/inline'
import { confirmar } from '@/shared/layers/confirm'
import { focar } from '@/shared/layers/focus'
import { anunciar, aviso, janela, type AlcaJanela } from '@/shared/layers/layers'
import { escolherImagem } from './image-picker'

/* ---------- TIPOS ---------- */

export type TipoCampo =
  | 'texto'
  | 'area'
  | 'linhas'
  | 'num'
  | 'sel'
  | 'check'
  | 'faixa'
  | 'senha'
  | 'img'
  | 'imgs'
  | 'grupo'
  | 'data'
  | 'secao'

export type Largura = 'p' | 'm' | 'mg' | 'g'

export type Dados = Record<string, unknown>

export type CampoForm = {
  k?: string
  rot: string
  tipo?: TipoCampo
  obrig?: boolean
  dica?: string
  ph?: string
  larg?: Largura
  av?: boolean
  linhas?: number
  ops?: readonly (readonly [string | number, string])[]
  ro?: boolean
  auto?: string
  valida?: (v: unknown, w: Dados) => string | null | undefined | false
  campos?: CampoForm[]
  novo?: () => unknown
  um?: string
  fixo?: boolean
  comHora?: boolean
  minimo?: number
}

function focoInicial(temCampo: boolean, campos: readonly CampoForm[]): string | undefined {
  if (!temCampo) return '[data-ok]'
  return campos[0]?.tipo === 'data' ? '.campodata' : undefined
}

type OpcoesForm<T> = {
  salvar: (copia: T) => void | Promise<unknown>
  espera?: boolean
  remover?: () => void
  rotSalvar?: string
  rotOcupado?: string
  rotRemover?: string
  acao?: { rot: string; faz: () => void }
  intro?: ReactNode
  larga?: boolean
  origem?: Element | null
  voltar?: () => void
  aoFechar?: () => void
  naPagina?: boolean
}

const LARGURA_DO_TIPO: Record<TipoCampo, Largura> = {
  num: 'p',
  sel: 'm',
  check: 'm',
  senha: 'm',
  faixa: 'm',
  texto: 'm',
  area: 'g',
  linhas: 'g',
  img: 'm',
  imgs: 'g',
  grupo: 'g',
  data: 'm',
  secao: 'g',
}

const TEM_LABEL = new Set<TipoCampo>(['texto', 'area', 'linhas', 'num', 'sel', 'faixa', 'senha', 'data'])

const DIGITAVEL = new Set<TipoCampo>(['texto', 'area', 'linhas', 'num', 'sel', 'faixa', 'senha'])

type Contexto = {
  w: Dados
  fid: string
  erros: Record<string, string>
  muda: (p: string, v: unknown) => void
  chaves: (p: string, n: number) => string[]
  adiciona: (p: string, item: unknown) => void
  tira: (p: string, i: number) => void
  move: (p: string, de: number, para: number) => void
}

function listaEm(w: Dados, p: string): unknown[] {
  const v = ler(w, caminho(p))
  return Array.isArray(v) ? v : []
}

function texto(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : ''
}

function igual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/* ---------- CAMPOS COM TEXTO PROPRIO ---------- */

type PropsTexto = { id: string; p: string; v: unknown; c: CampoForm; descr: string; muda: (v: unknown) => void }

function useTextoProprio(v: unknown, fmt: (v: unknown) => string, le: (t: string) => unknown) {
  const [txt, setTxt] = useState(() => fmt(v))
  const [antes, setAntes] = useState(v)
  if (!igual(antes, v)) {
    setAntes(v)
    if (!igual(le(txt), v)) setTxt(fmt(v))
  }
  return [txt, setTxt] as const
}

const leNum = (t: string): number | null => {
  const x = leNumero(t)
  return Number.isFinite(x) ? x : null
}

function CampoNum({ id, p, v, c, descr, muda }: Readonly<PropsTexto>) {
  const [txt, setTxt] = useTextoProprio(v, editaNumero, leNum)
  const poe = (s: string) => {
    setTxt(s)
    muda(leNum(s))
  }
  return (
    <input
      id={id}
      data-f={p}
      type="text"
      autoComplete="off"
      inputMode="decimal"
      value={txt}
      placeholder={c.ph}
      aria-required={c.obrig || undefined}
      aria-describedby={descr}
      onChange={(e) => poe(e.target.value.replaceAll(/[^\d.,+\-\s]/g, ''))}
      onKeyDown={(e) => {
        const passo = { ArrowUp: 1, ArrowDown: -1 }[e.key]
        if (!passo) return
        e.preventDefault()
        poe(editaNumero(Math.round(((leNum(txt) ?? 0) + passo) * 100) / 100))
      }}
    />
  )
}

const fmtLinhas = (v: unknown) => (Array.isArray(v) ? v.join('\n') : '')
const leLinhas = (t: string) =>
  t
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)

function CampoLinhas({ id, p, v, c, descr, muda }: Readonly<PropsTexto>) {
  const [txt, setTxt] = useTextoProprio(v, fmtLinhas, leLinhas)
  return (
    <textarea
      id={id}
      data-f={p}
      rows={c.linhas ?? 4}
      value={txt}
      placeholder={c.ph}
      aria-required={c.obrig || undefined}
      aria-describedby={descr}
      onChange={(e) => {
        setTxt(e.target.value)
        muda(leLinhas(e.target.value))
      }}
    />
  )
}

/* ---------- IMAGENS ---------- */

function CampoImagem({
  id,
  p,
  v,
  c,
  ctx,
}: Readonly<{ id: string; p: string; v: unknown; c: CampoForm; ctx: Contexto }>) {
  const atual = texto(v)
  const escolhe = (e: { currentTarget: HTMLElement }) => {
    escolherImagem(atual, { origem: e.currentTarget })
      .then((rel) => {
        if (rel !== null) ctx.muda(p, rel)
      })
      .catch(() => undefined)
  }
  return (
    <fieldset className="pick" aria-labelledby={id + '-r'}>
      {atual ? (
        <img src={IMG(atual, 'mini')} alt={traduz('Atual: {{rot}}', { rot: c.rot })} />
      ) : (
        <span className="semimg" aria-hidden="true" />
      )}
      <button type="button" className="btn sec m" data-f={p} onClick={escolhe}>
        {atual ? traduz('Trocar') : traduz('Escolher')}
      </button>
      {atual && (
        <button type="button" className="tbtn d encerra" onClick={() => ctx.muda(p, '')}>
          {traduz('Tirar')}
        </button>
      )}
    </fieldset>
  )
}

function CampoImagens({ id, p, c, ctx }: Readonly<{ id: string; p: string; c: CampoForm; ctx: Contexto }>) {
  const lista = listaEm(ctx.w, p).map(texto)
  const chaves = ctx.chaves(p, lista.length)
  const ord = useOrdena<HTMLFieldSetElement>({
    n: lista.length,
    eixo: 'x',
    rotulo: (i) => c.rot + ' ' + (i + 1),
    move: (de, para) => ctx.move(p, de, para),
  })
  const adiciona = (e: { currentTarget: HTMLElement }) => {
    escolherImagem('', { origem: e.currentTarget })
      .then((rel) => {
        if (rel) ctx.adiciona(p, rel)
      })
      .catch(() => undefined)
  }
  return (
    <fieldset className="pick" aria-labelledby={id + '-r'} ref={ord.lista}>
      {ord.ordem().map((i) => (
        <span
          key={chaves[i]}
          className={'pkit' + (ord.arrastando === i ? ' ord-origem' : '')}
          data-item={i}
          {...ord.cabeca(i)}
        >
          <img src={IMG(lista[i], 'mini')} alt={c.rot + ' ' + (i + 1)} draggable={false} />
          <span className="addrow pkacoes">
            <button
              {...ord.alca(i)}
              aria-label={traduz('Mover a imagem (arraste, use as setas ou clique para escolher a posição)')}
            >
              {ALCA}
            </button>
            <button
              type="button"
              className="tbtn d ico"
              title={traduz('Tirar a imagem {{i}}', { i: i + 1 })}
              aria-label={traduz('Tirar a imagem {{i}}', { i: i + 1 })}
              onClick={() => ctx.tira(p, i)}
            >
              {ICONE_TIRAR}
            </button>
          </span>
        </span>
      ))}
      <button type="button" className="addbtn" data-f={p} onClick={adiciona}>
        {traduz('+ Imagem')}
      </button>
    </fieldset>
  )
}

/* ---------- GRUPO ---------- */

function CampoGrupo({ id, p, c, ctx }: Readonly<{ id: string; p: string; c: CampoForm; ctx: Contexto }>) {
  const linhas = listaEm(ctx.w, p)
  const chaves = ctx.chaves(p, linhas.length)
  const um = c.um ?? 'item'
  const ord = useOrdena<HTMLFieldSetElement>({
    n: linhas.length,
    rotulo: (i) => um + ' ' + (i + 1),
    move: (de, para) => ctx.move(p, de, para),
  })
  return (
    <fieldset className="fgrp" aria-labelledby={id + '-r'} ref={ord.lista} data-f={p} tabIndex={-1}>
      {ord.ordem().map((i) => (
        <div key={chaves[i]} className={'rowed' + (ord.arrastando === i ? ' ord-origem' : '')} data-item={i}>
          <div className="rowhd" {...ord.cabeca(i)}>
            <button
              {...ord.alca(i)}
              aria-label={traduz('Mover {{um}} {{i}} (arraste, use as setas ou clique para escolher a posição)', {
                um,
                i: i + 1,
              })}
            >
              {ALCA}
            </button>
            <span>
              {um} {i + 1}
            </span>
            <button
              type="button"
              className="tbtn d ico"
              title={traduz('Remover {{um}} {{i}}', { um, i: i + 1 })}
              aria-label={traduz('Remover {{um}} {{i}}', { um, i: i + 1 })}
              onClick={() => ctx.tira(p, i)}
            >
              {ICONE_TIRAR}
            </button>
          </div>
          <div className="fgrid">
            {(c.campos ?? []).map((sc, j) => (
              <Campo key={(sc.k ?? 'secao') + j} c={sc} pre={p + '.' + i + '.'} ctx={ctx} />
            ))}
          </div>
        </div>
      ))}
      {!c.fixo && (
        <button type="button" className="addbtn" onClick={() => ctx.adiciona(p, c.novo?.() ?? {})}>
          + {um}
        </button>
      )}
    </fieldset>
  )
}

/* ---------- UM CAMPO ---------- */

function Controle({ c, p, id, ctx }: Readonly<{ c: CampoForm; p: string; id: string; ctx: Contexto }>) {
  const tipo = c.tipo ?? 'texto'
  const v = ler(ctx.w, caminho(p))
  const descr = id + '-d ' + id + '-e'
  const muda = (x: unknown) => ctx.muda(p, x)
  switch (tipo) {
    case 'area':
      return (
        <textarea
          id={id}
          data-f={p}
          rows={c.linhas ?? 4}
          value={texto(v)}
          placeholder={c.ph}
          aria-required={c.obrig || undefined}
          aria-describedby={descr}
          onChange={(e) => muda(e.target.value)}
        />
      )
    case 'linhas':
      return <CampoLinhas id={id} p={p} v={v} c={c} descr={descr} muda={muda} />
    case 'num':
      return <CampoNum id={id} p={p} v={v} c={c} descr={descr} muda={muda} />
    case 'sel':
      return (
        <select
          id={id}
          data-f={p}
          value={texto(v)}
          aria-describedby={id + '-d'}
          onChange={(e) => muda(c.ops?.find((op) => String(op[0]) === e.target.value)?.[0] ?? e.target.value)}
        >
          {(c.ops ?? []).map((op) => (
            <option key={String(op[0])} value={String(op[0])}>
              {op[1]}
            </option>
          ))}
        </select>
      )
    case 'check':
      return (
        <span className="swlinha">
          <label className="sw">
            <input
              type="checkbox"
              role="switch"
              id={id}
              data-f={p}
              checked={!!v}
              aria-describedby={c.dica ? id + '-d' : undefined}
              onChange={(e) => muda(e.target.checked)}
            />
            <span>{c.rot}</span>
          </label>
          {c.dica && <Dica id={id + '-d'} rotulo={c.rot} texto={c.dica} />}
        </span>
      )
    case 'faixa':
      return (
        <input
          id={id}
          data-f={p}
          list="dlFaixas"
          value={texto(v)}
          placeholder={c.ph}
          aria-describedby={id + '-d'}
          onChange={(e) => muda(e.target.value)}
        />
      )
    case 'senha':
      return (
        <EntradaSecreta
          id={id}
          data-f={p}
          rotulo={c.rot}
          autoComplete={c.auto ?? 'new-password'}
          valor={texto(v)}
          aria-required={c.obrig || undefined}
          aria-describedby={descr}
          muda={muda}
        />
      )
    case 'data':
      return (
        <CampoData
          id={id}
          p={p}
          rotulo={c.rot}
          valor={texto(v)}
          comHora={c.comHora}
          minimo={c.minimo}
          descr={descr}
          muda={muda}
        />
      )
    case 'img':
      return <CampoImagem id={id} p={p} v={v} c={c} ctx={ctx} />
    case 'imgs':
      return <CampoImagens id={id} p={p} c={c} ctx={ctx} />
    case 'grupo':
      return <CampoGrupo id={id} p={p} c={c} ctx={ctx} />
    default:
      return (
        <input
          id={id}
          data-f={p}
          value={texto(v)}
          placeholder={c.ph}
          readOnly={c.ro}
          tabIndex={c.ro ? -1 : undefined}
          aria-required={c.obrig || undefined}
          autoComplete={c.auto ?? 'off'}
          aria-describedby={descr}
          onChange={(e) => muda(e.target.value)}
        />
      )
  }
}

function Campo({ c, pre, ctx }: Readonly<{ c: CampoForm; pre: string; ctx: Contexto }>) {
  const tipo = c.tipo ?? 'texto'
  if (tipo === 'secao') return <h3 className="fsec">{c.rot}</h3>
  const p = pre + (c.k ?? '')
  const id = ctx.fid + p
  const dica = c.dica ?? (tipo === 'linhas' ? traduz('Um item por linha.') : '')
  const larg = c.larg ?? LARGURA_DO_TIPO[tipo]
  const erro = ctx.erros[p] ?? ''
  return (
    <div className={'fc fc-' + larg + (tipo === 'check' ? ' fsw' : '')}>
      {tipo !== 'check' && (
        <div className="frot">
          {TEM_LABEL.has(tipo) ? (
            <label htmlFor={id}>
              {c.rot}
              {c.obrig && (
                <span className="obrig" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          ) : (
            <span className="frotx" id={id + '-r'}>
              {c.rot}
            </span>
          )}
          {dica && <Dica id={id + '-d'} rotulo={c.rot} texto={dica} />}
        </div>
      )}
      <Controle c={c} p={p} id={id} ctx={ctx} />
      <span className="dica erro" id={id + '-e'} hidden={!erro}>
        {erro}
      </span>
    </div>
  )
}

/* ---------- FORMULARIO ---------- */

type ControleForm = { sujo: () => boolean; forcado: boolean }

type PropsFormulario<T> = {
  campos: CampoForm[]
  valor: T
  o: OpcoesForm<T>
  fechar: () => void
  ctl?: ControleForm
}

function erroDoCampo(c: CampoForm, w: Dados): string {
  const v = ler(w, caminho(c.k ?? ''))
  if (c.obrig && !texto(Array.isArray(v) ? v.join('') : v).trim())
    return traduz('Preencha {{x}}.', { x: c.rot.toLowerCase() })
  return c.valida?.(v, w) || ''
}

function vazio(v: unknown): boolean {
  if (Array.isArray(v)) return v.length === 0
  return !texto(v).trim()
}

export function Formulario<T extends object>({ campos, valor, o, fechar, ctl }: Readonly<PropsFormulario<T>>) {
  const fid = useId()
  const [w, setW] = useState<Dados>(() => structuredClone((valor ?? {}) as Dados))
  const [erros, setErros] = useState<Record<string, string>>({})
  const [avAberto, setAvAberto] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const atual = useRef(w)
  atual.current = w
  const ini = useRef('')
  if (!ini.current) ini.current = JSON.stringify(w)
  const chavesRef = useRef<Record<string, string[]>>({})
  const raiz = useRef<HTMLDivElement>(null)
  const focoDepois = useRef<{ p: string; bloco: ScrollLogicalPosition } | null>(null)
  const faixas = useBiblioteca((e) => e.faixas)

  if (ctl) ctl.sujo = () => JSON.stringify(atual.current) !== ini.current

  useEffect(() => {
    const alvo = focoDepois.current
    if (alvo === null) return
    focoDepois.current = null
    const p = CSS.escape(alvo.p)
    const n = raiz.current?.querySelector<HTMLElement>(`[data-f="${p}"],[data-f^="${p}."]`)
    if (n && focar(n)) n.scrollIntoView?.({ block: alvo.bloco })
  })

  const ctx: Contexto = {
    w,
    fid,
    erros,
    muda(p, v) {
      setW((x) => grava(x, caminho(p), v))
      if (erros[p] && !vazio(v)) setErros((e) => ({ ...e, [p]: '' }))
    },
    chaves(p, n) {
      const l = chavesRef.current[p] ?? []
      while (l.length < n) l.push(uid('f'))
      l.length = n
      chavesRef.current[p] = l
      return l
    },
    adiciona(p, item) {
      const n = listaEm(atual.current, p).length
      setW((x) => grava(x, caminho(p), [...listaEm(x, p), item]))
      chavesRef.current[p] = [...ctx.chaves(p, n), uid('f')]
      focoDepois.current = { p: p + '.' + n, bloco: 'nearest' }
    },
    tira(p, i) {
      setW((x) =>
        grava(
          x,
          caminho(p),
          listaEm(x, p).filter((_, k) => k !== i),
        ),
      )
      chavesRef.current[p] = (chavesRef.current[p] ?? []).filter((_, k) => k !== i)
    },
    move(p, de, para) {
      setW((x) => grava(x, caminho(p), moverNaLista(listaEm(x, p), de, para)))
      chavesRef.current[p] = moverNaLista(chavesRef.current[p] ?? [], de, para)
    },
  }

  function valida(): boolean {
    const novos: Record<string, string> = {}
    let primeiro: CampoForm | null = null
    let n = 0
    for (const c of campos) {
      if (!c.k || c.tipo === 'secao') continue
      const msg = erroDoCampo(c, atual.current)
      if (!msg) continue
      novos[c.k] = msg
      n += 1
      primeiro ??= c
    }
    setErros(novos)
    if (!primeiro) return true
    if (primeiro.av) setAvAberto(true)
    focoDepois.current = { p: primeiro.k ?? '', bloco: 'center' }
    anunciar(
      n === 1 ? traduz('Um campo precisa de atenção.') : traduz('{{n}} campos precisam de atenção.', { n }),
      true,
    )
    return false
  }

  async function salva(): Promise<void> {
    if (ocupado || !valida()) return
    const copia = atual.current as T
    if (!o.espera) {
      if (ctl) ctl.forcado = true
      fechar()
      void o.salvar(copia)
      return
    }
    setOcupado(true)
    try {
      await o.salvar(copia)
      if (ctl) ctl.forcado = true
      fechar()
    } catch (e) {
      setOcupado(false)
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  function remove(): void {
    if (ctl) ctl.forcado = true
    fechar()
    o.remover?.()
  }

  function tecla(e: EventoTecla<HTMLDivElement>): void {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      salva().catch(() => undefined)
    }
  }

  const normais = campos.filter((c) => !c.av)
  const avancados = campos.filter((c) => c.av)
  const comFaixa = campos.some((c) => c.tipo === 'faixa' || c.campos?.some((s) => s.tipo === 'faixa'))
  const rotSalvar = o.rotSalvar ?? traduz('Salvar')

  return (
    <div // NOSONAR
      className="form"
      ref={raiz}
      onKeyDown={tecla}
    >
      {o.intro && <div className="aviso">{o.intro}</div>}
      <div className="fgrid">
        {normais.map((c, i) => (
          <Campo key={(c.k ?? 'secao') + i} c={c} pre="" ctx={ctx} />
        ))}
      </div>
      {avancados.length > 0 && (
        <details className="favanc" open={avAberto} onToggle={(e) => setAvAberto(e.currentTarget.open)}>
          <summary>{traduz('Avançado')}</summary>
          <div className="fgrid">
            {avancados.map((c, i) => (
              <Campo key={(c.k ?? 'secao') + i} c={c} pre="" ctx={ctx} />
            ))}
          </div>
        </details>
      )}
      <div className="formft">
        <button
          type="button"
          className="btn"
          data-ok
          disabled={ocupado}
          aria-busy={ocupado || undefined}
          onClick={() => {
            salva().catch(() => undefined)
          }}
        >
          {ocupado ? (o.rotOcupado ?? traduz('Salvando…')) : rotSalvar}
        </button>
        {!o.naPagina && (
          <button type="button" className="btn sec" data-no onClick={fechar}>
            {traduz('Cancelar')}
          </button>
        )}
        {o.acao && (
          <button type="button" className="btn fant" data-acao onClick={o.acao.faz}>
            {o.acao.rot}
          </button>
        )}
        <span className="esp" />
        {o.remover && (
          <button type="button" className="btn dang" data-del onClick={remove}>
            {o.rotRemover ?? traduz('Remover')}
          </button>
        )}
      </div>
      {comFaixa && (
        <datalist id="dlFaixas">
          {faixas.map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
      )}
    </div>
  )
}

export function formulario<T extends object>(
  titulo: string,
  campos: CampoForm[],
  valor: T,
  o: OpcoesForm<T>,
): AlcaJanela {
  const ctl: ControleForm = { sujo: () => false, forcado: false }
  const temCampo = campos.some((c) => !c.av && !c.ro && DIGITAVEL.has(c.tipo ?? 'texto'))
  let j: AlcaJanela | null = null
  const pergunta = () => {
    confirmar(traduz('As mudanças desta janela ainda não foram salvas.'), {
      titulo: traduz('Descartar o que você mudou?'),
      sim: traduz('Descartar'),
      nao: traduz('Continuar editando'),
    })
      .then((sim) => {
        if (sim) {
          ctl.forcado = true
          j?.forca()
        }
      })
      .catch(() => undefined)
  }
  j = janela(titulo, (fechar) => <Formulario campos={campos} valor={valor} o={o} fechar={fechar} ctl={ctl} />, {
    classe: 'formsheet' + (o.larga ? ' larga' : ''),
    firme: true,
    origem: o.origem,
    voltar: o.voltar,
    aoFechar: o.aoFechar,
    foco: focoInicial(temCampo, campos),
    antesDeFechar: () => {
      if (ctl.forcado || !ctl.sujo()) return true
      pergunta()
      return false
    },
  })
  return j
}
