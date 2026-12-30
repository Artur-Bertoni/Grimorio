import { vocabAgora } from '@/shared/state/state'

/* ---------- TIPOS ---------- */

export const U = 70
export const TINTA = 0.14

export type Lado = 'n' | 's' | 'o' | 'l'
export type Casa = [number, number]
export type Area = [number, number, number, number]
export type Ret = { x: number; y: number; w: number; h: number }
export type Sala = Ret & { id: number; tipo?: string }
type OpcZona = { borda?: string; est?: string; grupo?: string }
export type OpcObj = { bloq?: string; forma?: 'ret' | 'circ'; folga?: number; s?: number; cor?: string; rot?: number }
export type Obj = Ret & { t: string; o: OpcObj }
type Bloco = Ret & { k: string; forma: string }
type TokenMolde = { nome: string; x: number; y: number; npc: boolean; tam: number }
type MarcaMolde = { rotulo: string; x: number; y: number; cor: string; vis: boolean }
type Trecho = { k: string; est: string }
export type Aresta = Trecho & { a: Casa; b: Casa }

export type ElementoMolde = {
  tipo: 'PAREDE' | 'DESENHO' | 'TOKEN'
  visivel?: boolean
  camada?: string
  dados: Record<string, unknown>
}

/* ---------- SORTEIO ---------- */

export type Sorteio = {
  f: () => number
  int: (x: number, y: number) => number
  pick: <V>(l: readonly V[]) => V | undefined
  um: <V>(l: readonly [V, ...V[]]) => V
  chance: (p: number) => boolean
  entre: (x: number, y: number) => number
  mistura: <V>(l: readonly V[]) => V[]
}

export function sorteio(semente: number): Sorteio {
  let a = semente >>> 0 || 1
  const f = (): number => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pick = <V>(l: readonly V[]): V | undefined => l[Math.floor(f() * l.length)]
  return {
    f,
    int: (x, y) => x + Math.floor(f() * (y - x + 1)),
    pick,
    um: <V>(l: readonly [V, ...V[]]): V => pick(l) ?? l[0],
    chance: (p) => f() < p,
    entre: (x, y) => x + f() * (y - x),
    mistura: <V>(l: readonly V[]): V[] => {
      const c = [...l]
      for (let i = c.length - 1; i > 0; i--) {
        const j = Math.floor(f() * (i + 1))
        const t = c[i] as V
        c[i] = c[j] as V
        c[j] = t
      }
      return c
    },
  }
}

