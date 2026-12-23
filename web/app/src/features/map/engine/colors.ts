export type Cor = { n: number; a: number; css: string }

export type Paleta = {
  fundo: Cor
  area: Cor
  ficha: Cor
  ficha2: Cor
  grade: Cor
  linha: Cor
  texto: Cor
  texto2: Cor
  texto3: Cor
  ouro: Cor
  perigo: Cor
  ok: Cor
  aviso: Cor
  fonte: string
  titulo: string
  canto: number
  estilo: string
  claro: boolean
}

const TOKENS: Record<string, string> = {
  fundo: '--bg',
  area: '--bg2',
  ficha: '--bg3',
  ficha2: '--bg4',
  grade: '--fg',
  linha: '--line2',
  texto: '--fg',
  texto2: '--fg2',
  texto3: '--fg3',
  ouro: '--gold',
  perigo: '--blood',
  ok: '--ok',
  aviso: '--warn',
}

let sonda: HTMLSpanElement | null = null
let pincel: CanvasRenderingContext2D | null = null
let cache: { chave: string; p: Paleta } | null = null

function resolve(token: string): Cor {
  sonda ??= Object.assign(document.createElement('span'), { hidden: true })
  if (!sonda.isConnected) document.body.appendChild(sonda)
  sonda.style.color = 'var(' + token + ')'
  const css = getComputedStyle(sonda).color
  pincel ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', {
    willReadFrequently: true,
  })
  if (!pincel) return { n: 0x888888, a: 1, css }
  pincel.clearRect(0, 0, 1, 1)
  pincel.fillStyle = css
  pincel.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0, a = 255] = pincel.getImageData(0, 0, 1, 1).data
  return { n: (r << 16) | (g << 8) | b, a: a / 255, css: 'rgb(' + r + ' ' + g + ' ' + b + ')' }
}

function canto(): number {
  const rb = getComputedStyle(document.documentElement).getPropertyValue('--rb').trim()
  const v = Number.parseFloat(rb) * (rb.includes('rem') ? 16 : 1)
  return Number.isFinite(v) ? v : 4
}

export function paleta(n: number): Paleta {
  const h = document.documentElement
  const chave = [h.dataset.tema, h.dataset.estilo, h.dataset.esquema, n].join('|')
  if (cache?.chave === chave) return cache.p
  const s = getComputedStyle(h)
  const c = Object.fromEntries(Object.entries(TOKENS).map(([k, t]) => [k, resolve(t)])) as Record<
    keyof typeof TOKENS,
    Cor
  >
  const fundo = c.fundo ?? { n: 0, a: 1, css: 'black' }
  const p: Paleta = {
    ...(c as unknown as Omit<Paleta, 'fonte' | 'titulo' | 'canto' | 'estilo' | 'claro'>),
    fonte: s.getPropertyValue('--ui').trim() || 'sans-serif',
    titulo: s.getPropertyValue('--disp').trim() || s.getPropertyValue('--ui').trim() || 'serif',
    canto: canto(),
    estilo: h.dataset.estilo ?? 'fantasia',
    claro: (((fundo.n >> 16) & 255) + ((fundo.n >> 8) & 255) + (fundo.n & 255)) / 3 > 140,
  }
  cache = { chave, p }
  return p
}

export function corDoDesenho(nome: string | undefined, p: Paleta): Cor {
  const mapa: Record<string, keyof Paleta> = {
    ouro: 'ouro',
    sangue: 'perigo',
    neutro: 'texto',
    ok: 'ok',
    aviso: 'aviso',
  }
  return p[mapa[nome ?? ''] ?? 'ouro'] as Cor
}
