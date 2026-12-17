import type { TokenCor } from './types'

type Rgb = [number, number, number]

let chave = ''
const cache = new Map<string, Rgb>()

function rgb(v: string): Rgb {
  const h = v.trim()
  if (/^#[0-9a-f]{6}$/i.test(h)) return [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16)) as Rgb
  if (/^#[0-9a-f]{3}$/i.test(h)) return [1, 2, 3].map((i) => Number.parseInt(h[i]! + h[i]!, 16)) as Rgb
  const m = /(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/.exec(h)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [128, 128, 128]
}

export function rgbDoToken(t: TokenCor | string, raiz: HTMLElement = document.documentElement): Rgb {
  const k = (raiz.dataset.tema ?? '') + (raiz.style.getPropertyValue('--bg') || '')
  if (k !== chave) {
    chave = k
    cache.clear()
  }
  let c = cache.get(t)
  if (!c) {
    c = rgb(getComputedStyle(raiz).getPropertyValue('--' + t))
    cache.set(t, c)
  }
  return c
}

export function corDoToken(t: TokenCor | string, alfa = 1, raiz?: HTMLElement): string {
  const [r, g, b] = rgbDoToken(t, raiz)
  return `rgb(${r} ${g} ${b} / ${alfa})`
}

export function numeroDoToken(t: TokenCor | string, raiz?: HTMLElement): number {
  const [r, g, b] = rgbDoToken(t, raiz)
  return (r << 16) | (g << 8) | b
}

export function misturaTokens(a: TokenCor, b: TokenCor, k: number, alfa = 1): string {
  const x = rgbDoToken(a)
  const y = rgbDoToken(b)
  const m = x.map((v, i) => Math.round(v + ((y[i] ?? v) - v) * k))
  return `rgb(${m[0]} ${m[1]} ${m[2]} / ${alfa})`
}

export function esquemaClaro(): boolean {
  return document.documentElement.dataset.esquema === 'light'
}

export function corDaPaleta(paleta: Readonly<Record<string, string>>, t: TokenCor | string, alfa = 1): string {
  const [r, g, b] = rgb(paleta[t] ?? '#808080')
  return `rgb(${r} ${g} ${b} / ${alfa})`
}