export function hash(x: number, y: number, s: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

export function sementeNova(): number {
  const v = new Uint32Array(1)
  crypto.getRandomValues(v)
  return ((v[0] ?? 0) % 2147483646) + 1
}

export function ciclo<V>(l: readonly [V, ...V[]], i: number): V {
  return l[i % l.length] ?? l[0]
}

/* ---------- PLANTA ---------- */

export class Grade<V> {
  private readonly d: V[]

  constructor(
    readonly cols: number,
    readonly rows: number,
    private readonly fora: V,
  ) {
    this.d = Array.from({ length: cols * rows }, () => fora)
  }

  dentro(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows
  }

  get(x: number, y: number): V {
    return this.dentro(x, y) ? (this.d[y * this.cols + x] as V) : this.fora
  }

  set(x: number, y: number, v: V): void {
    if (this.dentro(x, y)) this.d[y * this.cols + x] = v
  }

  espelha(): void {
    for (let y = 0; y < this.rows; y++) {
      const l = this.d.slice(y * this.cols, (y + 1) * this.cols).reverse()
      this.d.splice(y * this.cols, this.cols, ...l)
    }
  }
}

export type Planta = {
  cols: number
  rows: number
  r: Sorteio
  chao: string
  parede: string
  zona: Grade<number>
  mat: Grade<string>
  ocup: Grade<boolean>
  mob: Grade<boolean>
  portas: Map<string, string>
  zonas: Map<number, OpcZona>
  prox: number
  objs: Obj[]
  blocos: Bloco[]
  tokens: TokenMolde[]
  marcas: MarcaMolde[]
  semente: number
}

export function planta(cols: number, rows: number, chao: string, r: Sorteio): Planta {
  return {
    cols,
    rows,
    r,
    chao,
    parede: 'pedra',
    zona: new Grade(cols, rows, -1),
    mat: new Grade(cols, rows, chao),
    ocup: new Grade(cols, rows, false),
    mob: new Grade(cols, rows, false),
    portas: new Map(),
    zonas: new Map(),
    prox: 1,
    objs: [],
    blocos: [],
    tokens: [],
    marcas: [],
    semente: 1,
  }
}

export function dentro(p: Planta, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < p.cols && y < p.rows
}

export function cada(p: Planta, x: number, y: number, w: number, h: number, fn: (i: number, j: number) => void): void {
  for (let j = Math.max(0, y); j < Math.min(p.rows, y + h); j++) {
    for (let i = Math.max(0, x); i < Math.min(p.cols, x + w); i++) fn(i, j)
  }
}

export function poeChao(p: Planta, x: number, y: number, w: number, h: number, mat: string): void {
  cada(p, x, y, w, h, (i, j) => p.mat.set(i, j, mat))
}

export function rochaEm(p: Planta, x: number, y: number, w: number, h: number, mat: string): void {
  cada(p, x, y, w, h, (i, j) => {
    p.zona.set(i, j, 0)
    p.mat.set(i, j, mat)
  })
}

export function novaZona(p: Planta, opc: OpcZona = {}): number {
  const id = p.prox++
  p.zonas.set(id, opc)
  return id
}

export function sala(p: Planta, x: number, y: number, w: number, h: number, mat: string, opc?: OpcZona): Sala {
  const id = novaZona(p, opc)
  cada(p, x, y, w, h, (i, j) => {
    p.zona.set(i, j, id)
    p.mat.set(i, j, mat)
    p.ocup.set(i, j, true)
  })
  return { id, x, y, w, h }
}

export function livre(p: Planta, x: number, y: number, w: number, h: number, m = 0): boolean {
  if (x < 0 || y < 0 || x + w > p.cols || y + h > p.rows) return false
  let ok = true
  cada(p, x - m, y - m, w + 2 * m, h + 2 * m, (i, j) => {
    if (p.ocup.get(i, j)) ok = false
  })
  return ok
}

export function ocupa(p: Planta, x: number, y: number, w: number, h: number): void {
  cada(p, x, y, w, h, (i, j) => p.ocup.set(i, j, true))
}

export function centro(s: Ret): Casa {
  return [s.x + Math.floor(s.w / 2), s.y + Math.floor(s.h / 2)]
}

/* ---------- PORTAS, JANELAS E ABERTURAS ---------- */

function chave(x: number, y: number, lado: Lado): string {
  if (lado === 'n') return 'h:' + x + ':' + y
  if (lado === 's') return 'h:' + x + ':' + (y + 1)
  if (lado === 'o') return 'v:' + x + ':' + y
  return 'v:' + (x + 1) + ':' + y
}

function lePorta(k: string): [string, number, number] {
  const [t, x, y] = k.split(':')
  return [t ?? 'h', Number(x), Number(y)]
}

function casaDaBorda(s: Ret, lado: Lado, i: number): Casa {
  if (lado === 'n') return [s.x + i, s.y]
  if (lado === 's') return [s.x + i, s.y + s.h - 1]
  if (lado === 'o') return [s.x, s.y + i]
  return [s.x + s.w - 1, s.y + i]
}

function deitado(lado: Lado): boolean {
  return lado === 'o' || lado === 'l'
}

export function porta(p: Planta, x: number, y: number, lado: Lado, kind = 'porta'): void {
  p.portas.set(chave(x, y, lado), kind)
}

export function portaSala(p: Planta, s: Ret, lado: Lado, pos?: number | null, kind?: string): void {
  const q = pos ?? Math.floor((deitado(lado) ? s.h : s.w) / 2)
  const [x, y] = casaDaBorda(s, lado, q)
  porta(p, x, y, lado, kind)
}

export function portaEntre(p: Planta, a: Casa, b: Casa, kind: string): void {
  if (b[0] === a[0] + 1) p.portas.set('v:' + b[0] + ':' + a[1], kind)
  else if (b[0] === a[0] - 1) p.portas.set('v:' + a[0] + ':' + a[1], kind)
  else if (b[1] === a[1] + 1) p.portas.set('h:' + a[0] + ':' + b[1], kind)
  else if (b[1] === a[1] - 1) p.portas.set('h:' + a[0] + ':' + a[1], kind)
}

export function janelas(p: Planta, s: Ret, lado: Lado, passo: number): void {
  const n = deitado(lado) ? s.h : s.w
  for (let i = 1 + p.r.int(0, 1); i < n - 1; i += passo) {
    const [x, y] = casaDaBorda(s, lado, i)
    const k = chave(x, y, lado)
    if (!p.portas.has(k)) p.portas.set(k, 'janela')
  }
}

export function reservaPortas(p: Planta): void {
  for (const k of p.portas.keys()) {
    const [t, x, y] = lePorta(k)
    if (t === 'h') p.mob.set(x, y - 1, true)
    else p.mob.set(x - 1, y, true)
    p.mob.set(x, y, true)
  }
}

function caminhoL(A: Casa, B: Casa, hPrimeiro: boolean): Casa[] {
  let [x, y] = A
  const pts: Casa[] = [[x, y]]
  const anda = (eixo: 'x' | 'y') => {
    if (eixo === 'x') {
      while (x !== B[0]) {
        x += Math.sign(B[0] - x)
        pts.push([x, y])
      }
    } else {
      while (y !== B[1]) {
        y += Math.sign(B[1] - y)
        pts.push([x, y])
      }
    }
  }
  if (hPrimeiro) {
    anda('x')
    anda('y')
  } else {
    anda('y')
    anda('x')
  }
  return pts
}

function cava(p: Planta, c: Casa, larg: number, zona: number, mat: string): void {
  cada(p, c[0], c[1], larg, larg, (cx, cy) => {
    if (p.zona.get(cx, cy) <= 0) {
      p.zona.set(cx, cy, zona)
      p.mat.set(cx, cy, mat)
      p.ocup.set(cx, cy, true)
    }
  })
}

function portaNaPassagem(p: Planta, c2: Casa, n2: Casa, zona: number, kindPorta: () => string): void {
  if (!dentro(p, c2[0], c2[1]) || !dentro(p, n2[0], n2[1])) return
  const zc = p.zona.get(c2[0], c2[1])
  const zn = p.zona.get(n2[0], n2[1])
  const entra = zc === zona && zn > 0 && zn !== zona
  const sai = zn === zona && zc > 0 && zc !== zona
  if (entra || sai) portaEntre(p, c2, n2, kindPorta())
}

export function corredor(
  p: Planta,
  a: Ret,
  b: Ret,
  zona: number,
  mat: string,
  larg: number,
  kindPorta: () => string,
): void {
  const pts = caminhoL(centro(a), centro(b), p.r.chance(0.5))
  for (const c of pts) cava(p, c, larg, zona, mat)
  for (let k = 1; k < pts.length; k++) {
    const c = pts[k - 1] as Casa
    const n = pts[k] as Casa
    const horiz = n[1] === c[1]
    for (let q = 0; q < larg; q++) {
      const de: Casa = horiz ? [c[0], c[1] + q] : [c[0] + q, c[1]]
      const para: Casa = horiz ? [n[0], n[1] + q] : [n[0] + q, n[1]]
      portaNaPassagem(p, de, para, zona, kindPorta)
    }
  }
}

/* ---------- MOVEIS, OBSTACULOS, TOKENS E MARCACOES ---------- */

export function obj(p: Planta, t: string, x: number, y: number, w: number, h: number, o: OpcObj = {}): void {
  p.objs.push({ t, x, y, w, h, o })
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  cada(p, x0, y0, Math.ceil(x + w) - x0, Math.ceil(y + h) - y0, (i, j) => p.mob.set(i, j, true))
  if (o.bloq) {
    const f = o.folga ?? 0.12
    p.blocos.push({ k: o.bloq, forma: o.forma ?? 'ret', x: x + f, y: y + f, w: w - 2 * f, h: h - 2 * f })
  }
}

export function mobLivre(p: Planta, x: number, y: number, w: number, h: number): boolean {
  if (x < 0 || y < 0 || x + w > p.cols || y + h > p.rows) return false
  let ok = true
  cada(p, x, y, w, h, (i, j) => {
    if (p.mob.get(i, j) || p.zona.get(i, j) === 0) ok = false
  })
  return ok
}

function posEncosta(p: Planta, s: Ret, w: number, h: number): Area {
  const lado = p.r.um<Lado>(['n', 's', 'o', 'l'])
  const ww = deitado(lado) ? h : w
  const hh = deitado(lado) ? w : h
  let x = s.x + p.r.int(0, Math.max(0, s.w - ww))
  let y = s.y + p.r.int(0, Math.max(0, s.h - hh))
  if (lado === 'o') x = s.x
  else if (lado === 'l') x = s.x + s.w - ww
  else if (lado === 'n') y = s.y
  else y = s.y + s.h - hh
  return [x, y, ww, hh]
}

type Mobilia = (p: Planta, s: Ret, t: string, w: number, h: number, o?: OpcObj) => boolean

export const encosta: Mobilia = (p, s, t, w, h, o) => {
  for (let k = 0; k < 40; k++) {
    const [x, y, ww, hh] = posEncosta(p, s, w, h)
    if (mobLivre(p, x, y, ww, hh)) {
      obj(p, t, x, y, ww, hh, o)
      return true
    }
  }
  return false
}

export const noMeio: Mobilia = (p, s, t, w, h, o) => {
  for (let k = 0; k < 40; k++) {
    const x = s.x + 1 + p.r.int(0, Math.max(0, s.w - w - 2))
    const y = s.y + 1 + p.r.int(0, Math.max(0, s.h - h - 2))
    if (mobLivre(p, x, y, w, h)) {
      obj(p, t, x, y, w, h, o)
      return true
    }
  }
  return false
}

export function varios(p: Planta, s: Ret, t: string, n: number, fn: Mobilia): void {
  for (let i = 0; i < n; i++) fn(p, s, t, 1, 1, {})
}

export function marca(p: Planta, rotulo: string, x: number, y: number, cor = 'aviso', vis = false): void {
  p.marcas.push({ rotulo, x, y, cor, vis })
}

export function lugar(p: Planta, x: number, y: number, w: number, h: number, tam = 1): Casa | null {
  const cs: Casa[] = []
  cada(p, x, y, w - tam + 1, h - tam + 1, (i, j) => {
    if (mobLivre(p, i, j, tam, tam)) cs.push([i, j])
  })
  const e = p.r.pick(cs)
  if (!e) return null
  cada(p, e[0], e[1], tam, tam, (i, j) => p.mob.set(i, j, true))
  return e
}

export function poe(p: Planta, nome: string, area: Area, npc: boolean, tam = 1): Casa | null {
  const e = lugar(p, area[0], area[1], area[2], area[3], tam)
  if (e) p.tokens.push({ nome, x: e[0], y: e[1], npc, tam })
  return e
}

export function npcs(p: Planta, nome: string, n: number, x: number, y: number, w: number, h: number): void {
  for (let i = 1; i <= n; i++) poe(p, n > 1 ? nome + ' ' + i : nome, [x, y, w, h], true)
}

export function naSala(p: Planta, s: Ret, nome: string, n: number): void {
  npcs(p, nome, n, s.x, s.y, s.w, s.h)
}

export function pjs(p: Planta, x: number, y: number, w: number, h: number): void {
  const nome = vocabAgora().Vm('personagem')
  for (let i = 1; i <= 4; i++) poe(p, nome + ' ' + i, [x, y, w, h], false)
}

export function espelha(p: Planta): void {
  const C = p.cols
  p.zona.espelha()
  p.mat.espelha()
  p.ocup.espelha()
  p.mob.espelha()
  const np = new Map<string, string>()
  for (const [k, v] of p.portas) {
    const [t, x, y] = lePorta(k)
    np.set(t === 'h' ? 'h:' + (C - 1 - x) + ':' + y : 'v:' + (C - x) + ':' + y, v)
  }
  p.portas = np
  for (const o of p.objs) o.x = C - o.x - o.w
  for (const b of p.blocos) b.x = C - b.x - b.w
  for (const t of p.tokens) t.x = C - t.x - t.tam
  for (const m of p.marcas) m.x = C - m.x
}

/* ---------- DAS ZONAS PARA AS PAREDES ---------- */

function forte(A?: OpcZona, B?: OpcZona): OpcZona | undefined {
  if (A && A.borda !== 'janela') return A
  if (B && B.borda !== 'janela') return B
  return A ?? B
}

function aresta(p: Planta, za: number, zb: number, k: string): Trecho | null {
  const f = p.portas.get(k)
  const A = za > 0 ? p.zonas.get(za) : undefined
  const B = zb > 0 ? p.zonas.get(zb) : undefined
  const fo = forte(A, B)
  const est = fo?.est || p.parede
  if (f) return f === 'aberto' ? null : { k: f, est }
  if (za === zb || !fo) return null
  if (A?.grupo && A.grupo === B?.grupo) return null
  return { k: fo.borda || 'parede', est }
}

function correLinha(m: number, pega: (i: number) => Trecho | null, ponto: (i: number) => Casa, out: Aresta[]): void {
  let run: (Trecho & { i0: number }) | null = null
  for (let i = 0; i <= m; i++) {
    const a = i < m ? pega(i) : null
    if (run && (a?.k !== run.k || a.est !== run.est || run.k === 'porta')) {
      out.push({ k: run.k, est: run.est, a: ponto(run.i0), b: ponto(i) })
      run = null
    }
    if (a && !run) run = { k: a.k, est: a.est, i0: i }
  }
}

export function arestas(p: Planta): Aresta[] {
  const out: Aresta[] = []
  for (let y = 0; y <= p.rows; y++) {
    correLinha(
      p.cols,
      (x) => aresta(p, p.zona.get(x, y - 1), p.zona.get(x, y), 'h:' + x + ':' + y),
      (x) => [x, y],
      out,
    )
  }
  for (let x = 0; x <= p.cols; x++) {
    correLinha(
      p.rows,
      (y) => aresta(p, p.zona.get(x - 1, y), p.zona.get(x, y), 'v:' + x + ':' + y),
      (y) => [x, y],
      out,
    )
  }
  return out
}

function contorno(b: Bloco): Casa[] {
  if (b.forma === 'circ') {
    const cx = b.x + b.w / 2
    const cy = b.y + b.h / 2
    const pts: Casa[] = []
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * Math.PI * 2
      pts.push([cx + (Math.cos(t) * b.w) / 2, cy + (Math.sin(t) * b.h) / 2])
    }
    return pts
  }
  return [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x + b.w, b.y + b.h],
    [b.x, b.y + b.h],
    [b.x, b.y],
  ]
}

function arr(v: number): number {
  return Math.round(v * 10) / 10
}

export function elementos(p: Planta): ElementoMolde[] {
  const px = (q: Casa): Casa => [arr(q[0] * U), arr(q[1] * U)]
  const els: ElementoMolde[] = []
  for (const a of arestas(p)) els.push({ tipo: 'PAREDE', dados: { kind: a.k, aberta: false, pts: [px(a.a), px(a.b)] } })
  for (const b of p.blocos) els.push({ tipo: 'PAREDE', dados: { kind: b.k, aberta: false, pts: contorno(b).map(px) } })
  for (const m of p.marcas) {
    els.push({
      tipo: 'DESENHO',
      visivel: m.vis,
      dados: { forma: 'marca', pts: [px([m.x, m.y])], cor: m.cor, esp: 3, preench: 0, rotulo: m.rotulo },
    })
  }
  for (const t of p.tokens) {
    els.push({
      tipo: 'TOKEN',
      visivel: !t.npc,
      camada: t.npc ? 'npcs' : 'personagens',
      dados: { x: arr((t.x + t.tam / 2) * U), y: arr((t.y + t.tam / 2) * U), nome: t.nome, img: '', tam: t.tam },
    })
  }
  return els
}
