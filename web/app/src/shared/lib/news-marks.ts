import { ULTIMA_NOVIDADE } from 'virtual:novidades'

export type Destino = { chave: string; seletor: string }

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

export function destinoDoEndereco(href: string): Destino | null {
  if (!href.startsWith('/')) return null
  const partes = href.split('#')
  const app = partes[0] === '/' && (partes[1] ?? '').startsWith('/')
  if (app) {
    const seg = (partes[1] ?? '').split('/').filter(Boolean)
    const seletor = partes[2] ?? ''
    if (seg[0] === 'ir') return seg[1] ? { chave: 'c:' + seg[1], seletor } : null
    return seg[0] ? { chave: seg[0], seletor } : null
  }
  const raiz = (partes[0] ?? '').split('/').filter(Boolean)[0] ?? 'inicio'
  return { chave: 'site:/' + raiz, seletor: partes[1] ?? '' }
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
  return DESTINOS.some((d) => d.chave === chave) && !vistos().includes(chave)
}

export function marcaVisto(chave: string): string[] {
  if (!temNovidade(chave)) return []
  gravarLocal(CHAVE, JSON.stringify({ nota: ULTIMA_NOVIDADE?.id, vistos: [...vistos(), chave] }))
  for (const fn of avisados) fn()
  return DESTINOS.filter((d) => d.chave === chave && d.seletor).map((d) => d.seletor)
}

export function piscaNovidade(seletores: string[], rola = false): void {
  for (const s of seletores) {
    let tentativas = 0
    const procura = (): void => {
      const el = document.getElementById(s)
      if (!el) {
        if (++tentativas < 30) setTimeout(procura, 200)
        return
      }
      if (rola) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
      el.classList.add('novidade-pisca')
      setTimeout(() => el.classList.remove('novidade-pisca'), 2600)
    }
    procura()
  }
}

export function inscreveNovidades(fn: () => void): () => void {
  avisados.add(fn)
  return () => avisados.delete(fn)
}
