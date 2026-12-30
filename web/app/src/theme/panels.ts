/* ---------- PAINEIS QUE SE ENCAIXAM SEM DEIXAR BURACO ---------- */

export type Encaixe = { i: number; colunas: number; linhas: number; sobra: number }

type Fila = { custo: number; paineis: Encaixe[] }

function fila(quantos: readonly number[], quais: number[], cabem: number): Fila | null {
  let melhor: Fila | null = null
  const maior = Math.max(...quais.map((i) => quantos[i] ?? 0))
  for (let linhas = 1; linhas <= maior; linhas++) {
    const paineis = quais.map((i) => {
      const n = quantos[i] ?? 0
      const colunas = Math.ceil(n / linhas)
      return { i, colunas, linhas, sobra: colunas * linhas - n }
    })
    const largura = paineis.reduce((s, p) => s + p.colunas, 0)
    if (largura > cabem) continue
    const custo =
      paineis.reduce((s, p) => s + p.sobra * 3 + (p.sobra >= p.colunas ? 50 : 0), 0) + linhas * (cabem - largura) * 2
    if (!melhor || custo < melhor.custo) melhor = { custo, paineis }
  }
  return melhor
}

export function encaixa(quantos: readonly number[], cabem: number): Encaixe[][] {
  const largura = Math.max(1, cabem)
  const feitos = new Map<number, { custo: number; filas: Encaixe[][] }>()
  const resolve = (falta: number): { custo: number; filas: Encaixe[][] } => {
    if (!falta) return { custo: 0, filas: [] }
    const pronto = feitos.get(falta)
    if (pronto) return pronto
    const primeiro = falta & -falta
    const resto = falta ^ primeiro
    let melhor = { custo: Infinity, filas: [] as Encaixe[][] }
    for (let com = resto; ; com = (com - 1) & resto) {
      const quais = quantos.map((_, i) => i).filter((i) => (primeiro | com) & (1 << i))
      const f = fila(quantos, quais, largura)
      if (f) {
        const depois = resolve(resto ^ com)
        const custo = f.custo + depois.custo
        if (custo < melhor.custo) melhor = { custo, filas: [f.paineis, ...depois.filas] }
      }
      if (!com) break
    }
    feitos.set(falta, melhor)
    return melhor
  }
  return resolve((1 << quantos.length) - 1).filas
}
