type Mapa = Map<unknown, unknown>

function poe(alvo: object, nome: string, valor: unknown): void {
  if (nome in alvo) return
  Object.defineProperty(alvo, nome, { value: valor, writable: true, configurable: true })
}

/* ---------- MAP E WEAKMAP ---------- */

for (const C of [Map, WeakMap]) {
  poe(C.prototype, 'getOrInsert', function (this: Mapa, k: unknown, v: unknown) {
    if (!this.has(k)) this.set(k, v)
    return this.get(k)
  })
  poe(C.prototype, 'getOrInsertComputed', function (this: Mapa, k: unknown, f: (k: unknown) => unknown) {
    if (!this.has(k)) this.set(k, f(k))
    return this.get(k)
  })
}

/* ---------- PROMISE ---------- */

poe(Promise, 'try', (f: (...a: unknown[]) => unknown, ...a: unknown[]) => {
  try {
    return Promise.resolve(f(...a))
  } catch (e) {
    return Promise.reject(e as Error)
  }
})
poe(Promise, 'withResolvers', () => {
  let resolve: (v: unknown) => void = () => undefined
  let reject: (e: unknown) => void = () => undefined
  const promise = new Promise((ok, erro) => {
    resolve = ok
    reject = erro
  })
  return { promise, resolve, reject }
})

/* ---------- URL, MATH E BASE64 ---------- */

poe(URL, 'parse', (u: string, base?: string) => {
  try {
    return new URL(u, base)
  } catch {
    return null
  }
})
poe(Math, 'sumPrecise', (xs: Iterable<number>) => {
  let s = 0
  for (const x of xs) s += x
  return s
})
poe(Uint8Array, 'fromBase64', (s: string) => Uint8Array.from(atob(s), (c) => c.codePointAt(0) ?? 0))
poe(Uint8Array.prototype, 'toBase64', function (this: Uint8Array) {
  let s = ''
  for (let i = 0; i < this.length; i += 0x8000) s += String.fromCodePoint(...this.subarray(i, i + 0x8000))
  return btoa(s)
})

export {}
