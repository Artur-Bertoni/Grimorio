import { localeAgora } from '@/shared/i18n/i18n'
import { norm } from './text'

/* ---------- TIPOS ---------- */

export type GrupoComando = 'acao' | 'tela'

export type ContextoComando = { cid: number | null; mestre: boolean; admin: boolean }

export type Comando = {
  id: string
  rotulo: string
  grupo: GrupoComando
  termos?: readonly string[]
  dica?: string
  peso?: number
  sugerido?: boolean
  faz: () => void
}

export type FonteDeComandos = (ctx: ContextoComando, q: string) => Comando[]

/* ---------- REGISTRO ---------- */

const fontes = new Set<FonteDeComandos>()

export function registraComandos(fonte: FonteDeComandos): () => void {
  fontes.add(fonte)
  return () => {
    fontes.delete(fonte)
  }
}

export function comandosDe(ctx: ContextoComando, q = ''): Comando[] {
  const vistos = new Set<string>()
  const lista: Comando[] = []
  for (const fonte of fontes) {
    for (const c of fonte(ctx, q)) {
      if (vistos.has(c.id)) continue
      vistos.add(c.id)
      lista.push(c)
    }
  }
  return lista
}

/* ---------- FILTRO ---------- */

const MIUDAS: ReadonlySet<string> = new Set([
  'a',
  'o',
  'as',
  'os',
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'em',
  'na',
  'no',
  'um',
  'uma',
  'para',
  'pra',
  'the',
  'an',
  'of',
  'to',
  'in',
  'on',
  'for',
  'and',
  'el',
  'la',
  'los',
  'las',
  'del',
  'en',
  'y',
  'un',
  'una',
])

function palavras(s: string): string[] {
  return norm(s)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

function pedacosDa(q: string): string[] {
  const todos = palavras(q)
  const fortes = todos.filter((w) => !MIUDAS.has(w))
  return fortes.length ? fortes : todos
}

export function notaDoComando(c: Pick<Comando, 'rotulo' | 'termos'>, q: string): number {
  const nq = norm(q).trim()
  const pedacos = pedacosDa(q)
  if (!nq || !pedacos.length) return 0
  const rot = norm(c.rotulo)
  if (rot.startsWith(nq)) return 100
  const doRotulo = palavras(c.rotulo)
  const dosTermos = (c.termos ?? []).flatMap(palavras)
  let soma = 0
  for (const p of pedacos) {
    if (doRotulo.some((w) => w.startsWith(p))) soma += 3
    else if (dosTermos.some((w) => w.startsWith(p))) soma += 2
    else if (p.length >= 3 && (rot.includes(p) || dosTermos.some((w) => w.includes(p)))) soma += 1
    else return 0
  }
  return 10 + Math.round((soma * 10) / pedacos.length)
}

const ORDEM_DO_GRUPO: Record<GrupoComando, number> = { acao: 0, tela: 1 }

function compara(a: { c: Comando; n: number }, b: { c: Comando; n: number }): number {
  return (
    b.n - a.n ||
    ORDEM_DO_GRUPO[a.c.grupo] - ORDEM_DO_GRUPO[b.c.grupo] ||
    (b.c.peso ?? 0) - (a.c.peso ?? 0) ||
    a.c.rotulo.length - b.c.rotulo.length ||
    a.c.rotulo.localeCompare(b.c.rotulo, localeAgora())
  )
}

export function filtraComandos(lista: readonly Comando[], q: string, max = 8): Comando[] {
  const vazia = !norm(q).trim()
  const notas = lista.map((c) => ({ c, n: vazia ? Number(!!c.sugerido) : notaDoComando(c, q) })).filter((x) => x.n > 0)
  return notas
    .sort(compara)
    .slice(0, max)
    .map((x) => x.c)
}

/* ---------- ROLAGEM ESCRITA ---------- */

const FORMULA = /^\d{0,3}d\d{1,3}(?:[kd][hl]?\d{1,3})?(?:[+-](?:\d{0,3}d\d{1,3}|\d{1,4}))*$/

export function formulaDaBusca(q: string): string | null {
  const f = q.toLowerCase().replaceAll(/\s+/g, '')
  return FORMULA.test(f) ? f : null
}
