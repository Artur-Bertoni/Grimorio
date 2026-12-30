export type SessaoDaEvidencia = { id: string; n: number }

type SessaoCurta = { id: string; numero?: number; status?: string }

type ComSessao = { ses?: SessaoDaEvidencia }

export type GrupoDeEvidencias<T> = { n: number | null; id: string; itens: T[] }

function curta(s: SessaoCurta, i: number): SessaoDaEvidencia {
  return { id: s.id, n: Number(s.numero) || i + 1 }
}

export function sessaoVigente(sessoes: readonly SessaoCurta[], aberta = ''): SessaoDaEvidencia | null {
  const l = sessoes.map(curta)
  const i = sessoes.findIndex((s) => s.id === aberta)
  if (i >= 0) return l[i] ?? null
  const proxima = sessoes.findIndex((s) => s.status !== 'encerrada')
  return (proxima >= 0 ? l[proxima] : l.at(-1)) ?? null
}

export function porSessao<T extends ComSessao>(lista: readonly T[]): GrupoDeEvidencias<T>[] {
  const grupos = new Map<string, GrupoDeEvidencias<T>>()
  for (const x of lista) {
    const id = x.ses?.id ?? ''
    const g = grupos.get(id) ?? { id, n: x.ses?.n ?? null, itens: [] }
    g.itens.push(x)
    grupos.set(id, g)
  }
  return [...grupos.values()].sort((a, b) => (b.n ?? -1) - (a.n ?? -1))
}
