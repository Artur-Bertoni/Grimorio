type Caminho = readonly (string | number)[]

export function caminho(texto: string): (string | number)[] {
  return texto
    .split('.')
    .filter(Boolean)
    .map((p) => (/^\d+$/.test(p) ? Number(p) : p))
}

export function ler(obj: unknown, c: Caminho): unknown {
  let atual = obj
  for (const p of c) {
    if (atual === null || typeof atual !== 'object') return undefined
    atual = (atual as Record<string | number, unknown>)[p]
  }
  return atual
}

function copia(x: unknown, proximo: string | number): Record<string | number, unknown> | unknown[] {
  if (Array.isArray(x)) return [...(x as unknown[])]
  if (x && typeof x === 'object') return { ...(x as Record<string, unknown>) }
  return typeof proximo === 'number' ? [] : {}
}

export function grava<T>(obj: T, c: Caminho, valor: unknown): T {
  if (!c.length) return valor as T
  const [p, ...resto] = c as [string | number, ...(string | number)[]]
  const base = copia(obj, p) as Record<string | number, unknown>
  base[p] = grava(base[p], resto, valor)
  return base as T
}

export function mudaEm<T, V>(obj: T, c: Caminho, fn: (atual: V) => V): T {
  return grava(obj, c, fn(ler(obj, c) as V))
}

export function moverNaLista<T>(lista: readonly T[], de: number, para: number): T[] {
  const nova = [...lista]
  if (de === para || de < 0 || de >= nova.length) return nova
  const [item] = nova.splice(de, 1)
  nova.splice(Math.max(0, Math.min(para, nova.length)), 0, item as T)
  return nova
}

let contador = 0

export function uid(prefixo = 'x'): string {
  contador += 1
  return prefixo + Date.now().toString(36) + contador.toString(36) + Math.floor(Math.random() * 1296).toString(36)
}
