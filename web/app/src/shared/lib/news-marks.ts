import { ULTIMA_NOVIDADE } from 'virtual:novidades'

export type Destino = { chave: string; sub: string; seletor: string }

const CHAVE = 'grim_nov_marcas'
const avisados = new Set<() => void>()

function lerLocal(chave: string): string {
  try {
    return localStorage.getItem(chave) ?? ''
  } catch {
    return ''
  }
}

function gravarLocal(chave: string, valor: string): void {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    return
  }
}

function destinoNoApp(caminho: string, seletor: string): Destino | null {
  const seg = caminho.split('/').filter(Boolean)
  if (seg[0] === 'ir' && seg[1] === 'configuracoes') return { chave: seg[1], sub: seg[2] ?? '', seletor }
  if (seg[0] === 'ir') return seg[1] ? { chave: 'c:' + seg[1], sub: seg[2] ?? '', seletor } : null
  if (seg[0] === 'configuracoes' && seg[1] === 'sistema') return { chave: 'administracao', sub: seg[2] ?? '', seletor }
  return seg[0] ? { chave: seg[0], sub: seg[1] ?? '', seletor } : null
}

export function destinoDoEndereco(href: string): Destino | null {
  if (!href.startsWith('/')) return null
  const partes = href.split('#')
  if (partes[0] === '/' && partes[1]?.startsWith('/')) return destinoNoApp(partes[1], partes[2] ?? '')
  const raiz =
    (partes[0] ?? '')
      .replace(/^\/(?:pt|en|es)(?=\/|$)/, '')
      .split('/')
      .find(Boolean) ?? 'inicio'
  return { chave: 'site:/' + raiz, sub: '', seletor: partes[1] ?? '' }
}

export function chaveDoDestino(d: Destino): string {
  return d.sub ? d.chave + '/' + d.sub : d.chave
}

const DESTINOS: Destino[] = (ULTIMA_NOVIDADE?.destinos ?? [])
  .map(destinoDoEndereco)
  .filter((d): d is Destino => d !== null)

function vistos(): string[] {
  try {
    const m = JSON.parse(lerLocal(CHAVE) || '{}') as { nota?: string; vistos?: string[] }
    return m.nota === ULTIMA_NOVIDADE?.id && Array.isArray(m.vistos) ? m.vistos : []
  } catch {
    return []
  }
}

export function temNovidade(chave: string): boolean {
  return DESTINOS.some((d) => d.chave === chave || chaveDoDestino(d) === chave) && !vistos().includes(chave)
}

export function marcaVisto(chave: string): string[] {
  if (!temNovidade(chave)) return []
  gravarLocal(CHAVE, JSON.stringify({ nota: ULTIMA_NOVIDADE?.id, vistos: [...vistos(), chave] }))
  for (const fn of avisados) fn()
  return DESTINOS.filter((d) => chaveDoDestino(d) === chave && d.seletor).map((d) => d.seletor)
}

const ESPERA_MAX = 20000
const DESTAQUE_MIN = 1500
const DESTAQUE_MAX = 12000
const piscando = new Set<string>()

function visivel(el: HTMLElement | null): el is HTMLElement {
  return !!el && el.getClientRects().length > 0
}

function foraDaTela(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect()
  return r.bottom < 0 || r.top > innerHeight
}

function destaca(s: string, el: HTMLElement, rola: boolean): void {
  if (rola || foraDaTela(el)) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.classList.add('novidade-pisca')
  const ini = Date.now()
  const tira = (): void => {
    el.classList.remove('novidade-pisca')
    piscando.delete(s)
    clearTimeout(prazo)
    document.removeEventListener('pointerdown', depois, true)
    document.removeEventListener('keydown', depois, true)
  }
  const depois = (): void => {
    if (Date.now() - ini >= DESTAQUE_MIN) tira()
  }
  const prazo = setTimeout(tira, DESTAQUE_MAX)
  document.addEventListener('pointerdown', depois, true)
  document.addEventListener('keydown', depois, true)
}

export function piscaNovidade(seletores: string[], rola = false): void {
  for (const s of new Set(seletores)) {
    if (!s || piscando.has(s)) continue
    piscando.add(s)
    const agora = document.getElementById(s)
    if (visivel(agora)) {
      destaca(s, agora, rola)
      continue
    }
    const desiste = setTimeout(() => {
      obs.disconnect()
      piscando.delete(s)
    }, ESPERA_MAX)
    const obs = new MutationObserver(() => {
      const el = document.getElementById(s)
      if (!visivel(el)) return
      obs.disconnect()
      clearTimeout(desiste)
      destaca(s, el, rola)
    })
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden', 'class'],
    })
  }
}

export function inscreveNovidades(fn: () => void): () => void {
  avisados.add(fn)
  return () => avisados.delete(fn)
}
