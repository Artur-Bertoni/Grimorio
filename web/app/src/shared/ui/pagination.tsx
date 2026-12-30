import { t } from '@/shared/i18n/i18n'
import { useEffect, type ReactNode } from 'react'
import { usePagina, vaiParaPagina } from '@/shared/state/pages'
import { som } from '@/motion/sounds'

type PropsPaginas = {
  nome: string
  pagina: number
  n: number
  total: number
  por: number
  rotulo: string
  vai: (p: number) => void
  fixa?: boolean
}

function mostraOComeco(nav: Element | null, fixa: boolean) {
  if (!nav) return
  if (!fixa) {
    nav.scrollIntoView({ block: 'nearest' })
    return
  }
  const alvo = nav.nextElementSibling
  if (!alvo) return
  const fim = nav.getBoundingClientRect().bottom
  const topo = alvo.getBoundingClientRect().top
  if (topo < fim) window.scrollBy({ top: topo - fim })
}

export function Paginas({ nome, pagina, n, total, por, rotulo, vai, fixa = false }: Readonly<PropsPaginas>) {
  if (n <= 1) return null
  const de = pagina * por + 1
  const ate = Math.min(total, de + por - 1)
  const idb = 'pg-' + nome.replaceAll(/[^a-z0-9]+/gi, '-')
  const anda = (p: number, e: { currentTarget: HTMLElement }) => {
    if (p < 0 || p >= n) return
    vai(p)
    const nav = e.currentTarget.closest('.pags')
    requestAnimationFrame(() => mostraOComeco(nav, fixa))
  }
  return (
    <nav className={fixa ? 'pags fixa' : 'pags'} aria-label={rotulo}>
      <span className="pags-conta">{t('{{de}}–{{ate}} de {{total}}', { de, ate, total })}</span>
      <span className="pags-bts">
        <button
          type="button"
          className="btn sec m"
          id={idb + '-a'}
          aria-disabled={pagina ? undefined : true}
          onClick={(e) => anda(pagina - 1, e)}
        >
          {t('Anterior')}
        </button>
        <span className="pags-n" aria-live="polite">
          {t('Página {{pagina}} de {{n}}', { pagina: pagina + 1, n })}
        </span>
        <button
          type="button"
          className="btn sec m"
          id={idb + '-p'}
          aria-disabled={pagina < n - 1 ? undefined : true}
          onClick={(e) => anda(pagina + 1, e)}
        >
          {t('Próxima')}
        </button>
      </span>
    </nav>
  )
}

type Paginado<T> = { itens: T[]; ini: number; pagina: number; nav: ReactNode }

type OpcoesPaginacao = { aoTrocar?: (p: number) => void; inicial?: () => number; fixa?: boolean }

export function usePaginacao<T>(
  nome: string,
  lista: readonly T[],
  por: number,
  rotulo = t('Páginas'),
  o: OpcoesPaginacao = {},
): Paginado<T> {
  const guardada = usePagina(nome)
  const total = lista.length
  const n = Math.max(1, Math.ceil(total / por))
  const base = guardada ?? o.inicial?.() ?? 0
  const pagina = Math.min(Math.max(Number.isFinite(base) ? base : n - 1, 0), n - 1)

  useEffect(() => {
    if (guardada !== pagina) vaiParaPagina(nome, pagina)
  }, [nome, guardada, pagina])

  const ini = pagina * por
  const vai = (p: number) => {
    vaiParaPagina(nome, p)
    som('pagina')
    o.aoTrocar?.(p)
  }
  return {
    itens: lista.slice(ini, ini + por),
    ini,
    pagina,
    nav: <Paginas nome={nome} pagina={pagina} n={n} total={total} por={por} rotulo={rotulo} vai={vai} fixa={o.fixa} />,
  }
}

export function comIndice<T>(lista: readonly T[]): { item: T; i: number }[] {
  return lista.map((item, i) => ({ item, i }))
}
