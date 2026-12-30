import { gravarLocal, lerLocal } from '@/shared/state/store'
import { peleDe } from './skin'
import { foraDeEpoca, hojeUtc, temporadaDe } from './seasons'
import { TEMAS } from './themes'

/* ---------- TEMA SORTEADO A CADA ENTRADA ---------- */

type Proximo = { tema: string; pele: string; ate?: string }
export type Sorteio = { de: string[]; vistos: string[]; prox: Proximo | null; tudo?: boolean }

export const CHAVE_DO_SORTEIO = 'grim_sorteio'

export function sorteiaTema(
  todos: readonly string[],
  vistos: readonly string[],
  atual: string,
  acaso: () => number = Math.random,
): { tema: string; vistos: string[] } {
  const novos = todos.filter((x) => x !== atual && !vistos.includes(x))
  const outros = todos.filter((x) => x !== atual)
  const lista = novos.length ? novos : outros.length ? outros : [...todos]
  const tema = lista[Math.min(lista.length - 1, Math.floor(acaso() * lista.length))] ?? atual
  return { tema, vistos: novos.length ? [...vistos] : [] }
}

const soTextos = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!TEMAS[x]) : []

export function sorteioAtual(): Sorteio | null {
  try {
    const v = JSON.parse(lerLocal(CHAVE_DO_SORTEIO) || 'null') as Partial<Sorteio> | null
    if (!v || typeof v !== 'object') return null
    const p = v.prox
    return {
      de: soTextos(v.de),
      vistos: soTextos(v.vistos),
      prox: p && typeof p.tema === 'string' && TEMAS[p.tema] ? p : null,
      tudo: v.tudo === true,
    }
  } catch {
    return null
  }
}

const diaDe = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

function prazoDe(tema: string): string | undefined {
  const festa = TEMAS[tema]?.festa
  return festa ? diaDe(temporadaDe(festa).ate) : undefined
}

export function temasDoSorteio(de: readonly string[], tudo: boolean): string[] {
  const abertos = Object.keys(TEMAS).filter((k) => tudo || !foraDeEpoca(k))
  const escolhidos = abertos.filter((k) => de.includes(k))
  return escolhidos.length ? escolhidos : abertos
}

export function preparaSorteio(deNovo = false): void {
  const s = sorteioAtual()
  const venceu = !!s?.prox?.ate && s.prox.ate < diaDe(hojeUtc())
  if (!s || (s.prox && !deNovo && !venceu)) return
  const todos = temasDoSorteio(s.de, !!s.tudo)
  const atual = lerLocal('grim_tema')
  const vistos = s.vistos.includes(atual) || !atual ? s.vistos : [...s.vistos, atual]
  const r = sorteiaTema(todos, vistos, atual)
  gravarLocal(
    CHAVE_DO_SORTEIO,
    JSON.stringify({
      de: s.de,
      vistos: r.vistos,
      tudo: s.tudo,
      prox: { tema: r.tema, pele: peleDe(r.tema), ate: s.tudo ? undefined : prazoDe(r.tema) },
    }),
  )
}

export function ligaSorteio(de: string[] | null, tudo = false): void {
  if (de === null) {
    gravarLocal(CHAVE_DO_SORTEIO, '')
    return
  }
  gravarLocal(CHAVE_DO_SORTEIO, JSON.stringify({ de, vistos: sorteioAtual()?.vistos ?? [], prox: null, tudo }))
  preparaSorteio()
}
