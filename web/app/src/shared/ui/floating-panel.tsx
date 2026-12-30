import { t as traduz } from '@/shared/i18n/i18n'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent as EventoPonteiro,
  type ReactNode,
} from 'react'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { anunciar, menu } from '@/shared/layers/layers'
import { IconeFechar } from './icons'
import { ALCA } from './sortable'

export type Geo = { x: number; y: number; w: number; h: number }

export const OPCOES_PAINEL = () =>
  [
    ['esq', traduz('Encostar à esquerda')],
    ['dir', traduz('Encostar à direita')],
    ['baixo', traduz('Encostar embaixo')],
    ['p', traduz('Tamanho pequeno')],
    ['m', traduz('Tamanho médio')],
    ['g', traduz('Tamanho grande')],
    ['padrao', traduz('Voltar ao lugar padrão')],
  ] as const

const TAMANHO: Record<string, [number, number]> = { p: [0.22, 0.4], m: [0.3, 0.6], g: [0.42, 0.85] }

export function geometriaPainel(v: string, g: Geo, W: number, H: number): Geo | null {
  const t = TAMANHO[v]
  if (t) return { x: g.x, y: g.y, w: Math.round(W * t[0]), h: Math.round(H * t[1]) }
  if (v === 'esq') return { x: 8, y: 8, w: g.w, h: Math.min(g.h, H - 16) }
  if (v === 'dir') return { x: W - g.w - 8, y: 8, w: g.w, h: Math.min(g.h, H - 16) }
  if (v === 'baixo')
    return { x: 8, y: H - Math.min(g.h, H * 0.4) - 8, w: W - 16, h: Math.min(g.h, Math.round(H * 0.4)) }
  return null
}

function leGeo(chave: string): Geo | null {
  try {
    const g = JSON.parse(lerLocal(chave) || 'null') as Geo | null
    return g && [g.x, g.y, g.w, g.h].every(Number.isFinite) ? g : null
  } catch {
    return null
  }
}

function aplica(p: HTMLElement, g: Geo | null): void {
  const s = p.style
  if (!g) {
    s.left = ''
    s.top = ''
    s.width = ''
    s.height = ''
    s.right = ''
    return
  }
  const W = innerWidth
  const H = innerHeight
  const w = Math.max(220, Math.min(g.w, W - 8))
  const h = Math.max(180, Math.min(g.h, H - 8))
  s.width = w + 'px'
  s.height = h + 'px'
  s.right = 'auto'
  s.left = Math.max(0, Math.min(g.x, W - w)) + 'px'
  s.top = Math.max(0, Math.min(g.y, H - h)) + 'px'
}

type Props = {
  id: string
  prefixo: string
  classe: string
  rotulo: string
  chave: string
  cabeca: ReactNode
  fechar: () => void
  children: ReactNode
}

export function PainelSolto({ id, prefixo, classe, rotulo, chave, cabeca, fechar, children }: Readonly<Props>) {
  const ref = useRef<HTMLElement>(null)

  const atual = useCallback((): Geo => {
    const r = ref.current?.getBoundingClientRect()
    return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: 0, h: 0 }
  }, [])

  const poe = useCallback(
    (g: Geo | null, guarda: boolean) => {
      const p = ref.current
      if (!p) return
      aplica(p, g)
      if (guarda) gravarLocal(chave, g ? JSON.stringify(g) : '')
    },
    [chave],
  )

  useLayoutEffect(() => {
    poe(leGeo(chave), false)
  }, [chave, poe])

  useEffect(() => {
    const ajusta = () => poe(leGeo(chave), false)
    addEventListener('resize', ajusta)
    return () => removeEventListener('resize', ajusta)
  }, [chave, poe])

  function arrasta(e: EventoPonteiro<HTMLElement>, muda: (g: Geo, dx: number, dy: number) => Geo): void {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    const alvo = e.currentTarget
    const g0 = atual()
    const sx = e.clientX
    const sy = e.clientY
    alvo.setPointerCapture(e.pointerId)
    const move = (ev: PointerEvent) => poe(muda(g0, ev.clientX - sx, ev.clientY - sy), false)
    const solta = () => {
      alvo.removeEventListener('pointermove', move)
      alvo.removeEventListener('pointerup', solta)
      alvo.removeEventListener('pointercancel', solta)
      poe(atual(), true)
    }
    alvo.addEventListener('pointermove', move)
    alvo.addEventListener('pointerup', solta)
    alvo.addEventListener('pointercancel', solta)
  }

  function posicao(b: HTMLElement): void {
    menu(
      b,
      traduz('Posição e tamanho'),
      OPCOES_PAINEL().map(([valor, r]) => ({ valor, rotulo: r })),
      (v) => {
        poe(geometriaPainel(v, atual(), innerWidth, innerHeight), true)
        anunciar(traduz('Painel ajustado.'))
      },
    )
  }

  return (
    <aside ref={ref} className={classe} id={id} aria-label={rotulo}>
      <div
        className="rphd"
        id={prefixo + 'Hd'}
        onPointerDown={(e) => arrasta(e, (g, dx, dy) => ({ ...g, x: g.x + dx, y: g.y + dy }))}
        onDoubleClick={() => poe(null, true)}
      >
        <span className="alca enfeite" aria-hidden="true">
          {ALCA}
        </span>
        {cabeca}
        <button
          type="button"
          className="tbtn ico"
          id={prefixo + 'Pos'}
          aria-haspopup="menu"
          aria-expanded="false"
          title={traduz('Posição e tamanho')}
          aria-label={traduz('Posição e tamanho do painel')}
          onClick={(e) => posicao(e.currentTarget)}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M8 1.5v13M1.5 8h13M8 1.5 6 3.5M8 1.5l2 2M8 14.5l-2-2M8 14.5l2-2M1.5 8l2-2M1.5 8l2 2M14.5 8l-2-2M14.5 8l-2 2" />
          </svg>
        </button>
        <button type="button" className="x" id={prefixo + 'X'} aria-label={traduz('Fechar o painel')} onClick={fechar}>
          <IconeFechar />
        </button>
      </div>
      {children}
      <span
        className="rpgrip"
        id={prefixo + 'Grip'}
        title={traduz('Arraste para redimensionar')}
        aria-hidden="true"
        onPointerDown={(e) => arrasta(e, (g, dx, dy) => ({ ...g, w: g.w + dx, h: g.h + dy }))}
      />
    </aside>
  )
}
