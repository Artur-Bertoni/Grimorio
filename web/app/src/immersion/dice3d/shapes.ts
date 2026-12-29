export type V3 = [number, number, number]

export type Poliedro = { vertices: V3[]; faces: number[][]; normais: V3[] }

const FI = (1 + Math.sqrt(5)) / 2

/* ---------- VETORES ---------- */

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const tam = (a: V3): number => Math.hypot(a[0], a[1], a[2])
const unit = (a: V3): V3 => {
  const t = tam(a) || 1
  return [a[0] / t, a[1] / t, a[2] / t]
}

export const vetor = { sub, dot, cruz, tam, unit }

/* ---------- VERTICES DE CADA DADO ---------- */

function d4(): V3[] {
  return [
    [1, 1, 1],
    [-1, -1, 1],
    [-1, 1, -1],
    [1, -1, -1],
  ]
}

function d6(): V3[] {
  const v: V3[] = []
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z])
  return v
}

function d8(): V3[] {
  return [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ]
}

function d10(): V3[] {
  const c36 = Math.cos(Math.PI / 5)
  const s36 = Math.sin(Math.PI / 5)
  const c72 = Math.cos((2 * Math.PI) / 5)
  const s72 = Math.sin((2 * Math.PI) / 5)
  const k = -s72 * c36 + (c72 - 1) * s36
  const z = (s72 + k) / (k - s72)
  const v: V3[] = [
    [0, 1, 0],
    [0, -1, 0],
  ]
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    v.push([Math.cos(a), i % 2 === 0 ? z : -z, Math.sin(a)])
  }
  return v
}

function d12(): V3[] {
  const v: V3[] = []
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z])
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      v.push([0, a / FI, b * FI], [a / FI, b * FI, 0], [a * FI, 0, b / FI])
    }
  return v
}

function d20(): V3[] {
  const v: V3[] = []
  for (const a of [-1, 1]) for (const b of [-1, 1]) v.push([0, a, b * FI], [a, b * FI, 0], [a * FI, 0, b])
  return v
}

const VERTICES: Record<number, () => V3[]> = { 4: d4, 6: d6, 8: d8, 10: d10, 12: d12, 20: d20 }

export const LADOS_3D = new Set([2, ...Object.keys(VERTICES).map(Number)])

/* ---------- FACES PELO FECHO CONVEXO ---------- */

function ordena(vs: V3[], ids: number[], n: V3): number[] {
  const c = centro(ids.map((i) => vs[i]!))
  const u = unit(sub(vs[ids[0]!]!, c))
  const w = cruz(n, u)
  return [...ids].sort((a, b) => {
    const pa = sub(vs[a]!, c)
    const pb = sub(vs[b]!, c)
    return Math.atan2(dot(pa, w), dot(pa, u)) - Math.atan2(dot(pb, w), dot(pb, u))
  })
}

export function centro(ps: V3[]): V3 {
  const s: V3 = [0, 0, 0]
  for (const p of ps) {
    s[0] += p[0]
    s[1] += p[1]
    s[2] += p[2]
  }
  return [s[0] / ps.length, s[1] / ps.length, s[2] / ps.length]
}

function faceNoPlano(vs: V3[], i: number, j: number, k: number, vistas: Set<string>): { ids: number[]; n: V3 } | null {
  let n = unit(cruz(sub(vs[j]!, vs[i]!), sub(vs[k]!, vs[i]!)))
  let d = dot(n, vs[i]!)
  if (d < 0) {
    n = [-n[0], -n[1], -n[2]]
    d = -d
  }
  if (d < 1e-6) return null
  const ids: number[] = []
  for (let m = 0; m < vs.length; m++) {
    const e = dot(n, vs[m]!) - d
    if (e > 1e-4) return null
    if (e > -1e-4) ids.push(m)
  }
  const chave = ids.join(',')
  if (vistas.has(chave)) return null
  vistas.add(chave)
  return { ids, n }
}

function poliedro(bruto: V3[]): Poliedro {
  const r = Math.max(...bruto.map(tam))
  const vs = bruto.map((p) => [p[0] / r, p[1] / r, p[2] / r] as V3)
  const faces: number[][] = []
  const normais: V3[] = []
  const vistas = new Set<string>()
  for (let i = 0; i < vs.length; i++)
    for (let j = i + 1; j < vs.length; j++)
      for (let k = j + 1; k < vs.length; k++) {
        const f = faceNoPlano(vs, i, j, k, vistas)
        if (!f) continue
        faces.push(ordena(vs, f.ids, f.n))
        normais.push(f.n)
      }
  return { vertices: vs, faces, normais }
}

const cache = new Map<number, Poliedro>()

export function formaDo(lados: number): Poliedro | null {
  const fab = VERTICES[lados]
  if (!fab) return null
  let p = cache.get(lados)
  if (!p) {
    p = poliedro(fab())
    cache.set(lados, p)
  }
  return p
}
