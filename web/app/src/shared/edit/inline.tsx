import { t as traduz } from '@/shared/i18n/i18n'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type KeyboardEvent as EventoTecla,
  type ReactNode,
  type RefObject,
} from 'react'
import { criaLoja, useLoja } from '@/shared/state/store'
import { focar } from '@/shared/layers/focus'

type Bloco = {
  abre?: () => void
  limpa?: () => void
  vazio?: () => boolean
  tira?: () => void
  fecha?: () => void
}

const lojaEdicao = criaLoja({ k: '', novo: false })

const blocos = new Map<string, { current: Bloco }>()

let focoPendente: { k: string; nl: string; pos: number | null } | null = null

function useEdicao(k: string): boolean {
  return useLoja(lojaEdicao, (e) => e.k === k)
}

export function edicaoAberta(): string {
  return lojaEdicao.get().k
}

export function abreEdicao(k: string, o: { novo?: boolean } = {}): void {
  const atual = lojaEdicao.get().k
  if (atual && atual !== k) fechaEdicao(false)
  blocos.get(k)?.current.abre?.()
  lojaEdicao.set({ k, novo: !!o.novo })
}

export function fechaEdicao(devolveFoco = true): void {
  const { k, novo } = lojaEdicao.get()
  if (!k) return
  const b = blocos.get(k)?.current
  if (b) {
    b.limpa?.()
    if (novo && b.tira && b.vazio?.()) b.tira()
    else b.fecha?.()
  }
  lojaEdicao.set({ k: '', novo: false })
  if (devolveFoco) requestAnimationFrame(() => focar(document.querySelector(`[data-nl-abre="${CSS.escape(k)}"]`)))
}

export function encerraSemLimpar(): void {
  lojaEdicao.set({ k: '', novo: false })
}

export const TUDO = -1

export function pedeFoco(k: string, nl: string, pos: number | null = null): void {
  focoPendente = { k, nl, pos }
}

function poeCursor(alvo: HTMLElement, pos: number | null): void {
  if (!(alvo instanceof HTMLTextAreaElement || alvo instanceof HTMLInputElement)) return
  if (alvo instanceof HTMLInputElement && !/^(text|search)$/.test(alvo.type)) return
  const n = pos === null ? alvo.value.length : Math.min(pos, alvo.value.length)
  try {
    if (pos === TUDO) alvo.select()
    else alvo.setSelectionRange(n, n)
  } catch {
    return
  }
}

export function useBloco(k: string, raiz: RefObject<HTMLElement | null>, b: Bloco): boolean {
  const ed = useEdicao(k)
  const atual = useRef(b)
  atual.current = b
  const abriu = useRef(false)

  useEffect(() => {
    blocos.set(k, atual)
    return () => {
      if (blocos.get(k) === atual) blocos.delete(k)
    }
  }, [k])

  useLayoutEffect(() => {
    const r = raiz.current
    if (!ed || !r) {
      abriu.current = false
      return
    }
    if (focoPendente?.k === k) {
      const { nl, pos } = focoPendente
      focoPendente = null
      const alvo = [...r.querySelectorAll<HTMLElement>('[data-nl]')].find((c) => {
        const p = c.dataset.nl ?? ''
        return p === nl || p.startsWith(nl + '.')
      })
      if (alvo && focar(alvo)) {
        poeCursor(alvo, pos)
        abriu.current = true
        return
      }
    }
    if (abriu.current) return
    abriu.current = true
    const alvo = r.querySelector<HTMLElement>('[data-nl-foco]') ?? r.querySelector<HTMLElement>('[data-nl]')
    if (alvo && focar(alvo)) poeCursor(alvo, null)
  })

  return ed
}

export function teclaDoBloco(e: EventoTecla<HTMLElement>): void {
  if (e.key !== 'Escape' || e.nativeEvent.isComposing) return
  e.preventDefault()
  e.stopPropagation()
  fechaEdicao()
}

/* ---------- LISTAS DE TEXTO ---------- */

