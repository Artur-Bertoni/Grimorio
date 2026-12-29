import { norm } from '@/shared/lib/text'

export type Trecho = [number, number]

export type SecaoBuscavel = { id: string; rotulo: string; termos: readonly string[] }

export type Achado = { id: string; rotulo: boolean; termos: string[] }

export function normalizaIgual(s: string): string {
  let out = ''
  for (const ch of s) {
    const n = norm(ch)
    if (n.length === ch.length) out += n
    else out += ch.toLowerCase().length === ch.length ? ch.toLowerCase() : ch
  }
  return out
}

export function termoDaBusca(q: string): string {
  return normalizaIgual(q.trim().replaceAll(/\s+/g, ' '))
}

export function trechosAchados(texto: string, q: string): Trecho[] {
  const k = termoDaBusca(q)
  if (!k) return []
  const t = normalizaIgual(texto)
  const out: Trecho[] = []
  let i = t.indexOf(k)
  while (i >= 0) {
    out.push([i, i + k.length])
    i = t.indexOf(k, i + k.length)
  }
  return out
}

export function partesDoTexto(texto: string, q: string): { t: string; m: boolean; ini: number }[] {
  const out: { t: string; m: boolean; ini: number }[] = []
  let p = 0
  for (const [a, b] of trechosAchados(texto, q)) {
    if (a > p) out.push({ t: texto.slice(p, a), m: false, ini: p })
    out.push({ t: texto.slice(a, b), m: true, ini: a })
    p = b
  }
  if (p < texto.length) out.push({ t: texto.slice(p), m: false, ini: p })
  return out
}

export function procuraNasSecoes(secoes: readonly SecaoBuscavel[], q: string, max = 3): Achado[] {
  if (!termoDaBusca(q)) return []
  const out: Achado[] = []
  for (const s of secoes) {
    const rotulo = trechosAchados(s.rotulo, q).length > 0
    const termos = [...new Set(s.termos.filter((t) => trechosAchados(t, q).length > 0))].slice(0, max)
    if (rotulo || termos.length) out.push({ id: s.id, rotulo, termos })
  }
  return out
}
