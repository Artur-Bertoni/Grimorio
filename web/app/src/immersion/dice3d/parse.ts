import { LADOS_3D } from './shapes'

export type Casa = 'dezena' | 'unidade'

export type Dado3D = {
  lados: number
  valor: number
  fora: boolean
  casa?: Casa
  de?: { lados: number; valor: number }
}

const MAX_DADOS = 10

function percentil(valor: number, fora: boolean): Dado3D[] {
  const de = { lados: 100, valor }
  const dezena = Math.floor(valor / 10) % 10
  const unidade = valor % 10
  return [
    { lados: 10, valor: dezena || 10, fora, casa: 'dezena', de },
    { lados: 10, valor: unidade || 10, fora, casa: 'unidade', de },
  ]
}

function doGrupo(lados: number, lista: string): Dado3D[] {
  const dados: Dado3D[] = []
  for (const item of lista.split(',')) {
    const t = item.trim()
    const fora = t.startsWith('(')
    const valor = Number(t.replaceAll(/[()]/g, ''))
    if (!Number.isFinite(valor) || valor < 1 || valor > lados) continue
    if (lados === 100) dados.push(...percentil(valor, fora))
    else dados.push({ lados, valor, fora })
  }
  return dados
}

export function dadosDaRolagem(formula: string, detalhe: string | null | undefined): Dado3D[] {
  if (!detalhe) return []
  const grupos = [...formula.toLowerCase().matchAll(/d(\d{1,4})/g)].map((m) => Number(m[1]))
  const listas = [...detalhe.matchAll(/\[([^\]]{0,400})\]/g)].map((m) => m[1] ?? '')
  if (!grupos.length || grupos.length !== listas.length) return []
  const dados = grupos.flatMap((lados, g) => doGrupo(lados, listas[g] ?? ''))
  return dados.filter((d) => LADOS_3D.has(d.lados)).slice(0, MAX_DADOS)
}

export function rotuloDaCasa(casa: Casa | undefined, n: number): string {
  if (casa === 'dezena') return String((n % 10) * 10).padStart(2, '0')
  if (casa === 'unidade') return String(n % 10)
  return String(n)
}

export function valorReal(d: Dado3D): { lados: number; valor: number } {
  return d.de ?? { lados: d.lados, valor: d.valor }
}