export function teclaDeLista(
  e: EventoTecla<HTMLTextAreaElement | HTMLInputElement>,
  k: string,
  base: string,
  itens: readonly string[],
  i: number,
  grava: (nova: string[]) => void,
): void {
  if (e.nativeEvent.isComposing) return
  const c = e.currentTarget
  const ini = c.selectionStart ?? 0
  const fim = c.selectionEnd ?? 0
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    const nova = [...itens]
    nova.splice(i, 1, c.value.slice(0, ini), c.value.slice(fim))
    pedeFoco(k, base + '.' + (i + 1), 0)
    grava(nova)
    return
  }
  if (e.key === 'Backspace' && ini === 0 && fim === 0 && i > 0) {
    e.preventDefault()
    const antes = String(itens[i - 1] ?? '')
    const nova = [...itens]
    nova.splice(i - 1, 2, antes + c.value)
    pedeFoco(k, base + '.' + (i - 1), antes.length)
    grava(nova)
  }
}

/* ---------- CAMPOS ---------- */

const CRESCE_CSS = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')

type PropsTexto = {
  nl: string
  valor: string
  muda: (v: string) => void
  rotulo: string
  placeholder?: string
  foco?: boolean
  className?: string
  onKeyDown?: (e: EventoTecla<HTMLTextAreaElement>) => void
}

export function TextoNl({ nl, valor, muda, rotulo, placeholder, foco, className, onKeyDown }: Readonly<PropsTexto>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const t = ref.current
    if (!t || CRESCE_CSS) return
    t.style.height = 'auto'
    t.style.height = t.scrollHeight + 'px'
  }, [valor])
  return (
    <textarea
      ref={ref}
      className={'nl' + (className ? ' ' + className : '')}
      data-nl={nl}
      data-nl-foco={foco ? '' : undefined}
      rows={1}
      value={valor}
      placeholder={placeholder}
      aria-label={rotulo}
      onChange={(e: ChangeEvent<HTMLTextAreaElement>) => muda(e.target.value)}
      onKeyDown={onKeyDown}
    />
  )
}

type PropsLinha = {
  nl: string
  valor: string
  muda: (v: string) => void
  rotulo: string
  placeholder?: string
  foco?: boolean
  curto?: boolean
  className?: string
  lista?: string
  numerico?: boolean
  onKeyDown?: (e: EventoTecla<HTMLInputElement>) => void
}

export function LinhaNl({
  nl,
  valor,
  muda,
  rotulo,
  placeholder,
  foco,
  curto,
  className,
  lista,
  numerico,
  onKeyDown,
}: Readonly<PropsLinha>) {
  const classes = ['nl', curto ? 'curto' : '', className ?? ''].filter(Boolean).join(' ')
  return (
    <input
      className={classes}
      data-nl={nl}
      data-nl-foco={foco ? '' : undefined}
      value={valor}
      placeholder={placeholder}
      aria-label={rotulo}
      autoComplete="off"
      list={lista}
      inputMode={numerico ? 'numeric' : undefined}
      onChange={(e) => muda(e.target.value)}
      onKeyDown={onKeyDown}
    />
  )
}

/* ---------- LAPIS E RODAPE ---------- */

export const LAPIS = (
  <svg
    className="lapis"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M11 2.6a1.6 1.6 0 0 1 2.3 0l.1.1a1.6 1.6 0 0 1 0 2.3L5.8 12.6 2.6 13.4l.8-3.2Z" />
    <path d="M9.7 3.9l2.4 2.4" />
  </svg>
)

export function Lapis({ k, rotulo }: Readonly<{ k: string; rotulo: string }>) {
  const ed = useEdicao(k)
  const titulo = (ed ? traduz('Terminar de editar') + ' ' : traduz('Editar') + ' ') + rotulo
  return (
    <button
      type="button"
      className="edb ico"
      data-nl-abre={k}
      aria-pressed={ed}
      title={titulo}
      aria-label={titulo}
      onClick={() => (ed ? fechaEdicao() : abreEdicao(k))}
    >
      {LAPIS}
    </button>
  )
}

export const ICONE_TIRAR = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
)

type Acao = { rot: string; faz: () => void; k?: string }

export function FimEdicao({ adds = [], tira }: Readonly<{ adds?: Acao[]; tira?: Acao }>): ReactNode {
  return (
    <div className="nlfim">
      {adds.map((a) => (
        <button key={a.rot} type="button" className="addbtn" data-nl-add={a.k} onClick={a.faz}>
          + {a.rot}
        </button>
      ))}
      <span className="cresce" />
      {tira && (
        <button
          type="button"
          className="tbtn d encerra"
          onClick={() => {
            encerraSemLimpar()
            tira.faz()
          }}
        >
          {tira.rot}
        </button>
      )}
      <button type="button" className="btn sec m" data-nl-pronto onClick={() => fechaEdicao()}>
        {traduz('Pronto')}
      </button>
    </div>
  )
}
