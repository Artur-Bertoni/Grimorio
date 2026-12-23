import { lazy, type LazyExoticComponent, type ReactNode } from 'react'

type Tela<P> = (props: P) => ReactNode

type Modulo<P> = Promise<{ default: Tela<P> }>

type TelaPreguicosa<P> = LazyExoticComponent<Tela<P>> & { pre: () => Modulo<P> }

const TODAS: (() => Promise<unknown>)[] = []

export function preguicosa<P extends object>(carrega: () => Modulo<P>): TelaPreguicosa<P> {
  let pedido: Modulo<P> | null = null
  const pega = () => {
    pedido ??= carrega()
    return pedido
  }
  TODAS.push(pega)
  return Object.assign(lazy(pega), { pre: pega })
}

let carregou = false

export function preCarregaTelas(): void {
  if (carregou) return
  carregou = true
  const vai = () =>
    TODAS.forEach((p) => {
      p().catch(() => undefined)
    })
  if ('requestIdleCallback' in globalThis) requestIdleCallback(vai, { timeout: 4000 })
  else setTimeout(vai, 1500)
}
