import { criaLoja, useLoja } from '@/shared/state/store'

/* ---------- O PEDIDO DO NAVEGADOR ---------- */

type Escolha = { outcome: 'accepted' | 'dismissed' }
type PedidoDeInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<Escolha> }

type Estado = { pedido: PedidoDeInstalar | null; instalado: boolean }

export const lojaInstalar = criaLoja<Estado>({ pedido: null, instalado: false })

let ligado = false

export function ligaInstalacao(): void {
  if (ligado || typeof globalThis.addEventListener !== 'function') return
  ligado = true
  lojaInstalar.set({ instalado: rodandoInstalado() })
  globalThis.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    lojaInstalar.set({ pedido: e as PedidoDeInstalar })
  })
  globalThis.addEventListener('appinstalled', () => {
    lojaInstalar.set({ pedido: null, instalado: true })
  })
}

export function useInstalar(): Estado {
  return useLoja(lojaInstalar, (e) => e)
}

export async function instalaAgora(): Promise<'aceito' | 'recusado' | 'sem'> {
  const p = lojaInstalar.get().pedido
  if (!p) return 'sem'
  await p.prompt()
  const r = await p.userChoice
  lojaInstalar.set({ pedido: null, instalado: r.outcome === 'accepted' })
  return r.outcome === 'accepted' ? 'aceito' : 'recusado'
}

/* ---------- O APARELHO ---------- */

export function rodandoInstalado(): boolean {
  const nav = globalThis.navigator as (Navigator & { standalone?: boolean }) | undefined
  return !!globalThis.matchMedia?.('(display-mode: standalone)').matches || nav?.standalone === true
}

export type Aparelho = 'iphone' | 'android' | 'computador'
export type Navegador = 'safari' | 'firefox' | 'samsung' | 'chromium' | 'outro'

export function aparelho(): Aparelho {
  const ua = globalThis.navigator?.userAgent ?? ''
  const toque = (globalThis.navigator?.maxTouchPoints ?? 0) > 1
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && toque)) return 'iphone'
  if (/Android/.test(ua)) return 'android'
  return 'computador'
}

export function navegador(): Navegador {
  const ua = globalThis.navigator?.userAgent ?? ''
  if (/SamsungBrowser/.test(ua)) return 'samsung'
  if (/Firefox|FxiOS/.test(ua)) return 'firefox'
  if (/Edg\/|Chrome|CriOS|Chromium/.test(ua)) return 'chromium'
  if (/Safari/.test(ua)) return 'safari'
  return 'outro'
}
