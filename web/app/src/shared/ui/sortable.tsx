import { t as traduz } from '@/shared/i18n/i18n'
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as EventoTecla,
  type PointerEvent as EventoPonteiro,
} from 'react'
import { corta } from '@/shared/lib/text'
import { menu, anunciar, type ItemMenu } from '@/shared/layers/layers'
import { focar } from '@/shared/layers/focus'

type Opcoes = {
  n: number
  eixo?: 'x' | 'y'
  rotulo: (i: number) => string
  move: (de: number, para: number) => void
}

type Arraste = {
  de: number
  pid: number
  sx: number
  sy: number
  ativo: boolean
  caixas: { x: number; y: number; l: number; a: number }[]
  grade: boolean
  fantasma: HTMLDivElement | null
  raf: number
  desliga: () => void
  cy: number
  cx: number
}

export const ALCA = (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <rect x="2.5" y="3.5" width="11" height="1.7" rx=".85" />
    <rect x="2.5" y="7.15" width="11" height="1.7" rx=".85" />
    <rect x="2.5" y="10.8" width="11" height="1.7" rx=".85" />
  </svg>
)

function emGrade(lista: HTMLElement): boolean {
  const cs = getComputedStyle(lista)
  return cs.display === 'grid' && cs.gridTemplateColumns.trim().split(/\s+/).length > 1
}

function engoleClique(): void {
  const engole = (e: Event) => {
    e.stopPropagation()
    e.preventDefault()
  }
  document.addEventListener('click', engole, true)
  setTimeout(() => document.removeEventListener('click', engole, true), 60)
}

function encurta(t: string): string {
  const s = t.replaceAll(/\s+/g, ' ').trim() || 'mover'
  return s.length > 48 ? corta(s, 46) + '…' : s
}

