import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect, useRef, type RefObject } from 'react'
import { criaLoja, useLoja } from '@/shared/state/store'
import { partesDoTexto, termoDaBusca, trechosAchados } from './settings-search'

type EstadoDaBusca = { q: string; marca: boolean; rola: number }

export const lojaBuscaAj = criaLoja<EstadoDaBusca>({ q: '', marca: false, rola: 0 })

export const useBuscaAj = () => useLoja(lojaBuscaAj, (e) => e.q)

const NOME_DO_DESTAQUE = 'ajachado'

export function mudaBusca(q: string): void {
  lojaBuscaAj.set({ q, marca: !!termoDaBusca(q) })
}

export function vaiAoAchado(): void {
  lojaBuscaAj.set((e) => ({ marca: !!termoDaBusca(e.q), rola: e.rola + 1 }))
}

export function Marcado({ texto, q }: Readonly<{ texto: string; q: string }>) {
  return (
    <>
      {partesDoTexto(texto, q).map((p) =>
        p.m ? (
          <mark key={p.ini} className="ajmarca">
            {p.t}
          </mark>
        ) : (
          <span key={p.ini}>{p.t}</span>
        ),
      )}
    </>
  )
}

export function CampoDaBusca() {
  const q = useBuscaAj()
  return (
    <label className="ajbusca">
      <span className="sr-only">{traduz('Buscar nas configurações')}</span>
      <input
        className="inp"
        id="ajBusca"
        type="search"
        placeholder={traduz('Buscar nas configurações')}
        autoComplete="off"
        value={q}
        onChange={(e) => mudaBusca(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && q) {
            e.preventDefault()
            e.stopPropagation()
            mudaBusca('')
          }
        }}
      />
    </label>
  )
}

const PULA = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'svg'])

function faixasNoCorpo(raiz: HTMLElement, q: string): Range[] {
  const out: Range[] = []
  const andador = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const pai = n.parentElement
      if (!pai || PULA.has(pai.tagName) || pai.closest('.sr-only, [hidden], [aria-hidden="true"]'))
        return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    const t = n as Text
    for (const [a, b] of trechosAchados(t.data, q)) {
      const r = document.createRange()
      r.setStart(t, a)
      r.setEnd(t, b)
      out.push(r)
    }
  }
  return out
}

function registro(): HighlightRegistry | null {
  return typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined' ? CSS.highlights : null
}

export function useDestaqueNoCorpo(raiz: RefObject<HTMLElement | null>, chave: string): void {
  const { q, marca, rola } = useLoja(lojaBuscaAj, (e) => e)
  const rolou = useRef(rola)

  useEffect(() => {
    const reg = registro()
    const el = raiz.current
    if (!reg || !el) return
    if (!marca || !termoDaBusca(q)) {
      reg.delete(NOME_DO_DESTAQUE)
      return
    }
    let quadro = 0
    const pinta = () => {
      quadro = 0
      const faixas = faixasNoCorpo(el, q)
      reg.set(NOME_DO_DESTAQUE, new Highlight(...faixas))
      if (rolou.current !== rola && faixas[0]) {
        rolou.current = rola
        faixas[0].startContainer.parentElement?.scrollIntoView({ block: 'center' })
      }
    }
    const pede = () => {
      if (!quadro) quadro = requestAnimationFrame(pinta)
    }
    pede()
    const obs = new MutationObserver(pede)
    obs.observe(el, { childList: true, subtree: true, characterData: true })
    const solta = () => lojaBuscaAj.set({ marca: false })
    el.addEventListener('pointerdown', solta)
    el.addEventListener('keydown', solta)
    return () => {
      obs.disconnect()
      if (quadro) cancelAnimationFrame(quadro)
      el.removeEventListener('pointerdown', solta)
      el.removeEventListener('keydown', solta)
      reg.delete(NOME_DO_DESTAQUE)
    }
  }, [raiz, q, marca, rola, chave])
}
