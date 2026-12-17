import { LADOS_3D } from './shapes'

export type Dado3D = { lados: number; valor: number; fora: boolean }

const MAX_DADOS = 10

export function dadosDaRolagem(formula: string, detalhe: string | null | undefined): Dado3D[] {
  if (!detalhe) return []
  const grupos = [...formula.toLowerCase().matchAll(/d(\d{1,4})/g)].map((m) => Number(m[1]))
  const listas = [...detalhe.matchAll(/\[([^\]]{0,400})\]/g)].map((m) => m[1] ?? '')
  if (!grupos.length || grupos.length !== listas.length) return []
  const dados: Dado3D[] = []
  grupos.forEach((lados, g) => {
    for (const item of (listas[g] ?? '').split(',')) {
      const t = item.trim()
      const fora = t.startsWith('(')
      const valor = Number(t.replaceAll(/[()]/g, ''))
      if (Number.isFinite(valor) && valor >= 1 && valor <= lados) dados.push({ lados, valor, fora })
    }
  })
  return dados.filter((d) => LADOS_3D.has(d.lados)).slice(0, MAX_DADOS)
}
