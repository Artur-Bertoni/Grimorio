const FOCAVEIS =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),' +
  'textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),summary'

function visivel(e: HTMLElement): boolean {
  return !e.closest('[inert]') && (e.offsetWidth > 0 || e.offsetHeight > 0 || e.getClientRects().length > 0)
}

export function focaveis(raiz: Element | null): HTMLElement[] {
  if (!raiz) return []
  return [...raiz.querySelectorAll<HTMLElement>(FOCAVEIS)].filter(visivel)
}

export function focar(e: Element | null | undefined): boolean {
  if (!(e instanceof HTMLElement)) return false
  try {
    e.focus({ preventScroll: true })
  } catch {
    return false
  }
  return document.activeElement === e
}

export function primeiroCampo(raiz: Element, seletor?: string): HTMLElement | null {
  return (
    (seletor ? raiz.querySelector<HTMLElement>(seletor) : null) ??
    raiz.querySelector<HTMLElement>('[autofocus]') ??
    raiz.querySelector<HTMLElement>('input:not([type=hidden]):not([type=checkbox]):not([readonly]),textarea,select')
  )
}

export function prendeTab(e: KeyboardEvent, raiz: Element): void {
  const fs = focaveis(raiz)
  if (!fs.length) {
    e.preventDefault()
    return
  }
  const i = fs.indexOf(document.activeElement as HTMLElement)
  if (e.shiftKey && i <= 0) {
    e.preventDefault()
    focar(fs.at(-1))
  } else if (!e.shiftKey && (i < 0 || i === fs.length - 1)) {
    e.preventDefault()
    focar(fs[0])
  }
}

export function devolveFoco(volta: Element | null): void {
  if (volta?.isConnected && !volta.closest('[inert]') && focar(volta)) return
  const h = document.querySelector<HTMLElement>('#view h1')
  if (h) {
    h.setAttribute('tabindex', '-1')
    focar(h)
  }
}

export function emCampoDeTexto(alvo: EventTarget | null): boolean {
  const g = alvo as HTMLElement | null
  const tag = (g?.tagName ?? '').toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || !!g?.isContentEditable
}