export function useOrdena<T extends HTMLElement = HTMLElement>({ n, eixo = 'y', rotulo, move }: Opcoes) {
  const lista = useRef<T | null>(null)
  const arr = useRef<Arraste | null>(null)
  const [previa, setPrevia] = useState<{ de: number; para: number } | null>(null)
  const ultimo = useRef({ move, rotulo, n })
  ultimo.current = { move, rotulo, n }
  const focoDepois = useRef<number | null>(null)

  useEffect(() => {
    const i = focoDepois.current
    if (i === null) return
    focoDepois.current = null
    focar(lista.current?.querySelector(`[data-item="${i}"] .alca`))
  })

  useEffect(() => () => encerra(false), [])

  function itens(): HTMLElement[] {
    const l = lista.current
    if (!l) return []
    return [...l.querySelectorAll<HTMLElement>('[data-item]')].filter((x) => x.parentElement === l)
  }

  function alvo(a: Arraste): number {
    const px = a.cx + scrollX
    const py = a.cy + scrollY
    let melhor = -1
    let dist = Infinity
    a.caixas.forEach((c, k) => {
      const dx = Math.max(c.x - px, 0, px - (c.x + c.l))
      const dy = Math.max(c.y - py, 0, py - (c.y + c.a))
      const d = dx * dx + dy * dy
      if (d < dist) {
        dist = d
        melhor = k
      }
    })
    if (melhor < 0) return a.de
    const c = a.caixas[melhor]!
    const depois = eixo === 'x' || a.grade ? px > c.x + c.l / 2 : py > c.y + c.a / 2
    let k = melhor + (depois ? 1 : 0)
    if (k > a.de) k -= 1
    return Math.max(0, Math.min(ultimo.current.n - 1, k))
  }

  function marca(): void {
    const a = arr.current
    if (!a?.ativo) return
    const para = alvo(a)
    setPrevia((p) => (p?.para === para ? p : { de: a.de, para }))
  }

  function rola(): void {
    const a = arr.current
    if (!a?.ativo) return
    const m = 56
    let v = 0
    if (a.cy < m) v = -Math.ceil((m - a.cy) / 4)
    else if (a.cy > innerHeight - m) v = Math.ceil((a.cy - innerHeight + m) / 4)
    if (v) {
      scrollBy(0, v)
      marca()
    }
    a.raf = requestAnimationFrame(rola)
  }

  function aoMover(e: PointerEvent): void {
    const a = arr.current
    if (e.pointerId !== a?.pid) return
    a.cx = e.clientX
    a.cy = e.clientY
    if (!a.ativo) {
      if (Math.abs(e.clientX - a.sx) < 5 && Math.abs(e.clientY - a.sy) < 5) return
      inicia(a)
    }
    e.preventDefault()
    if (a.fantasma) a.fantasma.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 10}px)`
    marca()
  }

  function inicia(a: Arraste): void {
    a.ativo = true
    a.caixas = itens().map((x) => {
      const r = x.getBoundingClientRect()
      return { x: r.left + scrollX, y: r.top + scrollY, l: r.width, a: r.height }
    })
    document.documentElement.classList.add('ord-arrastando')
    const f = document.createElement('div')
    f.className = 'ord-fantasma'
    f.textContent = encurta(ultimo.current.rotulo(a.de))
    document.body.appendChild(f)
    a.fantasma = f
    a.raf = requestAnimationFrame(rola)
    setPrevia({ de: a.de, para: a.de })
  }

  function aoSoltar(e: PointerEvent): void {
    if (e.pointerId === arr.current?.pid) encerra(true)
  }

  function aoCancelar(): void {
    encerra(false)
  }

  function aoEsc(e: KeyboardEvent): void {
    if (arr.current && e.key === 'Escape') {
      e.stopPropagation()
      e.preventDefault()
      encerra(false)
    }
  }

  function escuta(): () => void {
    document.addEventListener('pointermove', aoMover)
    document.addEventListener('pointerup', aoSoltar)
    document.addEventListener('pointercancel', aoCancelar)
    document.addEventListener('keydown', aoEsc, true)
    return () => {
      document.removeEventListener('pointermove', aoMover)
      document.removeEventListener('pointerup', aoSoltar)
      document.removeEventListener('pointercancel', aoCancelar)
      document.removeEventListener('keydown', aoEsc, true)
    }
  }

  function encerra(soltou: boolean): void {
    const a = arr.current
    arr.current = null
    a?.desliga()
    if (!a?.ativo) return
    cancelAnimationFrame(a.raf)
    document.documentElement.classList.remove('ord-arrastando')
    a.fantasma?.remove()
    engoleClique()
    const para = alvo(a)
    setPrevia(null)
    if (soltou && para !== a.de) ultimo.current.move(a.de, para)
  }

  function moverPara(de: number, para: number): void {
    const total = ultimo.current.n
    if (para < 0 || para >= total || para === de) return
    focoDepois.current = para
    ultimo.current.move(de, para)
    anunciar(traduz('Posição {{para}} de {{total}}.', { para: para + 1, total }))
  }

  function abreMenu(alca: HTMLElement, i: number): void {
    const total = ultimo.current.n
    if (total < 2) return
    const ops: ItemMenu[] = []
    const tras = eixo === 'x' ? traduz('para trás') : 'acima'
    const frente = eixo === 'x' ? traduz('para a frente') : 'abaixo'
    if (i > 0)
      ops.push(
        { valor: '0', rotulo: traduz('Para o início') },
        { valor: String(i - 1), rotulo: traduz('Uma posição {{tras}}', { tras }) },
      )
    if (i < total - 1)
      ops.push(
        { valor: String(i + 1), rotulo: traduz('Uma posição {{frente}}', { frente }) },
        { valor: String(total - 1), rotulo: traduz('Para o fim') },
      )
    for (let k = 0; k < total && ops.length < 14; k++) {
      if (k === i || k === i + 1) continue
      ops.push({
        valor: String(k > i ? k - 1 : k),
        rotulo: traduz('Antes de: {{encurta}}', { encurta: encurta(ultimo.current.rotulo(k)) }),
      })
    }
    menu(alca, traduz('Mover para'), ops, (v) => moverPara(i, Number(v)), { alinha: 'esquerda' })
  }

  function comeca(e: EventoPonteiro<HTMLElement>, i: number): void {
    if (e.button !== 0 || arr.current || ultimo.current.n < 2) return
    const t = e.target as HTMLElement
    if (t.closest('button:not(.alca),select,input,textarea,a')) return
    if (e.pointerType !== 'mouse' && !t.closest('.alca')) return
    const l = lista.current
    if (!l) return
    e.preventDefault()
    arr.current = {
      de: i,
      pid: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      cx: e.clientX,
      cy: e.clientY,
      ativo: false,
      caixas: [],
      grade: emGrade(l),
      fantasma: null,
      raf: 0,
      desliga: () => undefined,
    }
    arr.current.desliga = escuta()
  }

  function tecla(e: EventoTecla<HTMLElement>, i: number): void {
    const antes = eixo === 'x' ? 'ArrowLeft' : 'ArrowUp'
    const depois = eixo === 'x' ? 'ArrowRight' : 'ArrowDown'
    let passo = 0
    if (e.key === antes) passo = -1
    else if (e.key === depois) passo = 1
    if (!passo) return
    e.preventDefault()
    e.stopPropagation()
    moverPara(i, i + passo)
  }

  function ordem(): number[] {
    const base = Array.from({ length: n }, (_, k) => k)
    if (!previa || previa.de === previa.para) return base
    const [x] = base.splice(previa.de, 1)
    base.splice(previa.para, 0, x!)
    return base
  }

  return {
    lista,
    ordem,
    arrastando: previa?.de ?? null,
    cabeca: (i: number) => ({
      'data-alca': '',
      onPointerDown: (e: EventoPonteiro<HTMLElement>) => comeca(e, i),
      onDragStart: (e: { preventDefault: () => void }) => e.preventDefault(),
    }),
    alca: (i: number) => ({
      type: 'button' as const,
      className: 'alca',
      title: traduz('Arraste para mudar a ordem'),
      onKeyDown: (e: EventoTecla<HTMLElement>) => tecla(e, i),
      onClick: (e: { currentTarget: HTMLElement; preventDefault: () => void }) => {
        e.preventDefault()
        abreMenu(e.currentTarget, i)
      },
    }),
  }
}
