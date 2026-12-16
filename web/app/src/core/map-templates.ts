import { vocabAgora } from './state'

/* ---------- TIPOS ---------- */

const U = 70
const TINTA = 0.14

export const CASA_MOLDE = U

type Lado = 'n' | 's' | 'o' | 'l'
type Casa = [number, number]
type Area = [number, number, number, number]
type Ret = { x: number; y: number; w: number; h: number }
type Sala = Ret & { id: number; tipo?: string }
type OpcZona = { borda?: string; est?: string; grupo?: string }
type OpcObj = { bloq?: string; forma?: 'ret' | 'circ'; folga?: number; s?: number; cor?: string; rot?: number }
type Obj = Ret & { t: string; o: OpcObj }
type Bloco = Ret & { k: string; forma: string }
type TokenMolde = { nome: string; x: number; y: number; npc: boolean; tam: number }
type MarcaMolde = { rotulo: string; x: number; y: number; cor: string; vis: boolean }
type Trecho = { k: string; est: string }
type Aresta = Trecho & { a: Casa; b: Casa }

export type ElementoMolde = { tipo: 'PAREDE' | 'DESENHO' | 'TOKEN'; visivel?: boolean; camada?: string; dados: Record<string, unknown> }

/* ---------- SORTEIO ---------- */

type Sorteio = {
  f: () => number
  int: (x: number, y: number) => number
  pick: <V>(l: readonly V[]) => V | undefined
  um: <V>(l: readonly [V, ...V[]]) => V
  chance: (p: number) => boolean
  entre: (x: number, y: number) => number
  mistura: <V>(l: readonly V[]) => V[]
}

function sorteio(semente: number): Sorteio {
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

function hash(x: number, y: number, s: number): number {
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

function ciclo<V>(l: readonly [V, ...V[]], i: number): V {
  return l[i % l.length] ?? l[0]
}

/* ---------- PLANTA ---------- */

class Grade<V> {
  private readonly d: V[]

  constructor(readonly cols: number, readonly rows: number, private readonly fora: V) {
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

function planta(cols: number, rows: number, chao: string, r: Sorteio): Planta {
  return {
    cols, rows, r, chao, parede: 'pedra',
    zona: new Grade(cols, rows, -1), mat: new Grade(cols, rows, chao), ocup: new Grade(cols, rows, false), mob: new Grade(cols, rows, false),
    portas: new Map(), zonas: new Map(), prox: 1, objs: [], blocos: [], tokens: [], marcas: [], semente: 1,
  }
}

function dentro(p: Planta, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < p.cols && y < p.rows
}

function cada(p: Planta, x: number, y: number, w: number, h: number, fn: (i: number, j: number) => void): void {
  for (let j = Math.max(0, y); j < Math.min(p.rows, y + h); j++) {
    for (let i = Math.max(0, x); i < Math.min(p.cols, x + w); i++) fn(i, j)
  }
}

function poeChao(p: Planta, x: number, y: number, w: number, h: number, mat: string): void {
  cada(p, x, y, w, h, (i, j) => p.mat.set(i, j, mat))
}

function rochaEm(p: Planta, x: number, y: number, w: number, h: number, mat: string): void {
  cada(p, x, y, w, h, (i, j) => {
    p.zona.set(i, j, 0)
    p.mat.set(i, j, mat)
  })
}

function novaZona(p: Planta, opc: OpcZona = {}): number {
  const id = p.prox++
  p.zonas.set(id, opc)
  return id
}

function sala(p: Planta, x: number, y: number, w: number, h: number, mat: string, opc?: OpcZona): Sala {
  const id = novaZona(p, opc)
  cada(p, x, y, w, h, (i, j) => {
    p.zona.set(i, j, id)
    p.mat.set(i, j, mat)
    p.ocup.set(i, j, true)
  })
  return { id, x, y, w, h }
}

function livre(p: Planta, x: number, y: number, w: number, h: number, m = 0): boolean {
  if (x < 0 || y < 0 || x + w > p.cols || y + h > p.rows) return false
  let ok = true
  cada(p, x - m, y - m, w + 2 * m, h + 2 * m, (i, j) => { if (p.ocup.get(i, j)) ok = false })
  return ok
}

function ocupa(p: Planta, x: number, y: number, w: number, h: number): void {
  cada(p, x, y, w, h, (i, j) => p.ocup.set(i, j, true))
}

function centro(s: Ret): Casa {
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

function porta(p: Planta, x: number, y: number, lado: Lado, kind = 'porta'): void {
  p.portas.set(chave(x, y, lado), kind)
}

function portaSala(p: Planta, s: Ret, lado: Lado, pos?: number | null, kind?: string): void {
  const q = pos ?? Math.floor((deitado(lado) ? s.h : s.w) / 2)
  const [x, y] = casaDaBorda(s, lado, q)
  porta(p, x, y, lado, kind)
}

function portaEntre(p: Planta, a: Casa, b: Casa, kind: string): void {
  if (b[0] === a[0] + 1) p.portas.set('v:' + b[0] + ':' + a[1], kind)
  else if (b[0] === a[0] - 1) p.portas.set('v:' + a[0] + ':' + a[1], kind)
  else if (b[1] === a[1] + 1) p.portas.set('h:' + a[0] + ':' + b[1], kind)
  else if (b[1] === a[1] - 1) p.portas.set('h:' + a[0] + ':' + a[1], kind)
}

function janelas(p: Planta, s: Ret, lado: Lado, passo: number): void {
  const n = deitado(lado) ? s.h : s.w
  for (let i = 1 + p.r.int(0, 1); i < n - 1; i += passo) {
    const [x, y] = casaDaBorda(s, lado, i)
    const k = chave(x, y, lado)
    if (!p.portas.has(k)) p.portas.set(k, 'janela')
  }
}

function reservaPortas(p: Planta): void {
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
      while (x !== B[0]) { x += Math.sign(B[0] - x); pts.push([x, y]) }
    } else {
      while (y !== B[1]) { y += Math.sign(B[1] - y); pts.push([x, y]) }
    }
  }
  if (hPrimeiro) { anda('x'); anda('y') } else { anda('y'); anda('x') }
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

function corredor(p: Planta, a: Ret, b: Ret, zona: number, mat: string, larg: number, kindPorta: () => string): void {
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

function obj(p: Planta, t: string, x: number, y: number, w: number, h: number, o: OpcObj = {}): void {
  p.objs.push({ t, x, y, w, h, o })
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  cada(p, x0, y0, Math.ceil(x + w) - x0, Math.ceil(y + h) - y0, (i, j) => p.mob.set(i, j, true))
  if (o.bloq) {
    const f = o.folga ?? 0.12
    p.blocos.push({ k: o.bloq, forma: o.forma ?? 'ret', x: x + f, y: y + f, w: w - 2 * f, h: h - 2 * f })
  }
}

function mobLivre(p: Planta, x: number, y: number, w: number, h: number): boolean {
  if (x < 0 || y < 0 || x + w > p.cols || y + h > p.rows) return false
  let ok = true
  cada(p, x, y, w, h, (i, j) => { if (p.mob.get(i, j) || p.zona.get(i, j) === 0) ok = false })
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

const encosta: Mobilia = (p, s, t, w, h, o) => {
  for (let k = 0; k < 40; k++) {
    const [x, y, ww, hh] = posEncosta(p, s, w, h)
    if (mobLivre(p, x, y, ww, hh)) { obj(p, t, x, y, ww, hh, o); return true }
  }
  return false
}

const noMeio: Mobilia = (p, s, t, w, h, o) => {
  for (let k = 0; k < 40; k++) {
    const x = s.x + 1 + p.r.int(0, Math.max(0, s.w - w - 2))
    const y = s.y + 1 + p.r.int(0, Math.max(0, s.h - h - 2))
    if (mobLivre(p, x, y, w, h)) { obj(p, t, x, y, w, h, o); return true }
  }
  return false
}

function varios(p: Planta, s: Ret, t: string, n: number, fn: Mobilia): void {
  for (let i = 0; i < n; i++) fn(p, s, t, 1, 1, {})
}

function marca(p: Planta, rotulo: string, x: number, y: number, cor = 'aviso', vis = false): void {
  p.marcas.push({ rotulo, x, y, cor, vis })
}

function lugar(p: Planta, x: number, y: number, w: number, h: number, tam = 1): Casa | null {
  const cs: Casa[] = []
  cada(p, x, y, w - tam + 1, h - tam + 1, (i, j) => { if (mobLivre(p, i, j, tam, tam)) cs.push([i, j]) })
  const e = p.r.pick(cs)
  if (!e) return null
  cada(p, e[0], e[1], tam, tam, (i, j) => p.mob.set(i, j, true))
  return e
}

function poe(p: Planta, nome: string, area: Area, npc: boolean, tam = 1): Casa | null {
  const e = lugar(p, area[0], area[1], area[2], area[3], tam)
  if (e) p.tokens.push({ nome, x: e[0], y: e[1], npc, tam })
  return e
}

function npcs(p: Planta, nome: string, n: number, x: number, y: number, w: number, h: number): void {
  for (let i = 1; i <= n; i++) poe(p, n > 1 ? nome + ' ' + i : nome, [x, y, w, h], true)
}

function naSala(p: Planta, s: Ret, nome: string, n: number): void {
  npcs(p, nome, n, s.x, s.y, s.w, s.h)
}

function pjs(p: Planta, x: number, y: number, w: number, h: number): void {
  const nome = vocabAgora().Vm('personagem')
  for (let i = 1; i <= 4; i++) poe(p, nome + ' ' + i, [x, y, w, h], false)
}

function espelha(p: Planta): void {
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

function arestas(p: Planta): Aresta[] {
  const out: Aresta[] = []
  for (let y = 0; y <= p.rows; y++) {
    correLinha(p.cols, (x) => aresta(p, p.zona.get(x, y - 1), p.zona.get(x, y), 'h:' + x + ':' + y), (x) => [x, y], out)
  }
  for (let x = 0; x <= p.cols; x++) {
    correLinha(p.rows, (y) => aresta(p, p.zona.get(x - 1, y), p.zona.get(x, y), 'v:' + x + ':' + y), (y) => [x, y], out)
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
  return [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]]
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
    els.push({ tipo: 'DESENHO', visivel: m.vis, dados: { forma: 'marca', pts: [px([m.x, m.y])], cor: m.cor, esp: 3, preench: 0, rotulo: m.rotulo } })
  }
  for (const t of p.tokens) {
    els.push({
      tipo: 'TOKEN', visivel: !t.npc, camada: t.npc ? 'npcs' : 'personagens',
      dados: { x: arr((t.x + t.tam / 2) * U), y: arr((t.y + t.tam / 2) * U), nome: t.nome, img: '', tam: t.tam },
    })
  }
  return els
}

/* ---------- PINTURA ---------- */

type Cor = (hex: string, k?: number) => string
type Pincel = { ctx: CanvasRenderingContext2D; cor: Cor }
type Rgb = [number, number, number]

function hexRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function corTema(nome: string, padrao: string): Rgb {
  const cv = document.createElement('canvas')
  cv.width = 1
  cv.height = 1
  const c = cv.getContext('2d', { willReadFrequently: true })
  if (!c) return hexRgb(padrao)
  const v = getComputedStyle(document.documentElement).getPropertyValue(nome).trim()
  c.fillStyle = padrao
  if (v) c.fillStyle = v
  c.fillRect(0, 0, 1, 1)
  const d = c.getImageData(0, 0, 1, 1).data
  return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0]
}

function rgb(c: Rgb): string {
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'
}

function paleta(): Cor {
  const fundo = corTema('--bg', '#1a1712')
  const cache = new Map<string, string>()
  return (hex, k = 0) => {
    const ch = hex + k
    const ja = cache.get(ch)
    if (ja) return ja
    const c = hexRgb(hex).map((v, i) => {
      const t = k > 0 ? v + (255 - v) * k : v * (1 + k)
      return Math.round(t * (1 - TINTA) + (fundo[i] ?? 0) * TINTA)
    }) as Rgb
    const s = rgb(c)
    cache.set(ch, s)
    return s
  }
}

type Acaso = (n: number) => number
type CasaPintada = { g: Pincel; X: number; Y: number; T: number; h: Acaso; cx: number; cy: number }

function base(g: Pincel, X: number, Y: number, T: number, cor: string): void {
  g.ctx.fillStyle = cor
  g.ctx.fillRect(X - 0.5, Y - 0.5, T + 1, T + 1)
}

function salpica({ g, X, Y, T, h }: CasaPintada, cor: string, n: number, tam: number, vari: number): void {
  const c = g.ctx
  base(g, X, Y, T, g.cor(cor, (h(0) - 0.5) * 0.05))
  for (let i = 0; i < n; i++) {
    c.fillStyle = g.cor(cor, (h(i * 5 + 1) - 0.5) * vari)
    const s = T * tam * (0.5 + h(i * 5 + 2))
    c.fillRect(X + h(i * 5 + 3) * (T - s), Y + h(i * 5 + 4) * (T - s), s, s)
  }
}

function lajes({ g, X, Y, T, h }: CasaPintada, cor: string, n: number): void {
  const c = g.ctx
  const s = T / n
  base(g, X, Y, T, g.cor(cor, -0.4))
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      c.fillStyle = g.cor(cor, (h(i * n + j + 1) - 0.5) * 0.2)
      c.fillRect(X + i * s + T * 0.015, Y + j * s + T * 0.015, s - T * 0.03, s - T * 0.03)
    }
  }
  if (h(30) < 0.15) {
    c.strokeStyle = g.cor(cor, -0.35)
    c.lineWidth = T * 0.015
    c.beginPath()
    const x0 = X + h(31) * T
    const y0 = Y + h(32) * T
    c.moveTo(x0, y0)
    c.lineTo(x0 + (h(33) - 0.5) * T * 0.5, y0 + (h(34) - 0.5) * T * 0.5)
    c.lineTo(x0 + (h(35) - 0.5) * T * 0.8, y0 + (h(36) - 0.5) * T * 0.8)
    c.stroke()
  }
}

function tabuas({ g, X, Y, T, cx, cy }: CasaPintada, cor: string): void {
  const c = g.ctx
  const n = 4
  const semente = 11
  const s = T / n
  const L = 3
  for (let i = 0; i < n; i++) {
    const row = cy * n + i
    const off = hash(row, 7, semente) * L
    const seg = Math.floor((cx + off) / L)
    c.fillStyle = g.cor(cor, (hash(row, seg, semente + 1) - 0.5) * 0.22)
    c.fillRect(X - 0.5, Y + i * s - 0.5, T + 1, s + 1)
    const b = Math.ceil((cx + off) / L) * L - off
    if (b > cx && b < cx + 1) {
      const jx = X + (b - cx) * T
      c.fillStyle = g.cor(cor, (hash(row, seg + 1, semente + 1) - 0.5) * 0.22)
      c.fillRect(jx, Y + i * s - 0.5, X + T - jx + 0.5, s + 1)
      c.fillStyle = g.cor(cor, -0.45)
      c.fillRect(jx - T * 0.008, Y + i * s, T * 0.016, s)
    }
    c.fillStyle = g.cor(cor, -0.4)
    c.fillRect(X - 0.5, Y + i * s + s - T * 0.012, T + 1, T * 0.024)
    c.fillStyle = g.cor(cor, -0.12)
    c.fillRect(X, Y + i * s + s * 0.4, T, T * 0.008)
  }
}

const QUINAS: readonly Casa[] = [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]

const CHAO = {
  pedra: (q: CasaPintada) => lajes(q, '#7a756c', 2),
  laje: (q: CasaPintada) => lajes(q, '#615b53', 2),
  madeira: (q: CasaPintada) => tabuas(q, '#8a5c35'),
  palha: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#a88d52', 6, 0.08, 0.2)
    c.lineWidth = T * 0.015
    for (let i = 0; i < 14; i++) {
      const x = X + h(50 + i) * T
      const y = Y + h(70 + i) * T
      const a = h(90 + i) * Math.PI
      c.strokeStyle = g.cor('#c9ab62', (h(110 + i) - 0.5) * 0.4)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * T * 0.18, y + Math.sin(a) * T * 0.18)
      c.stroke()
    }
  },
  grama: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#557c3b', 14, 0.06, 0.28)
    c.lineWidth = T * 0.018
    for (let i = 0; i < 9; i++) {
      const x = X + h(100 + i) * T
      const y = Y + h(120 + i) * T
      c.strokeStyle = g.cor('#557c3b', h(140 + i) > 0.5 ? 0.25 : -0.28)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (h(160 + i) - 0.5) * T * 0.1, y - T * 0.09)
      c.stroke()
    }
  },
  terra: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#7f6243', 12, 0.05, 0.3)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = g.cor('#8d8378', (h(60 + i) - 0.5) * 0.3)
      c.beginPath()
      c.arc(X + h(70 + i) * T, Y + h(80 + i) * T, T * 0.03, 0, Math.PI * 2)
      c.fill()
    }
  },
  areia: (q: CasaPintada) => salpica(q, '#c2a774', 18, 0.03, 0.2),
  marte: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#8c5a40', 14, 0.05, 0.3)
    if (h(40) < 0.12) {
      c.strokeStyle = g.cor('#8c5a40', -0.3)
      c.lineWidth = T * 0.02
      c.beginPath()
      c.arc(X + h(41) * T, Y + h(42) * T, T * 0.15, 0, Math.PI * 2)
      c.stroke()
    }
  },
  rocha: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#3a3530', 10, 0.12, 0.35)
    if (h(40) < 0.3) {
      c.strokeStyle = g.cor('#3a3530', -0.4)
      c.lineWidth = T * 0.02
      c.beginPath()
      c.moveTo(X + h(41) * T, Y + h(42) * T)
      c.lineTo(X + h(43) * T, Y + h(44) * T)
      c.stroke()
    }
  },
  agua: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    base(g, X, Y, T, g.cor('#2d5b76', (h(0) - 0.5) * 0.06))
    c.strokeStyle = g.cor('#2d5b76', 0.22)
    c.lineWidth = T * 0.02
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.arc(X + T * 0.1 + h(i + 1) * T * 0.8, Y + T * 0.15 + h(i + 5) * T * 0.8, T * 0.1, Math.PI * 1.15, Math.PI * 1.85)
      c.stroke()
    }
  },
  calcada: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    const n = 3
    const s = T / n
    base(g, X, Y, T, g.cor('#5e5850', -0.1))
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        c.fillStyle = g.cor('#8d867b', (h(i * n + j + 1) - 0.5) * 0.25)
        const d = T * 0.02 + h(i * n + j + 20) * T * 0.02
        c.beginPath()
        c.roundRect(X + i * s + d, Y + j * s + d, s - 2 * d, s - 2 * d, s * 0.3)
        c.fill()
      }
    }
  },
  piso: ({ g, X, Y, T, h, cx, cy }: CasaPintada) => {
    const c = g.ctx
    const s = T / 2
    base(g, X, Y, T, g.cor('#a9a397', -0.15))
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        c.fillStyle = g.cor((i + j + cx + cy) % 2 ? '#c9c3b6' : '#b3ad9f', (h(i * 2 + j + 1) - 0.5) * 0.05)
        c.fillRect(X + i * s + T * 0.01, Y + j * s + T * 0.01, s - T * 0.02, s - T * 0.02)
      }
    }
  },
  azulejo: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    const n = 3
    const s = T / n
    base(g, X, Y, T, g.cor('#9fb0b4'))
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        c.fillStyle = g.cor('#d3dcde', (h(i * n + j + 1) - 0.5) * 0.05)
        c.fillRect(X + i * s + T * 0.01, Y + j * s + T * 0.01, s - T * 0.02, s - T * 0.02)
      }
    }
  },
  carpete: (q: CasaPintada) => salpica(q, '#5e2a2a', 10, 0.04, 0.15),
  metal: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    const s = T / 2
    base(g, X, Y, T, g.cor('#3d444c'))
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        c.fillStyle = g.cor('#5b636c', (h(i * 2 + j + 1) - 0.5) * 0.12)
        c.fillRect(X + i * s + T * 0.012, Y + j * s + T * 0.012, s - T * 0.024, s - T * 0.024)
        c.fillStyle = g.cor('#8a949e')
        for (const [qx, qy] of QUINAS) c.fillRect(X + i * s + qx * s - T * 0.01, Y + j * s + qy * s - T * 0.01, T * 0.02, T * 0.02)
      }
    }
  },
  grade: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    base(g, X, Y, T, g.cor('#262b31'))
    c.strokeStyle = g.cor('#4f5861', (h(1) - 0.5) * 0.1)
    c.lineWidth = T * 0.03
    c.beginPath()
    for (let i = 1; i < 8; i++) {
      c.moveTo(X + (i * T) / 8, Y)
      c.lineTo(X + (i * T) / 8, Y + T)
      c.moveTo(X, Y + (i * T) / 8)
      c.lineTo(X + T, Y + (i * T) / 8)
    }
    c.stroke()
  },
  asfalto: (q: CasaPintada) => salpica(q, '#3a3c3f', 16, 0.04, 0.25),
  concreto: (q: CasaPintada) => {
    const { g, X, Y, T, cx, cy } = q
    const c = g.ctx
    salpica(q, '#8f8d88', 8, 0.04, 0.12)
    c.fillStyle = g.cor('#8f8d88', -0.25)
    if (cx % 2 === 0) c.fillRect(X, Y, T * 0.02, T)
    if (cy % 2 === 0) c.fillRect(X, Y, T, T * 0.02)
  },
  espaco: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    base(g, X, Y, T, g.cor('#07080d'))
    for (let i = 0; i < 4; i++) {
      if (h(i + 1) < 0.5) {
        c.fillStyle = g.cor('#e8ecf5', -h(i + 10) * 0.5)
        const s = T * (h(i + 20) < 0.85 ? 0.015 : 0.035)
        c.fillRect(X + h(i + 30) * T, Y + h(i + 40) * T, s, s)
      }
    }
  },
  plantacao: (q: CasaPintada) => {
    const { g, X, Y, T, h } = q
    const c = g.ctx
    salpica(q, '#6d5233', 8, 0.05, 0.25)
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = g.cor('#5f8f3a', (h(r * 4 + i + 50) - 0.5) * 0.3)
        c.beginPath()
        c.arc(X + ((i + 0.5) * T) / 4, Y + ((r + 0.5) * T) / 2, T * 0.07, 0, Math.PI * 2)
        c.fill()
      }
    }
  },
  degraus: ({ g, X, Y, T, h }: CasaPintada) => {
    const c = g.ctx
    base(g, X, Y, T, g.cor('#6e695f', (h(0) - 0.5) * 0.05))
    for (let i = 0; i < 3; i++) {
      c.fillStyle = g.cor('#6e695f', -0.35)
      c.fillRect(X - 0.5, Y + ((i + 1) * T) / 3 - T * 0.03, T + 1, T * 0.03)
      c.fillStyle = g.cor('#6e695f', 0.12)
      c.fillRect(X - 0.5, Y + (i * T) / 3, T + 1, T * 0.02)
    }
  },
}

function pintorDoChao(k: string): (q: CasaPintada) => void {
  return Object.hasOwn(CHAO, k) ? CHAO[k as keyof typeof CHAO] : CHAO.terra
}

function rr(c: CanvasRenderingContext2D, ret: Area, r: number, f?: string | null, s?: string | null, lw = 2): void {
  const [x, y, w, h] = ret
  c.beginPath()
  c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
  if (f) { c.fillStyle = f; c.fill() }
  if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke() }
}

function bola(c: CanvasRenderingContext2D, x: number, y: number, r: number, f?: string | null, s?: string | null, lw = 2): void {
  c.beginPath()
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2)
  if (f) { c.fillStyle = f; c.fill() }
  if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke() }
}

function sombra(g: Pincel, f: () => void): void {
  const c = g.ctx
  c.save()
  c.globalAlpha = 0.28
  c.fillStyle = '#000'
  c.translate(U * 0.06, U * 0.08)
  f()
  c.restore()
}

function fogo(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const gr = c.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, '#fff2b0')
  gr.addColorStop(0.35, '#f5a524')
  gr.addColorStop(0.75, '#c2410c')
  gr.addColorStop(1, 'transparent')
  c.fillStyle = gr
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

function caixa(g: Pincel, X: number, Y: number, W: number, H: number, d: number): Area {
  const a: Area = [X + d, Y + d, W - 2 * d, H - 2 * d]
  sombra(g, () => g.ctx.fillRect(...a))
  return a
}

const VELAS: readonly Casa[] = [[0.25, 0.3], [0.75, 0.3], [0.25, 0.7], [0.75, 0.7]]
const BOCAS: readonly Casa[] = [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]

type PintaObj = (g: Pincel, X: number, Y: number, W: number, H: number, o: OpcObj) => void

const OBJ: Record<string, PintaObj> = {
  mesa: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, caixa(g, X, Y, W, H, d), U * 0.06, g.cor('#7a5030'), g.cor('#7a5030', -0.45), U * 0.03)
    c.fillStyle = g.cor('#7a5030', 0.15)
    c.fillRect(X + d * 1.6, Y + d * 1.6, W - 3.2 * d, U * 0.03)
  },
  mesaRedonda: (g, X, Y, W, H) => {
    const c = g.ctx
    const r = Math.min(W, H) * 0.38
    sombra(g, () => bola(c, X + W / 2, Y + H / 2, r, '#000'))
    bola(c, X + W / 2, Y + H / 2, r, g.cor('#7a5030'), g.cor('#7a5030', -0.45), U * 0.03)
  },
  cadeira: (g, X, Y, W, H) => {
    const s = U * 0.42
    rr(g.ctx, [X + (W - s) / 2, Y + (H - s) / 2, s, s], U * 0.06, g.cor('#5c3b22'), g.cor('#5c3b22', -0.4), U * 0.025)
  },
  balcao: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.08
    rr(c, caixa(g, X, Y, W, H, d), U * 0.05, g.cor('#5a3920'), g.cor('#5a3920', -0.45), U * 0.03)
    c.fillStyle = g.cor('#8a6040')
    if (W < H) c.fillRect(X + d * 2, Y + d * 2, U * 0.12, H - 4 * d)
    else c.fillRect(X + d * 2, Y + d * 2, W - 4 * d, U * 0.12)
  },
  barril: (g, X, Y, W, H) => {
    const c = g.ctx
    const r = Math.min(W, H) * 0.36
    const x = X + W / 2
    const y = Y + H / 2
    sombra(g, () => bola(c, x, y, r, '#000'))
    bola(c, x, y, r, g.cor('#7a4c26'), g.cor('#3a2716'), U * 0.035)
    bola(c, x, y, r * 0.62, null, g.cor('#3a2716'), U * 0.02)
    bola(c, x, y, r * 0.15, g.cor('#3a2716'))
  },
  caixote: (g, X, Y, W, H) => {
    const c = g.ctx
    const [x, y, w, h] = caixa(g, X, Y, W, H, U * 0.1)
    rr(c, [x, y, w, h], 2, g.cor('#9b7444'), g.cor('#5f4424'), U * 0.03)
    c.strokeStyle = g.cor('#5f4424')
    c.lineWidth = U * 0.025
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + w, y + h)
    c.moveTo(x + w, y)
    c.lineTo(x, y + h)
    c.stroke()
  },
  bau: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.14
    const x = X + d
    const y = Y + d * 1.3
    const w = W - 2 * d
    const h = H - 2.6 * d
    sombra(g, () => c.fillRect(x, y, w, h))
    rr(c, [x, y, w, h], 3, g.cor('#6a4122'), g.cor('#3a2414'), U * 0.03)
    c.fillStyle = g.cor('#c9a24a')
    c.fillRect(x + w * 0.2, y, U * 0.05, h)
    c.fillRect(x + w * 0.8 - U * 0.05, y, U * 0.05, h)
    c.fillRect(x + w / 2 - U * 0.04, y + h * 0.35, U * 0.08, h * 0.3)
  },
  cama: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const [x, y, w, h] = caixa(g, X, Y, W, H, U * 0.1)
    rr(c, [x, y, w, h], 4, g.cor('#5e3b22'), g.cor('#3a2414'), U * 0.025)
    const cob = o.cor || '#7a2e2e'
    if (W > H) {
      rr(c, [x + w * 0.3, y + U * 0.04, w * 0.68, h - U * 0.08], 3, g.cor(cob))
      rr(c, [x + U * 0.05, y + h * 0.15, w * 0.22, h * 0.7], 4, g.cor('#e8e2d4'))
    } else {
      rr(c, [x + U * 0.04, y + h * 0.3, w - U * 0.08, h * 0.68], 3, g.cor(cob))
      rr(c, [x + w * 0.15, y + U * 0.05, w * 0.7, h * 0.22], 4, g.cor('#e8e2d4'))
    }
  },
  lareira: (g, X, Y, W, H) => {
    const c = g.ctx
    rr(c, [X + 2, Y + 2, W - 4, H - 4], 3, g.cor('#5a5550'), g.cor('#36322e'), U * 0.04)
    rr(c, [X + W * 0.22, Y + H * 0.22, W * 0.56, H * 0.56], 2, g.cor('#1e1510'))
    fogo(c, X + W / 2, Y + H / 2, Math.min(W, H) * 0.3)
  },
  fogueira: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.36
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      bola(c, x + Math.cos(a) * r, y + Math.sin(a) * r, U * 0.08, g.cor('#6e6a64', ((i % 3) - 1) * 0.15), g.cor('#3a3632'), U * 0.015)
    }
    bola(c, x, y, r * 0.8, g.cor('#2a1d14'))
    fogo(c, x, y, r * 1.1)
  },
  arvore: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.48
    sombra(g, () => bola(c, x + U * 0.06, y + U * 0.06, r, '#000'))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      bola(c, x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.58, g.cor('#2c5226'))
    }
    bola(c, x - r * 0.15, y - r * 0.15, r * 0.55, g.cor('#3d6c31'))
    bola(c, x - r * 0.3, y - r * 0.3, r * 0.22, g.cor('#5b8a44'))
  },
  arbusto: (g, X, Y, W, H) => {
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.3
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4
      bola(g.ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.65, g.cor('#3a6630', (i % 2) * 0.1))
    }
  },
  rocha: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.42
    const s = o.s || 1
    const forma = () => {
      c.beginPath()
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        const k = 0.72 + hash(i, s, 3) * 0.3
        if (i) c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k)
        else c.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k)
      }
      c.closePath()
    }
    sombra(g, () => { forma(); c.fill() })
    forma()
    c.fillStyle = g.cor('#77726b')
    c.fill()
    c.strokeStyle = g.cor('#46423d')
    c.lineWidth = U * 0.03
    c.stroke()
    bola(c, x - r * 0.25, y - r * 0.25, r * 0.25, g.cor('#8f8a82'))
  },
  coluna: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.38
    sombra(g, () => bola(c, x, y, r, '#000'))
    bola(c, x, y, r, g.cor('#8b857c'), g.cor('#55504a'), U * 0.035)
    bola(c, x, y, r * 0.7, null, g.cor('#6e6961'), U * 0.02)
  },
  trono: (g, X, Y, W, H) => {
    rr(g.ctx, [X + W * 0.1, Y + H * 0.05, W * 0.8, H * 0.4], 4, g.cor('#8a6a2a'), g.cor('#5a4418'), U * 0.03)
    rr(g.ctx, [X + W * 0.18, Y + H * 0.35, W * 0.64, H * 0.55], 4, g.cor('#7c1f1f'), g.cor('#4a1212'), U * 0.03)
  },
  tapete: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 2, g.cor(o.cor || '#6e2323'))
    c.strokeStyle = g.cor('#b8913a')
    c.lineWidth = U * 0.025
    c.strokeRect(X + d * 2, Y + d * 2, W - 4 * d, H - 4 * d)
  },
  estrado: (g, X, Y, W, H) => rr(g.ctx, [X + 2, Y + 2, W - 4, H - 4], 4, g.cor('#8d877d'), g.cor('#5e5952'), U * 0.03),
  palco: (g, X, Y, W, H) => rr(g.ctx, [X + 3, Y + 3, W - 6, H - 6], 3, g.cor('#6a4527'), g.cor('#3d2716'), U * 0.04),
  estante: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    const x = X + d
    const y = Y + d
    const w = W - 2 * d
    const h = H - 2 * d
    const deitada = W >= H
    rr(c, [x, y, w, h], 2, g.cor('#5a3920'), g.cor('#36220f'), U * 0.03)
    const n = Math.floor((deitada ? w : h) / (U * 0.12))
    for (let i = 0; i < n; i++) {
      c.fillStyle = g.cor(ciclo(['#7a2e2e', '#2e4a7a', '#2e6a3a', '#8a6a2a', '#5a2e6a'], i))
      if (deitada) c.fillRect(x + i * U * 0.12 + 3, y + 3, U * 0.09, h - 6)
      else c.fillRect(x + 3, y + i * U * 0.12 + 3, w - 6, U * 0.09)
    }
  },
  poco: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.42
    sombra(g, () => bola(c, x, y, r, '#000'))
    bola(c, x, y, r, g.cor('#7d776e'), g.cor('#4a4640'), U * 0.04)
    bola(c, x, y, r * 0.62, g.cor('#1f3f52'))
  },
  carroca: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.15
    const deit = W > H
    c.fillStyle = g.cor('#262019')
    for (const k of [0.2, 0.75]) {
      if (deit) {
        c.fillRect(X + W * k, Y + d * 0.4, U * 0.3, U * 0.12)
        c.fillRect(X + W * k, Y + H - d * 0.4 - U * 0.12, U * 0.3, U * 0.12)
      } else {
        c.fillRect(X + d * 0.4, Y + H * k, U * 0.12, U * 0.3)
        c.fillRect(X + W - d * 0.4 - U * 0.12, Y + H * k, U * 0.12, U * 0.3)
      }
    }
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#8a6038'), g.cor('#4a321c'), U * 0.035)
    c.strokeStyle = g.cor('#4a321c')
    c.lineWidth = U * 0.015
    c.beginPath()
    for (let i = 1; i < 4; i++) {
      if (deit) {
        c.moveTo(X + d, Y + d + (i * (H - 2 * d)) / 4)
        c.lineTo(X + W - d, Y + d + (i * (H - 2 * d)) / 4)
      } else {
        c.moveTo(X + d + (i * (W - 2 * d)) / 4, Y + d)
        c.lineTo(X + d + (i * (W - 2 * d)) / 4, Y + H - d)
      }
    }
    c.stroke()
  },
  barraca: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.08
    rr(c, caixa(g, X, Y, W, H, d), 4, g.cor('#a8946a'), g.cor('#6a5a3c'), U * 0.03)
    c.fillStyle = g.cor('#8a7752')
    if (W >= H) c.fillRect(X + d, Y + H / 2, W - 2 * d, H / 2 - d)
    else c.fillRect(X + W / 2, Y + d, W / 2 - d, H - 2 * d)
    c.strokeStyle = g.cor('#5a4a2e')
    c.lineWidth = U * 0.03
    c.beginPath()
    if (W >= H) { c.moveTo(X + d, Y + H / 2); c.lineTo(X + W - d, Y + H / 2) } else { c.moveTo(X + W / 2, Y + d); c.lineTo(X + W / 2, Y + H - d) }
    c.stroke()
  },
  feno: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#c9a64b'), g.cor('#8a7030'), U * 0.025)
    c.strokeStyle = g.cor('#9a7d34')
    c.lineWidth = U * 0.015
    c.beginPath()
    for (let i = 1; i < 4; i++) {
      c.moveTo(X + d, Y + d + (i * (H - 2 * d)) / 4)
      c.lineTo(X + W - d, Y + d + (i * (H - 2 * d)) / 4)
    }
    c.stroke()
  },
  espantalho: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    c.strokeStyle = g.cor('#5a3b22')
    c.lineWidth = U * 0.06
    c.beginPath()
    c.moveTo(x - W * 0.35, y)
    c.lineTo(x + W * 0.35, y)
    c.moveTo(x, y - H * 0.3)
    c.lineTo(x, y + H * 0.35)
    c.stroke()
    bola(c, x, y - H * 0.25, U * 0.13, g.cor('#a08a50'), g.cor('#5a4a2a'), U * 0.02)
  },
  animal: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const cor = o.cor || '#6b4a2e'
    c.save()
    c.translate(X + W / 2, Y + H / 2)
    c.rotate(o.rot || 0)
    c.beginPath()
    c.ellipse(0, 0, W * 0.36, H * 0.2, 0, 0, Math.PI * 2)
    c.fillStyle = g.cor(cor)
    c.fill()
    bola(c, W * 0.36, 0, U * 0.1, g.cor(cor, -0.15))
    c.restore()
  },
  carro: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const d = U * 0.08
    const cor = o.cor || '#7a2a2a'
    rr(c, caixa(g, X, Y, W, H, d), U * 0.2, g.cor(cor), g.cor(cor, -0.5), U * 0.03)
    c.fillStyle = g.cor('#28313a')
    if (W > H) {
      c.fillRect(X + W * 0.28, Y + d * 2, W * 0.12, H - 4 * d)
      c.fillRect(X + W * 0.66, Y + d * 2, W * 0.1, H - 4 * d)
    } else {
      c.fillRect(X + d * 2, Y + H * 0.28, W - 4 * d, H * 0.12)
      c.fillRect(X + d * 2, Y + H * 0.66, W - 4 * d, H * 0.1)
    }
  },
  poste: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const gr = c.createRadialGradient(x, y, 0, x, y, U * 0.9)
    gr.addColorStop(0, '#f5d77a')
    gr.addColorStop(1, 'transparent')
    c.save()
    c.globalAlpha = 0.28
    c.fillStyle = gr
    c.fillRect(x - U, y - U, U * 2, U * 2)
    c.restore()
    bola(c, x, y, U * 0.1, g.cor('#3a3c40'), g.cor('#1c1d20'), U * 0.02)
  },
  lixeira: (g, X, Y, W, H) => rr(g.ctx, [X + W * 0.2, Y + H * 0.2, W * 0.6, H * 0.6], 3, g.cor('#4b5a4b'), g.cor('#2a332a'), U * 0.025),
  console: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#262c33'), g.cor('#131619'), U * 0.03)
    c.save()
    c.shadowColor = '#43b8c9'
    c.shadowBlur = U * 0.15
    rr(c, [X + d * 2, Y + d * 2, W - 4 * d, H - 4 * d], 3, g.cor('#43b8c9', -0.1))
    c.restore()
  },
  reator: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.45
    bola(c, x, y, r, g.cor('#4f5760'), g.cor('#22272c'), U * 0.05)
    bola(c, x, y, r * 0.7, g.cor('#2b3138'))
    const gr = c.createRadialGradient(x, y, 0, x, y, r * 0.6)
    gr.addColorStop(0, '#e6fbff')
    gr.addColorStop(0.4, '#4cc9e0')
    gr.addColorStop(1, 'transparent')
    c.fillStyle = gr
    c.beginPath()
    c.arc(x, y, r * 0.6, 0, Math.PI * 2)
    c.fill()
  },
  tanque: (g, X, Y, W, H) => {
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.38
    bola(g.ctx, x, y, r, g.cor('#7fc4c9'), g.cor('#6d7378'), U * 0.05)
    bola(g.ctx, x - r * 0.3, y - r * 0.3, r * 0.2, g.cor('#d9f3f5'))
  },
  bancada: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#b8bcc0'), g.cor('#6d7378'), U * 0.03)
    for (let i = 0; i < 3; i++) {
      const x = X + d * 2 + (W - 4 * d) * hash(i, Math.round(X), 5)
      const y = Y + d * 2 + (H - 4 * d) * hash(i, Math.round(Y), 6)
      bola(c, x, y, U * 0.05, g.cor(ciclo(['#43b8c9', '#c9a04a', '#7a2e2e'], i)))
    }
  },
  maca: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.12
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#e3e6e8'), g.cor('#8a9095'), U * 0.03)
    if (W > H) rr(c, [X + d * 1.5, Y + H * 0.3, W * 0.18, H * 0.4], 3, g.cor('#ffffff'))
    else rr(c, [X + W * 0.3, Y + d * 1.5, W * 0.4, H * 0.18], 3, g.cor('#ffffff'))
  },
  mesaCirurgia: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.12
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#9aa3a8'), g.cor('#5a6166'), U * 0.03)
    const gr = c.createRadialGradient(X + W / 2, Y + H / 2, 0, X + W / 2, Y + H / 2, Math.max(W, H) * 0.7)
    gr.addColorStop(0, '#fffbe8')
    gr.addColorStop(1, 'transparent')
    c.save()
    c.globalAlpha = 0.35
    c.fillStyle = gr
    c.fillRect(X - W * 0.2, Y - H * 0.2, W * 1.4, H * 1.4)
    c.restore()
  },
  estatua: (g, X, Y, W, H) => {
    rr(g.ctx, [X + W * 0.12, Y + H * 0.12, W * 0.76, H * 0.76], 3, g.cor('#6f6a62'), g.cor('#46423d'), U * 0.03)
    bola(g.ctx, X + W / 2, Y + H / 2, Math.min(W, H) * 0.26, g.cor('#a39e95'), g.cor('#6f6a62'), U * 0.02)
  },
  altar: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#6f6a62'), g.cor('#3f3b36'), U * 0.035)
    c.fillStyle = g.cor('#d8d2c4')
    c.fillRect(X + d * 2, Y + H / 2 - U * 0.04, W - 4 * d, U * 0.08)
    for (const [qx, qy] of VELAS) bola(c, X + W * qx, Y + H * qy, U * 0.04, '#f2c14e')
  },
  tumulo: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.12
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 4, g.cor('#7b766e'), g.cor('#4a4640'), U * 0.03)
    c.strokeStyle = g.cor('#4a4640')
    c.lineWidth = U * 0.03
    c.beginPath()
    if (W > H) {
      c.moveTo(X + W * 0.3, Y + H / 2)
      c.lineTo(X + W * 0.7, Y + H / 2)
      c.moveTo(X + W * 0.4, Y + H * 0.3)
      c.lineTo(X + W * 0.4, Y + H * 0.7)
    } else {
      c.moveTo(X + W / 2, Y + H * 0.3)
      c.lineTo(X + W / 2, Y + H * 0.7)
      c.moveTo(X + W * 0.3, Y + H * 0.4)
      c.lineTo(X + W * 0.7, Y + H * 0.4)
    }
    c.stroke()
  },
  ossos: (g, X, Y, W, H) => {
    const c = g.ctx
    c.strokeStyle = g.cor('#d9d2c0')
    c.lineWidth = U * 0.035
    c.lineCap = 'round'
    c.beginPath()
    for (let i = 0; i < 3; i++) {
      const x = X + W * (0.2 + 0.6 * hash(i, Math.round(X), 2))
      const y = Y + H * (0.2 + 0.6 * hash(i, Math.round(Y), 3))
      const a = hash(i, Math.round(X + Y), 4) * Math.PI
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * U * 0.22, y + Math.sin(a) * U * 0.22)
    }
    c.stroke()
    bola(c, X + W * 0.6, Y + H * 0.4, U * 0.08, g.cor('#d9d2c0'))
  },
  escada: (g, X, Y, W, H) => {
    const c = g.ctx
    rr(c, [X + 3, Y + 3, W - 6, H - 6], 2, g.cor('#4f4a44'), g.cor('#2e2a26'), U * 0.03)
    for (let i = 0; i < 5; i++) {
      c.fillStyle = g.cor('#8a847b', -i * 0.12)
      if (W >= H) c.fillRect(X + 4 + (i * (W - 8)) / 5, Y + 4, (W - 8) / 5 - 2, H - 8)
      else c.fillRect(X + 4, Y + 4 + (i * (H - 8)) / 5, W - 8, (H - 8) / 5 - 2)
    }
  },
  alcapao: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.15
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 2, g.cor('#5e3d22'), g.cor('#2e1d10'), U * 0.03)
    c.fillStyle = g.cor('#8a8378')
    c.fillRect(X + d * 1.5, Y + H * 0.3, U * 0.12, U * 0.05)
    c.fillRect(X + d * 1.5, Y + H * 0.65, U * 0.12, U * 0.05)
  },
  canhao: (g, X, Y, W, H, o) => {
    const c = g.ctx
    c.save()
    c.translate(X + W / 2, Y + H / 2)
    c.rotate(o.rot || 0)
    rr(c, [-W * 0.2, -H * 0.28, W * 0.4, H * 0.56], 3, g.cor('#5a3b22'))
    rr(c, [-W * 0.12, -H * 0.48, W * 0.24, H * 0.6], U * 0.08, g.cor('#2b2b2b'), g.cor('#111111'), U * 0.02)
    c.restore()
  },
  mastro: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    sombra(g, () => bola(c, x, y, U * 0.2, '#000'))
    bola(c, x, y, U * 0.2, g.cor('#6a4526'), g.cor('#3a2414'), U * 0.03)
    bola(c, x, y, U * 0.08, g.cor('#3a2414'))
  },
  leme: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    const r = Math.min(W, H) * 0.32
    c.strokeStyle = g.cor('#7a5030')
    c.lineWidth = U * 0.04
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3)
    }
    c.stroke()
    bola(c, x, y, r, null, g.cor('#7a5030'), U * 0.05)
  },
  vaso: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    bola(c, x, y, U * 0.18, g.cor('#8a5a3a'))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      bola(c, x + Math.cos(a) * U * 0.12, y + Math.sin(a) * U * 0.12, U * 0.1, g.cor('#3f6f33', (i % 2) * 0.15))
    }
  },
  sofa: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const d = U * 0.1
    const cor = o.cor || '#4a5a7a'
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], U * 0.12, g.cor(cor), g.cor(cor, -0.45), U * 0.03)
    c.strokeStyle = g.cor(cor, -0.3)
    c.lineWidth = U * 0.02
    c.beginPath()
    if (W > H) { c.moveTo(X + W / 2, Y + d * 2); c.lineTo(X + W / 2, Y + H - d * 2) } else { c.moveTo(X + d * 2, Y + H / 2); c.lineTo(X + W - d * 2, Y + H / 2) }
    c.stroke()
  },
  fogao: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.1
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#454545'), g.cor('#222222'), U * 0.03)
    for (const [qx, qy] of BOCAS) bola(c, X + W * qx, Y + H * qy, U * 0.08, null, g.cor('#888888'), U * 0.02)
  },
  pia: (g, X, Y, W, H) => {
    const d = U * 0.12
    rr(g.ctx, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#b8bec2'), g.cor('#6d7378'), U * 0.03)
    rr(g.ctx, [X + d * 2, Y + d * 2, W - 4 * d, H - 4 * d], 6, g.cor('#8e969b'))
  },
  banheira: (g, X, Y, W, H) => {
    const d = U * 0.1
    rr(g.ctx, [X + d, Y + d, W - 2 * d, H - 2 * d], U * 0.2, g.cor('#e8eaec'), g.cor('#8a9095'), U * 0.03)
    rr(g.ctx, [X + d * 2, Y + d * 2, W - 4 * d, H - 4 * d], U * 0.16, g.cor('#bcd8e0'))
  },
  trilho: (g, X, Y, W, H) => {
    const c = g.ctx
    const deit = W >= H
    c.fillStyle = g.cor('#5a3b22')
    const n = Math.round((deit ? W : H) / (U * 0.25))
    for (let i = 0; i < n; i++) {
      if (deit) c.fillRect(X + i * U * 0.25, Y + H * 0.2, U * 0.1, H * 0.6)
      else c.fillRect(X + W * 0.2, Y + i * U * 0.25, W * 0.6, U * 0.1)
    }
    c.fillStyle = g.cor('#8a8f94')
    if (deit) {
      c.fillRect(X, Y + H * 0.3, W, U * 0.04)
      c.fillRect(X, Y + H * 0.66, W, U * 0.04)
    } else {
      c.fillRect(X + W * 0.3, Y, U * 0.04, H)
      c.fillRect(X + W * 0.66, Y, U * 0.04, H)
    }
  },
  carrinho: (g, X, Y, W, H) => {
    const c = g.ctx
    const d = U * 0.15
    rr(c, [X + d, Y + d, W - 2 * d, H - 2 * d], 3, g.cor('#5a4a3a'), g.cor('#2a221a'), U * 0.03)
    for (let i = 0; i < 4; i++) bola(c, X + W * (0.3 + 0.4 * hash(i, 1, 9)), Y + H * (0.3 + 0.4 * hash(i, 2, 9)), U * 0.06, g.cor('#8d8378'))
  },
  nave: (g, X, Y, W, H) => {
    const c = g.ctx
    const casco = () => {
      c.beginPath()
      c.moveTo(X + W * 0.95, Y + H / 2)
      c.lineTo(X + W * 0.1, Y + H * 0.1)
      c.lineTo(X + W * 0.25, Y + H / 2)
      c.lineTo(X + W * 0.1, Y + H * 0.9)
      c.closePath()
    }
    sombra(g, () => { casco(); c.fill() })
    casco()
    c.fillStyle = g.cor('#8a949e')
    c.fill()
    c.strokeStyle = g.cor('#3d444c')
    c.lineWidth = U * 0.04
    c.stroke()
    bola(c, X + W * 0.62, Y + H / 2, U * 0.18, g.cor('#43b8c9', -0.2))
  },
  contentor: (g, X, Y, W, H, o) => {
    const c = g.ctx
    const d = U * 0.08
    const cor = o.cor || '#5d6e50'
    rr(c, caixa(g, X, Y, W, H, d), 2, g.cor(cor), g.cor(cor, -0.5), U * 0.03)
    c.fillStyle = g.cor(cor, -0.25)
    const deit = W >= H
    const n = Math.floor((deit ? W : H) / (U * 0.2))
    for (let i = 1; i < n; i++) {
      if (deit) c.fillRect(X + i * U * 0.2, Y + d, U * 0.03, H - 2 * d)
      else c.fillRect(X + d, Y + i * U * 0.2, W - 2 * d, U * 0.03)
    }
  },
  faixa: (g, X, Y, W, H) => {
    const c = g.ctx
    c.fillStyle = g.cor('#e3dcc0')
    if (W >= H) c.fillRect(X + W * 0.15, Y + H / 2 - U * 0.03, W * 0.7, U * 0.06)
    else c.fillRect(X + W / 2 - U * 0.03, Y + H * 0.15, U * 0.06, H * 0.7)
  },
  zebra: (g, X, Y, W, H) => {
    const c = g.ctx
    c.fillStyle = g.cor('#e3dcc0')
    const deit = W >= H
    const n = Math.round((deit ? W : H) / (U * 0.25))
    for (let i = 0; i < n; i += 2) {
      if (deit) c.fillRect(X + i * U * 0.25, Y + U * 0.1, U * 0.25, H - U * 0.2)
      else c.fillRect(X + U * 0.1, Y + i * U * 0.25, W - U * 0.2, U * 0.25)
    }
  },
  tronco: (g, X, Y, W, H) => {
    const d = U * 0.22
    rr(g.ctx, [X + U * 0.08, Y + d, W - U * 0.16, H - 2 * d], U * 0.12, g.cor('#6a4526'), g.cor('#3a2414'), U * 0.025)
    bola(g.ctx, X + W - U * 0.18, Y + H / 2, (H - 2 * d) / 2 - 2, g.cor('#a07a50'))
  },
  bigorna: (g, X, Y, W, H) => rr(g.ctx, [X + W * 0.2, Y + H * 0.3, W * 0.6, H * 0.4], 3, g.cor('#2e2e30'), g.cor('#111111'), U * 0.02),
  antena: (g, X, Y, W, H) => {
    const c = g.ctx
    const x = X + W / 2
    const y = Y + H / 2
    bola(c, x, y, Math.min(W, H) * 0.4, g.cor('#9aa6b2'), g.cor('#3d444c'), U * 0.04)
    bola(c, x, y, Math.min(W, H) * 0.12, g.cor('#3d444c'))
    c.strokeStyle = g.cor('#3d444c')
    c.lineWidth = U * 0.03
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + W * 0.3, y - H * 0.3)
    c.stroke()
  },
}

const PAREDE: Record<string, [string, string]> = {
  pedra: ['#4d4842', '#8a837a'], madeira: ['#4a3120', '#80593a'], metal: ['#353c45', '#9aa6b2'], tijolo: ['#6a3626', '#a2604a'],
  concreto: ['#55524d', '#a29f99'], rocha: ['#25211d', '#4a443e'], cerca: ['#5a3b22', '#8f6a44'], amurada: ['#5b3a20', '#94683f'],
}
const PAREDE_PADRAO: [string, string] = ['#4d4842', '#8a837a']

function pintaPorta(g: Pincel, a: Aresta, cor: [string, string]): void {
  const c = g.ctx
  const x0 = a.a[0] * U
  const y0 = a.a[1] * U
  const x1 = a.b[0] * U
  const y1 = a.b[1] * U
  const vert = x0 === x1
  const ehMetal = a.est === 'metal'
  const corP = ehMetal ? '#6f7b88' : '#7b4e2c'
  c.fillStyle = g.cor(cor[0])
  if (vert) {
    c.fillRect(x0 - U * 0.11, y0, U * 0.22, U * 0.08)
    c.fillRect(x0 - U * 0.11, y1 - U * 0.08, U * 0.22, U * 0.08)
    rr(c, [x0 - U * 0.07, y0 + U * 0.08, U * 0.14, U * 0.84], 2, g.cor(corP), g.cor(corP, -0.5), U * 0.02)
  } else {
    c.fillRect(x0, y0 - U * 0.11, U * 0.08, U * 0.22)
    c.fillRect(x1 - U * 0.08, y0 - U * 0.11, U * 0.08, U * 0.22)
    rr(c, [x0 + U * 0.08, y0 - U * 0.07, U * 0.84, U * 0.14], 2, g.cor(corP), g.cor(corP, -0.5), U * 0.02)
  }
  if (!ehMetal) return
  c.fillStyle = g.cor('#e0b341')
  if (vert) c.fillRect(x0 - U * 0.02, y0 + U * 0.1, U * 0.04, U * 0.8)
  else c.fillRect(x0 + U * 0.1, y0 - U * 0.02, U * 0.8, U * 0.04)
}

function traco(c: CanvasRenderingContext2D, a: Aresta, cor: string, lw: number): void {
  c.strokeStyle = cor
  c.lineWidth = lw
  c.beginPath()
  c.moveTo(a.a[0] * U, a.a[1] * U)
  c.lineTo(a.b[0] * U, a.b[1] * U)
  c.stroke()
}

function pintaCerca(g: Pincel, a: Aresta, cor: [string, string]): void {
  const c = g.ctx
  const x0 = a.a[0] * U
  const y0 = a.a[1] * U
  const x1 = a.b[0] * U
  const y1 = a.b[1] * U
  traco(c, a, g.cor(cor[0]), U * 0.05)
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / U))
  c.fillStyle = g.cor(cor[1])
  for (let i = 0; i <= n; i++) c.fillRect(x0 + ((x1 - x0) * i) / n - U * 0.06, y0 + ((y1 - y0) * i) / n - U * 0.06, U * 0.12, U * 0.12)
}

function pintaTrecho(g: Pincel, a: Aresta): void {
  const c = g.ctx
  const cor = PAREDE[a.est] ?? PAREDE_PADRAO
  if (a.k === 'porta') pintaPorta(g, a, cor)
  else if (a.est === 'cerca') pintaCerca(g, a, cor)
  else if (a.est === 'amurada') { traco(c, a, g.cor(cor[0]), U * 0.16); traco(c, a, g.cor(cor[1]), U * 0.06) }
  else if (a.k === 'janela') { traco(c, a, g.cor(cor[0]), U * 0.2); traco(c, a, g.cor('#a9cfe0'), U * 0.07) }
  else { traco(c, a, g.cor(cor[0]), U * 0.22); traco(c, a, g.cor(cor[1]), U * 0.05) }
}

function pintaParedes(g: Pincel, lista: Aresta[]): void {
  const c = g.ctx
  c.save()
  c.lineCap = 'square'
  c.save()
  c.globalAlpha = 0.3
  c.strokeStyle = '#000'
  c.lineWidth = U * 0.36
  for (const a of lista) {
    if (a.k === 'parede' && a.est !== 'cerca') {
      c.beginPath()
      c.moveTo(a.a[0] * U + U * 0.04, a.a[1] * U + U * 0.05)
      c.lineTo(a.b[0] * U + U * 0.04, a.b[1] * U + U * 0.05)
      c.stroke()
    }
  }
  c.restore()
  for (const a of lista) pintaTrecho(g, a)
  c.restore()
}

function acasoDaCasa(p: Planta, cx: number, cy: number): Acaso {
  const s = p.semente || 1
  return (n) => hash(cx * 31 + n, cy * 17 + n * 7, s)
}

const POR_BAIXO = new Set(['tapete', 'estrado', 'palco', 'trilho', 'faixa', 'zebra'])

function pintaTokens(ctx: CanvasRenderingContext2D, p: Planta): void {
  const ouro = rgb(corTema('--gold', '#c9a04a'))
  const sangue = rgb(corTema('--blood', '#a3302a'))
  for (const t of p.tokens) bola(ctx, (t.x + t.tam / 2) * U, (t.y + t.tam / 2) * U, t.tam * U * 0.38, t.npc ? sangue : ouro, '#000', U * 0.06)
}

export function pinta(cv: HTMLCanvasElement, p: Planta, escala: number, comTokens: boolean): void {
  cv.width = Math.max(1, Math.round(p.cols * U * escala))
  cv.height = Math.max(1, Math.round(p.rows * U * escala))
  const ctx = cv.getContext('2d')
  if (!ctx) return
  const g: Pincel = { ctx, cor: paleta() }
  ctx.save()
  ctx.scale(escala, escala)
  for (let y = 0; y < p.rows; y++) {
    for (let x = 0; x < p.cols; x++) pintorDoChao(p.mat.get(x, y))({ g, X: x * U, Y: y * U, T: U, h: acasoDaCasa(p, x, y), cx: x, cy: y })
  }
  const ordem = [...p.objs.filter((o) => POR_BAIXO.has(o.t)), ...p.objs.filter((o) => !POR_BAIXO.has(o.t))]
  for (const o of ordem) OBJ[o.t]?.(g, o.x * U, o.y * U, o.w * U, o.h * U, o.o)
  pintaParedes(g, arestas(p))
  if (comTokens) pintaTokens(ctx, p)
  ctx.restore()
}

/* ---------- MOLDES: AJUDANTES ---------- */

function kindPorta(p: Planta, chanceAberta = 0.25): () => string {
  return () => (p.r.chance(chanceAberta) ? 'aberto' : 'porta')
}

function semprePorta(): string {
  return 'porta'
}

function sobrepoe(l: Ret[], x: number, y: number, w: number, h: number, m: number): boolean {
  return l.some((s) => x < s.x + s.w + m && x + w + m > s.x && y < s.y + s.h + m && y + h + m > s.y)
}

function salasSoltas(p: Planta, n: number, lim: Area): Ret[] {
  const r = p.r
  const cands: Ret[] = []
  for (let t = 0; t < 500 && cands.length < n; t++) {
    const w = r.int(lim[0], lim[1])
    const h = r.int(lim[2], lim[3])
    const x = r.int(1, p.cols - w - 1)
    const y = r.int(1, p.rows - h - 1)
    if (!sobrepoe(cands, x, y, w, h, 2)) cands.push({ x, y, w, h })
  }
  return cands.sort((a, b) => a.x - b.x)
}

function espalha(p: Planta, n: number, tipo: (k: number) => string, marcaOcupado: boolean): void {
  const r = p.r
  for (let k = 0; k < n; k++) {
    const x = r.int(0, p.cols - 1)
    const y = r.int(0, p.rows - 1)
    if (p.ocup.get(x, y) || !mobLivre(p, x, y, 1, 1)) continue
    obj(p, tipo(k), x, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.22, s: k })
    if (marcaOcupado) p.ocup.set(x, y, true)
  }
}

function ultimoObj(p: Planta): Obj | undefined {
  return p.objs.at(-1)
}

const QUATRO: readonly Casa[] = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const VIZ4: readonly Casa[] = [[1, 0], [-1, 0], [0, 1], [0, -1]]

/* ---------- MASMORRA ---------- */

function salaDoChefe(p: Planta, s: Ret): void {
  if (s.w >= 6 && s.h >= 6) {
    const cantos: Casa[] = [[1, 1], [s.w - 2, 1], [1, s.h - 2], [s.w - 2, s.h - 2]]
    for (const [qx, qy] of cantos) obj(p, 'coluna', s.x + qx, s.y + qy, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.2 })
  }
  const meio = s.x + Math.floor(s.w / 2) - 1
  obj(p, 'tapete', meio, s.y + 1, 2, s.h - 2, { cor: '#5a1e1e' })
  obj(p, 'trono', meio, s.y, 2, 1)
  encosta(p, s, 'bau', 1, 1)
  marca(p, 'Sala do chefe', s.x + s.w / 2, s.y + s.h - 0.5, 'sangue')
  const e = lugar(p, s.x + 1, s.y + 1, s.w - 2, s.h - 2, 2)
  if (e) p.tokens.push({ nome: 'Chefe', x: e[0], y: e[1], npc: true, tam: 2 })
  naSala(p, s, 'Lacaio', 2)
}

const SALAS_MASMORRA: Record<string, (p: Planta, s: Ret) => void> = {
  deposito: (p, s) => {
    varios(p, s, 'caixote', p.r.int(2, 4), encosta)
    varios(p, s, 'barril', p.r.int(1, 3), encosta)
    if (p.r.chance(0.5)) naSala(p, s, 'Rato gigante', p.r.int(1, 2))
  },
  cripta: (p, s) => {
    const n = p.r.int(2, 4)
    for (let q = 0; q < n; q++) encosta(p, s, 'tumulo', 1, 2)
    varios(p, s, 'ossos', 2, noMeio)
    naSala(p, s, 'Esqueleto', p.r.int(2, 3))
  },
  guarda: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    varios(p, s, 'cadeira', 2, noMeio)
    encosta(p, s, 'estante', 1, 2)
    naSala(p, s, 'Goblin', p.r.int(2, 4))
  },
  tesouro: (p, s) => {
    encosta(p, s, 'bau', 1, 1)
    encosta(p, s, 'bau', 1, 1)
    const [cx, cy] = centro(s)
    marca(p, 'Armadilha', cx + 0.5, cy + 0.5, 'sangue')
  },
  templo: (p, s) => {
    encosta(p, s, 'altar', 2, 1)
    encosta(p, s, 'estatua', 1, 1)
    encosta(p, s, 'estatua', 1, 1)
    naSala(p, s, 'Cultista', p.r.int(1, 3))
  },
}

function armadilhaNoCorredor(p: Planta, corr: number): void {
  const livres: Casa[] = []
  cada(p, 0, 0, p.cols, p.rows, (x, y) => { if (p.zona.get(x, y) === corr && !p.mob.get(x, y)) livres.push([x, y]) })
  const a = p.r.pick(livres)
  if (a) marca(p, 'Armadilha', a[0] + 0.5, a[1] + 0.5, 'sangue')
}

function masmorra(r: Sorteio): Planta {
  const C = 36
  const R = 26
  const p = planta(C, R, 'rocha', r)
  rochaEm(p, 0, 0, C, R, 'rocha')
  const salas = salasSoltas(p, 9, [4, 8, 4, 7]).map((s) => sala(p, s.x, s.y, s.w, s.h, 'laje'))
  const corr = novaZona(p)
  const kp = kindPorta(p, 0.3)
  for (let i = 1; i < salas.length; i++) corredor(p, salas[i - 1] as Sala, salas[i] as Sala, corr, 'laje', 1, kp)
  const extra = salas.length > 3 ? salas[r.int(2, salas.length - 2)] : undefined
  if (salas[0] && extra) corredor(p, salas[0], extra, corr, 'laje', 1, kp)
  reservaPortas(p)
  const ent = salas[0]
  const chefe = salas.at(-1)
  if (!ent || !chefe) return p
  obj(p, 'escada', ent.x, ent.y, 1, 1)
  marca(p, 'Entrada', ent.x + 1.5, ent.y + 0.5, 'ouro')
  salaDoChefe(p, chefe)
  const tipos = r.mistura(['deposito', 'cripta', 'guarda', 'tesouro', 'templo', 'deposito', 'guarda'])
  salas.slice(1, -1).forEach((s, k) => SALAS_MASMORRA[tipos[k % tipos.length] ?? '']?.(p, s))
  armadilhaNoCorredor(p, corr)
  pjs(p, ent.x, ent.y, ent.w, ent.h)
  return p
}

/* ---------- TAVERNA ---------- */

const CADEIRAS_DA_MESA: readonly Casa[] = [[0, -1], [1, -1], [0, 1], [1, 1]]

function mesaDaTaverna(p: Planta, tx: number, ty: number): void {
  const r = p.r
  if (!r.chance(0.8) || !mobLivre(p, tx - 1, ty - 1, 3, 3)) return
  if (r.chance(0.5)) {
    obj(p, 'mesaRedonda', tx, ty, 1, 1)
    for (const [dx, dy] of QUATRO) if (r.chance(0.75)) obj(p, 'cadeira', tx + dx, ty + dy, 1, 1)
  } else if (mobLivre(p, tx - 1, ty - 1, 4, 3)) {
    obj(p, 'mesa', tx, ty, 2, 1)
    for (const [dx, dy] of CADEIRAS_DA_MESA) if (r.chance(0.7)) obj(p, 'cadeira', tx + dx, ty + dy, 1, 1)
  }
}

function mesasDaTaverna(p: Planta, hall: Sala, bh: number, bxb: number): void {
  for (let ty = hall.y + 3; ty < hall.y + bh - 3; ty += 3) {
    for (let tx = hall.x + 2; tx < bxb - 2; tx += 3) mesaDaTaverna(p, tx, ty)
  }
}

function taverna(r: Sorteio): Planta {
  const C = 30
  const R = 22
  const p = planta(C, R, 'terra', r)
  p.parede = 'madeira'
  poeChao(p, 0, R - 4, C, 4, 'calcada')
  const bw = r.int(22, 25)
  const bh = r.int(13, 14)
  const bx = Math.floor((C - bw) / 2)
  const by = 2
  const lw = r.int(6, 7)
  const kh = Math.floor(bh / 2)
  const hall = sala(p, bx, by, bw - lw, bh, 'madeira')
  const coz = sala(p, bx + bw - lw, by, lw, kh, 'pedra')
  const dep = sala(p, bx + bw - lw, by + kh, lw, bh - kh, 'madeira')
  portaSala(p, coz, 'o', r.int(1, kh - 2))
  portaSala(p, dep, 'n', r.int(1, lw - 2))
  const hx = r.int(3, hall.w - 5)
  portaSala(p, hall, 's', hx)
  portaSala(p, hall, 's', hx + 1)
  portaSala(p, coz, 'l', r.int(1, kh - 2))
  const fy = Math.floor(bh / 2) - 1
  obj(p, 'lareira', hall.x, hall.y + fy, 1, 2, { bloq: 'parede' })
  janelas(p, hall, 's', 4)
  janelas(p, dep, 'l', 3)
  portaSala(p, hall, 'o', 1, 'janela')
  portaSala(p, hall, 'o', bh - 2, 'janela')
  reservaPortas(p)
  const bxb = hall.x + hall.w - 3
  obj(p, 'balcao', bxb, hall.y + 1, 1, bh - 5, { bloq: 'janela' })
  for (let i = 0; i < bh - 5; i += 2) {
    if (mobLivre(p, hall.x + hall.w - 1, hall.y + 1 + i, 1, 1)) obj(p, 'barril', hall.x + hall.w - 1, hall.y + 1 + i, 1, 1)
  }
  obj(p, 'palco', hall.x + 1, hall.y, 3, 2)
  mesasDaTaverna(p, hall, bh, bxb)
  encosta(p, coz, 'fogao', 1, 1)
  encosta(p, coz, 'pia', 1, 1)
  noMeio(p, coz, 'mesa', 2, 1)
  encosta(p, coz, 'barril', 1, 1)
  varios(p, dep, 'caixote', 3, encosta)
  varios(p, dep, 'barril', 2, encosta)
  if (noMeio(p, dep, 'alcapao', 1, 1)) {
    const al = ultimoObj(p)
    if (al) marca(p, 'Alçapão para o porão', al.x + 0.5, al.y + 1.2)
  }
  poe(p, 'Taverneiro', [hall.x + hall.w - 2, hall.y + 1, 1, bh - 5], true)
  poe(p, 'Bardo', [hall.x + 1, hall.y, 3, 2], true)
  npcs(p, 'Cliente', 3, hall.x + 1, hall.y + 2, hall.w - 5, bh - 4)
  pjs(p, hall.x + hx - 1, hall.y + bh - 2, 4, 2)
  if (r.chance(0.5)) espelha(p)
  return p
}

/* ---------- VILA ---------- */

function portaParaRua(p: Planta, s: Ret, rx: number, ry: number): void {
  const lados: [Lado, number][] = [['n', Math.abs(s.y - ry)], ['s', Math.abs(s.y + s.h - ry)], ['o', Math.abs(s.x - rx)], ['l', Math.abs(s.x + s.w - rx)]]
  lados.sort((a, b) => a[1] - b[1])
  const [l0, l1, l2] = lados.map((l) => l[0])
  portaSala(p, s, l0 ?? 'n')
  janelas(p, s, l1 ?? 's', 3)
  janelas(p, s, l2 ?? 'o', 3)
}

type Vila = { casas: Sala[]; templo: Sala | null; ferreiro: Sala | null }

function casasDaVila(p: Planta, rx: number, ry: number): Vila {
  const r = p.r
  const v: Vila = { casas: [], templo: null, ferreiro: null }
  for (let t = 0; t < 600 && v.casas.length < 9; t++) {
    const grande = !v.templo
    const w = grande ? r.int(7, 8) : r.int(4, 6)
    const h = grande ? r.int(6, 7) : r.int(4, 5)
    const x = r.int(1, p.cols - w - 1)
    const y = r.int(1, p.rows - h - 1)
    if (!livre(p, x, y, w, h, 1)) continue
    const s = grande ? sala(p, x, y, w, h, 'pedra', { est: 'pedra' }) : sala(p, x, y, w, h, 'madeira')
    ocupa(p, x - 1, y - 1, w + 2, h + 2)
    portaParaRua(p, s, rx, ry)
    if (grande) v.templo = s
    else if (v.ferreiro) v.casas.push(s)
    else v.ferreiro = s
  }
  return v
}

function mobiliaVila(p: Planta, v: Vila): void {
  const r = p.r
  const t = v.templo
  const f = v.ferreiro
  if (t) {
    encosta(p, t, 'altar', 2, 1)
    for (let b = 0; b < 3; b++) noMeio(p, t, 'mesa', 2, 1)
    marca(p, 'Templo', t.x + t.w / 2, t.y - 0.4, 'ouro')
    naSala(p, t, 'Sacerdote', 1)
  }
  if (f) {
    encosta(p, f, 'lareira', 1, 1, { bloq: 'parede' })
    noMeio(p, f, 'bigorna', 1, 1)
    encosta(p, f, 'barril', 1, 1)
    marca(p, 'Ferreiro', f.x + f.w / 2, f.y - 0.4, 'ouro')
    naSala(p, f, 'Ferreiro', 1)
  }
  for (const s of v.casas) {
    encosta(p, s, 'cama', 1, 2, { cor: r.um(['#7a2e2e', '#2e4a7a', '#4a6a2e']) })
    noMeio(p, s, 'mesa', 1, 1)
    if (r.chance(0.5)) encosta(p, s, 'barril', 1, 1)
  }
}

function vila(r: Sorteio): Planta {
  const C = 40
  const R = 30
  const p = planta(C, R, 'grama', r)
  p.parede = 'madeira'
  const cx = r.int(17, 22)
  const cy = r.int(13, 16)
  const pw = r.int(4, 5)
  const ph = r.int(3, 4)
  const rx = cx + r.int(-1, 1)
  const ry = cy + r.int(-1, 1)
  poeChao(p, rx - 1, 0, 2, R, 'terra')
  poeChao(p, 0, ry - 1, C, 2, 'terra')
  ocupa(p, rx - 1, 0, 2, R)
  ocupa(p, 0, ry - 1, C, 2)
  poeChao(p, cx - pw, cy - ph, pw * 2, ph * 2, 'calcada')
  ocupa(p, cx - pw, cy - ph, pw * 2, ph * 2)
  obj(p, 'poco', cx - 1, cy - 1, 2, 2, { bloq: 'janela', forma: 'circ', folga: 0.25 })
  const v = casasDaVila(p, rx, ry)
  reservaPortas(p)
  mobiliaVila(p, v)
  for (let k = 0; k < 3; k++) {
    const bx = cx - pw + 1 + k * Math.max(2, Math.floor((pw * 2) / 3))
    if (mobLivre(p, bx, cy - ph, 2, 1)) obj(p, 'barraca', bx, cy - ph, 2, 1, { bloq: 'janela' })
  }
  espalha(p, 70, () => (r.chance(0.7) ? 'arvore' : 'arbusto'), true)
  if (mobLivre(p, rx + 1, 2, 1, 2)) obj(p, 'carroca', rx + 1, 2, 1, 2, { bloq: 'janela' })
  npcs(p, 'Guarda', 2, cx - pw, cy - ph, pw * 2, ph * 2)
  npcs(p, 'Mercador', 1, cx - pw, cy - ph, pw * 2, ph * 2)
  npcs(p, 'Aldeão', 2, cx - pw - 2, cy - ph - 2, pw * 2 + 4, ph * 2 + 4)
  pjs(p, 0, ry - 1, 4, 2)
  return p
}

/* ---------- CAVERNA ---------- */

function rochaEmVolta(g: Grade<boolean>, x: number, y: number): number {
  let n = 0
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) if (!g.get(x + i, y + j)) n++
  }
  return n
}

function grutaCrua(C: number, R: number, r: Sorteio): Grade<boolean> {
  let g = new Grade(C, R, false)
  for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) g.set(x, y, r.chance(0.56))
  for (let it = 0; it < 4; it++) {
    const n = new Grade(C, R, false)
    for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) n.set(x, y, rochaEmVolta(g, x, y) < 5)
    g = n
  }
  return g
}

function regiao(g: Grade<boolean>, vis: Grade<boolean>, x0: number, y0: number): Casa[] {
  const fila: Casa[] = [[x0, y0]]
  const reg: Casa[] = []
  vis.set(x0, y0, true)
  for (let c = fila.pop(); c; c = fila.pop()) {
    reg.push(c)
    for (const [dx, dy] of VIZ4) {
      const nx = c[0] + dx
      const ny = c[1] + dy
      if (g.get(nx, ny) && !vis.get(nx, ny)) {
        vis.set(nx, ny, true)
        fila.push([nx, ny])
      }
    }
  }
  return reg
}

function maiorRegiao(g: Grade<boolean>): Casa[] {
  const vis = new Grade(g.cols, g.rows, false)
  let maior: Casa[] = []
  for (let y = 1; y < g.rows - 1; y++) {
    for (let x = 1; x < g.cols - 1; x++) {
      if (g.get(x, y) && !vis.get(x, y)) {
        const reg = regiao(g, vis, x, y)
        if (reg.length > maior.length) maior = reg
      }
    }
  }
  return maior
}

function maisLonge(p: Planta, ini: Casa, chao: number): Casa {
  const dist = new Map<string, number>([[ini.join(','), 0]])
  const fila: Casa[] = [ini]
  let longe = ini
  let dLonge = 0
  for (const c of fila) {
    const d0 = dist.get(c.join(',')) ?? 0
    if (d0 > dLonge) { longe = c; dLonge = d0 }
    for (const [dx, dy] of VIZ4) {
      const nx = c[0] + dx
      const ny = c[1] + dy
      const k = nx + ',' + ny
      if (dentro(p, nx, ny) && p.zona.get(nx, ny) === chao && !dist.has(k)) {
        dist.set(k, d0 + 1)
        fila.push([nx, ny])
      }
    }
  }
  return longe
}

function rioDaGruta(p: Planta, chao: number): void {
  const ry = p.r.int(8, p.rows - 9)
  const fase = p.r.entre(0, 6)
  for (let x = 0; x < p.cols; x++) {
    const y0 = Math.round(ry + Math.sin(x * 0.25 + fase) * 3)
    cada(p, x, y0, 1, 2, (i, j) => { if (p.zona.get(i, j) === chao) p.mat.set(i, j, 'agua') })
  }
}

function larga(p: Planta, c: Casa, chao: number): boolean {
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) if (p.zona.get(c[0] + i, c[1] + j) !== chao) return false
  }
  return p.mat.get(c[0], c[1]) !== 'agua'
}

function poeSoltos(p: Planta, lugares: Casa[], t: string, o?: OpcObj): void {
  for (const c of lugares) if (mobLivre(p, c[0], c[1], 1, 1)) obj(p, t, c[0], c[1], 1, 1, o)
}

function mina(p: Planta, ent: Casa, chao: number, largas: Casa[]): void {
  const tx = ent[0] + 1
  const ty = ent[1]
  for (let q = 0; q < 10 && dentro(p, tx + q, ty) && p.zona.get(tx + q, ty) === chao; q++) {
    if (!p.mob.get(tx + q, ty)) obj(p, 'trilho', tx + q, ty, 1, 1)
  }
  poeSoltos(p, p.r.mistura(largas).slice(0, 3), 'carrinho')
  poeSoltos(p, p.r.mistura(largas).slice(0, 4), 'caixote')
}

function caverna(r: Sorteio): Planta {
  const C = 40
  const R = 30
  let reg: Casa[] = []
  for (let tent = 0; tent < 6 && reg.length <= C * R * 0.3; tent++) reg = maiorRegiao(grutaCrua(C, R, r))
  const p = planta(C, R, 'rocha', r)
  p.parede = 'rocha'
  rochaEm(p, 0, 0, C, R, 'rocha')
  const chao = novaZona(p)
  const ehMina = r.chance(0.5)
  const piso = ehMina ? 'terra' : 'laje'
  for (const [x, y] of reg) { p.zona.set(x, y, chao); p.mat.set(x, y, piso) }
  let ent: Casa = reg[0] ?? [1, Math.floor(R / 2)]
  for (const c of reg) if (c[0] < ent[0]) ent = c
  cada(p, 0, ent[1], ent[0] + 1, ent[1] + 1 < R - 1 ? 2 : 1, (i, j) => { p.zona.set(i, j, chao); p.mat.set(i, j, piso) })
  const longe = maisLonge(p, [0, ent[1]], chao)
  rioDaGruta(p, chao)
  const largas = reg.filter((c) => larga(p, c, chao))
  r.mistura(largas).slice(0, 9).forEach((c, i) => {
    if (Math.abs(c[0] - ent[0]) + Math.abs(c[1] - ent[1]) > 4) poeSoltos(p, [c], 'rocha', { bloq: 'parede', forma: 'circ', folga: 0.2, s: i })
  })
  if (ehMina) mina(p, ent, chao, largas)
  const agua = reg.filter((c) => p.mat.get(c[0], c[1]) === 'agua')
  const ag = agua[Math.floor(agua.length / 2)]
  if (ag) marca(p, 'Água rasa: terreno difícil', ag[0] + 0.5, ag[1] + 0.5, 'aviso')
  marca(p, 'Covil', longe[0] + 0.5, longe[1] - 0.3, 'sangue')
  npcs(p, 'Criatura da caverna', 1, longe[0] - 2, longe[1] - 2, 5, 5)
  r.mistura(largas).slice(0, 3).forEach((c, i) => poe(p, 'Habitante da gruta ' + (i + 1), [c[0], c[1], 1, 1], true))
  pjs(p, 0, ent[1], 4, 2)
  return p
}

/* ---------- CASTELO ---------- */

const ALAS_DO_CASTELO: Record<string, (p: Planta, s: Sala) => void> = {
  guarda: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    varios(p, s, 'cadeira', 3, noMeio)
    encosta(p, s, 'estante', 1, 2)
    naSala(p, s, 'Guarda', 2)
    marca(p, 'Guarda', s.x + s.w / 2, s.y + 0.5)
  },
  arsenal: (p, s) => {
    encosta(p, s, 'estante', 1, 3)
    encosta(p, s, 'estante', 1, 3)
    varios(p, s, 'bau', 2, encosta)
    marca(p, 'Arsenal', s.x + s.w / 2, s.y + 0.5)
  },
  biblioteca: (p, s) => {
    for (let k = 0; k < 4; k++) encosta(p, s, 'estante', 1, 2)
    noMeio(p, s, 'mesa', 2, 1)
    naSala(p, s, 'Conselheiro', 1)
    marca(p, 'Biblioteca', s.x + s.w / 2, s.y + 0.5)
  },
  capela: (p, s) => {
    encosta(p, s, 'altar', 2, 1)
    varios(p, s, 'vaso', 2, encosta)
    marca(p, 'Capela', s.x + s.w / 2, s.y + 0.5)
  },
}

function castelo(r: Sorteio): Planta {
  const C = 34
  const R = 28
  const p = planta(C, R, 'grama', r)
  p.parede = 'pedra'
  const x0 = 2
  const y0 = 2
  const sw = r.int(6, 7)
  const hw = r.int(12, 14)
  const W = sw * 2 + hw
  const xH = x0 + sw
  const topo = y0
  const alt = R - y0 - 7
  const atr = 4
  const salao = sala(p, xH, topo, hw, alt, 'laje')
  const atrio = sala(p, xH, topo + alt, hw, atr, 'pedra')
  const h1 = Math.floor(alt / 2)
  const esq1 = sala(p, x0, topo, sw, h1, 'pedra')
  const esq2 = sala(p, x0, topo + h1, sw, alt - h1 + atr, 'madeira')
  const dir1 = sala(p, xH + hw, topo, sw, h1, 'madeira')
  const dir2 = sala(p, xH + hw, topo + h1, sw, alt - h1 + atr, 'pedra')
  poeChao(p, x0, topo + alt + atr, W, R - (topo + alt + atr), 'calcada')
  const meio = Math.floor(hw / 2)
  portaSala(p, atrio, 's', meio - 1)
  portaSala(p, atrio, 's', meio)
  for (const d of [-1, 0, -2, 1]) portaSala(p, salao, 's', meio + d, 'aberto')
  portaSala(p, esq1, 'l', r.int(1, h1 - 2))
  portaSala(p, dir1, 'o', r.int(1, h1 - 2))
  portaSala(p, esq2, 'l', r.int(1, esq2.h - 2))
  portaSala(p, dir2, 'o', r.int(1, dir2.h - 2))
  portaSala(p, esq1, 's', r.int(1, sw - 2))
  portaSala(p, dir1, 's', r.int(1, sw - 2))
  janelas(p, esq1, 'o', 3)
  janelas(p, dir1, 'l', 3)
  janelas(p, esq2, 'o', 4)
  janelas(p, dir2, 'l', 4)
  reservaPortas(p)
  obj(p, 'estrado', salao.x + meio - 3, salao.y, 6, 2)
  obj(p, 'trono', salao.x + meio - 1, salao.y, 2, 1)
  obj(p, 'tapete', salao.x + meio - 1, salao.y + 2, 2, alt - 2, { cor: '#6e2323' })
  for (let y = salao.y + 3; y < salao.y + alt - 1; y += 3) {
    obj(p, 'coluna', salao.x + 2, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.2 })
    obj(p, 'coluna', salao.x + hw - 3, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.2 })
  }
  const tipos = r.mistura(['guarda', 'arsenal', 'biblioteca', 'capela'])
  for (const [i, s] of [esq1, esq2, dir1, dir2].entries()) ALAS_DO_CASTELO[tipos[i] ?? 'capela']?.(p, s)
  varios(p, atrio, 'vaso', 2, encosta)
  p.tokens.push({ nome: 'Monarca', x: salao.x + meio - 1, y: salao.y + 1, npc: true, tam: 1 })
  p.mob.set(salao.x + meio - 1, salao.y + 1, true)
  npcs(p, 'Guarda real', 2, salao.x + meio - 3, salao.y + 1, 6, 3)
  npcs(p, 'Sentinela', 2, atrio.x, atrio.y, atrio.w, atrio.h)
  pjs(p, atrio.x + meio - 3, R - 3, 6, 3)
  return p
}

/* ---------- ESTRADA ---------- */

function emY(cy: readonly number[], x: number): number {
  return cy[x] ?? 0
}

function estradaSinuosa(p: Planta): number[] {
  const r = p.r
  const bas = r.int(10, 15)
  const A = r.entre(2, 4)
  const f = r.entre(0.12, 0.22)
  const fase = r.entre(0, 6)
  const cy: number[] = []
  for (let x = 0; x < p.cols; x++) {
    const y = Math.round(bas + Math.sin(x * f + fase) * A)
    cy.push(y)
    poeChao(p, x, y - 1, 1, 3, 'terra')
    ocupa(p, x, y - 2, 1, 5)
  }
  return cy
}

function rioComPonte(p: Planta, cy: number[]): void {
  const rio = p.r.int(24, 30)
  for (let y = 0; y < p.rows; y++) {
    poeChao(p, rio, y, 2, 1, 'agua')
    ocupa(p, rio - 1, y, 4, 1)
  }
  poeChao(p, rio, emY(cy, rio) - 1, 2, 3, 'madeira')
  marca(p, 'Ponte', rio + 1, emY(cy, rio) - 1.6, 'ouro', true)
}

function temArvoreEm(p: Planta, x: number, y: number, raio: number): boolean {
  return p.objs.some((o) => o.t === 'arvore' && Math.abs(Math.floor(o.x) - x) <= raio && Math.abs(Math.floor(o.y) - y) <= raio)
}

function mata(p: Planta, n: number): void {
  const r = p.r
  for (let k = 0; k < n; k++) {
    const x = r.int(0, p.cols - 1)
    const y = r.int(0, p.rows - 1)
    const pula = p.ocup.get(x, y) || !mobLivre(p, x, y, 1, 1) || (temArvoreEm(p, x, y, 1) && r.chance(0.6))
    if (pula) continue
    const t = r.chance(0.82) ? 'arvore' : 'arbusto'
    obj(p, r.chance(0.1) ? 'rocha' : t, x, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.22, s: k })
  }
}

function bandidos(p: Planta, cy: number[], mx: number): void {
  const esconde: Casa[] = []
  cada(p, mx - 5, 0, 12, p.rows, (x, y) => {
    const d = Math.abs(y - emY(cy, x))
    if (!p.mob.get(x, y) && d >= 3 && d <= 6 && temArvoreEm(p, x, y, 1)) esconde.push([x, y])
  })
  p.r.mistura(esconde).slice(0, 5).forEach((c, i) => {
    p.mob.set(c[0], c[1], true)
    p.tokens.push({ nome: i === 0 ? 'Líder dos bandidos' : 'Bandido ' + i, x: c[0], y: c[1], npc: true, tam: 1 })
  })
}

function estrada(r: Sorteio): Planta {
  const p = planta(40, 26, 'grama', r)
  const cy = estradaSinuosa(p)
  if (r.chance(0.5)) rioComPonte(p, cy)
  mata(p, 170)
  const mx = r.int(16, 22)
  const ym = emY(cy, mx)
  obj(p, 'carroca', mx, ym - 1, 2, 1, { bloq: 'janela' })
  marca(p, 'Carroça tombada', mx + 1, ym - 1.5, 'aviso')
  poe(p, 'Viajante ferido', [mx - 1, ym - 1, 3, 3], true)
  bandidos(p, cy, mx)
  marca(p, 'Emboscada', mx + 1, ym + 2.2, 'sangue')
  pjs(p, 0, emY(cy, 0) - 1, 4, 3)
  if (r.chance(0.5)) espelha(p)
  return p
}

/* ---------- ACAMPAMENTO ---------- */

type Elipse = { cx: number; cy: number; ex: number; ey: number }

function clareira(p: Planta, { cx, cy, ex, ey }: Elipse): void {
  cada(p, 0, 0, p.cols, p.rows, (x, y) => {
    const d = ((x + 0.5 - cx) / ex) ** 2 + ((y + 0.5 - cy) / ey) ** 2
    if (d >= 1) return
    p.mat.set(x, y, d < 0.55 || hash(x, y, 4) < 0.5 ? 'terra' : 'grama')
    p.ocup.set(x, y, true)
  })
}

function barracasEmRoda(p: Planta, { cx, cy, ex, ey }: Elipse): void {
  const r = p.r
  const n = r.int(4, 6)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r.entre(-0.2, 0.2)
    const bx = Math.round(cx + Math.cos(a) * (ex - 3)) - 1
    const by = Math.round(cy + Math.sin(a) * (ey - 2.5)) - 1
    if (mobLivre(p, bx, by, 2, 2)) obj(p, 'barraca', bx, by, 2, 2, { bloq: 'parede' })
  }
}

function acampamento(r: Sorteio): Planta {
  const p = planta(34, 26, 'grama', r)
  const el: Elipse = { cx: r.int(15, 18), cy: r.int(11, 14), ex: r.int(8, 10), ey: r.int(6, 8) }
  const { cx, cy, ex, ey } = el
  clareira(p, el)
  obj(p, 'fogueira', cx - 1, cy - 1, 2, 2, { bloq: 'janela', forma: 'circ', folga: 0.35 })
  marca(p, 'Fogueira', cx, cy + 1.4, 'ouro')
  for (const ty of [cy - 2, cy + 1]) if (mobLivre(p, cx - 1, ty, 2, 1)) obj(p, 'tronco', cx - 1, ty, 2, 1)
  barracasEmRoda(p, el)
  espalha(p, 90, () => (r.chance(0.85) ? 'arvore' : 'rocha'), false)
  const vx = cx + ex - 3
  const vy = cy - ey + 2
  const cavalos: [string, number][] = [['#7a5a3a', 0], ['#4a3220', 2]]
  for (const [cor, dx] of cavalos) if (mobLivre(p, vx + dx, vy, 2, 1)) obj(p, 'animal', vx + dx, vy, 2, 1, { cor })
  if (mobLivre(p, cx - ex + 2, cy + ey - 3, 2, 1)) obj(p, 'carroca', cx - ex + 2, cy + ey - 3, 2, 1, { bloq: 'janela' })
  varios(p, { x: cx - 4, y: cy - 3, w: 8, h: 6 }, 'caixote', 2, noMeio)
  npcs(p, 'Sentinela', 2, cx - ex, cy - ey, ex * 2, 2)
  npcs(p, 'Acampado', 3, cx - 3, cy - 3, 6, 6)
  pjs(p, 0, cy - 2, 3, 4)
  return p
}

/* ---------- NAVIO ---------- */

function casco(p: Planta, x0: number, y0: number, L: number, B: number, proa: number): void {
  const conves = novaZona(p, { borda: 'janela', est: 'amurada' })
  const meio = y0 + B / 2
  for (let x = x0; x < x0 + L; x++) {
    const resta = x0 + L - 1 - x
    const hw = resta < proa ? Math.max(0.6, (B / 2) * Math.sqrt((resta + 0.5) / proa)) : B / 2
    const ya = Math.ceil(meio - hw - 0.01)
    const yb = Math.floor(meio + hw + 0.01)
    cada(p, x, ya, 1, yb - ya, (i, j) => {
      p.zona.set(i, j, conves)
      p.mat.set(i, j, 'madeira')
      p.ocup.set(i, j, true)
    })
  }
}

function canhoes(p: Planta, de: number, ate: number, y0: number, B: number): void {
  for (let cx = de; cx < ate; cx += 3) {
    if (mobLivre(p, cx, y0, 1, 1)) obj(p, 'canhao', cx, y0, 1, 1, { rot: 0 })
    if (mobLivre(p, cx, y0 + B - 1, 1, 1)) obj(p, 'canhao', cx, y0 + B - 1, 1, 1, { rot: Math.PI })
  }
}

function cais(p: Planta, px: number, y0: number): void {
  const r = p.r
  poeChao(p, 0, 0, p.cols, 2, 'madeira')
  poeChao(p, px, 2, 3, y0 - 2, 'madeira')
  porta(p, px, y0, 'n', 'aberto')
  porta(p, px + 1, y0, 'n', 'aberto')
  for (let k = 0; k < 3; k++) {
    const bx = r.int(0, p.cols - 1)
    if (mobLivre(p, bx, 0, 1, 1)) obj(p, 'barril', bx, 0, 1, 1)
  }
  pjs(p, px - 2, 0, 7, 2)
}

function navio(r: Sorteio): Planta {
  const p = planta(40, 20, 'agua', r)
  p.parede = 'madeira'
  const x0 = r.int(3, 5)
  const L = r.int(28, 31)
  const y0 = r.int(5, 6)
  const B = 9
  const proa = 7
  const cyM = y0 + Math.floor(B / 2)
  casco(p, x0, y0, L, B, proa)
  const cab = sala(p, x0, y0 + 1, r.int(5, 6), B - 2, 'madeira')
  portaSala(p, cab, 'l', Math.floor((B - 2) / 2))
  janelas(p, cab, 'o', 2)
  obj(p, 'mesa', cab.x + 1, cab.y + 2, 2, 1)
  encosta(p, cab, 'bau', 1, 1)
  encosta(p, cab, 'cama', 1, 2, { cor: '#2e4a7a' })
  marca(p, 'Cabine do capitão', cab.x + cab.w / 2, cab.y - 0.3, 'ouro')
  reservaPortas(p)
  obj(p, 'leme', cab.x + cab.w, cyM - 1, 1, 1)
  const mastros = [x0 + Math.floor(L * 0.38), x0 + Math.floor(L * 0.62)]
  if (r.chance(0.5)) mastros.push(x0 + Math.floor(L * 0.82))
  for (const mx of mastros) obj(p, 'mastro', mx, cyM, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.25 })
  canhoes(p, cab.x + cab.w + 2, x0 + L - proa, y0, B)
  const hx = x0 + Math.floor(L * 0.5)
  if (mobLivre(p, hx, cyM - 2, 2, 1)) {
    obj(p, 'alcapao', hx, cyM - 2, 2, 1)
    marca(p, 'Escotilha do porão', hx + 1, cyM - 2.4)
  }
  const conv: Ret = { x: cab.x + cab.w + 1, y: y0 + 1, w: L - cab.w - proa, h: B - 2 }
  varios(p, conv, 'barril', r.int(2, 4), noMeio)
  varios(p, conv, 'caixote', r.int(2, 4), noMeio)
  const comCais = r.chance(0.55)
  if (comCais) cais(p, x0 + Math.floor(L * 0.45), y0)
  poe(p, 'Capitão', [cab.x, cab.y, cab.w, cab.h], true)
  poe(p, 'Imediato', [cab.x + cab.w, y0, 2, B], true)
  npcs(p, 'Marinheiro', 3, conv.x, conv.y, conv.w, conv.h)
  if (!comCais) pjs(p, x0 + L - proa - 4, y0 + 2, 4, B - 4)
  return p
}

/* ---------- CASA E MANSAO ---------- */

type Divisao = { folhas: Ret[]; portas: { v: boolean; x: number; y: number }[] }

function divide(p: Planta, q: Ret, min: number, acc: Divisao): void {
  const { x, y, w, h } = q
  const podeV = w >= min * 2
  const podeH = h >= min * 2
  const para = (!podeV && !podeH) || acc.folhas.length + 1 >= 8 || (w * h < min * min * 2.2 && p.r.chance(0.6))
  if (para) { acc.folhas.push({ x, y, w, h }); return }
  const vert = podeV && (!podeH || w > h || (w === h && p.r.chance(0.5)))
  if (vert) {
    const k = p.r.int(min, w - min)
    divide(p, { x, y, w: k, h }, min, acc)
    divide(p, { x: x + k, y, w: w - k, h }, min, acc)
    acc.portas.push({ v: true, x: x + k, y: y + p.r.int(0, h - 1) })
  } else {
    const k = p.r.int(min, h - min)
    divide(p, { x, y, w, h: k }, min, acc)
    divide(p, { x, y: y + k, w, h: h - k }, min, acc)
    acc.portas.push({ v: false, x: x + p.r.int(0, w - 1), y: y + k })
  }
}

const PISO_DO_COMODO: Record<string, string> = { sala: 'madeira', cozinha: 'piso', banheiro: 'azulejo', quarto: 'madeira', jantar: 'madeira', escritorio: 'carpete' }

function comodos(p: Planta, q: Ret, tipos: readonly string[]): Sala[] {
  const acc: Divisao = { folhas: [], portas: [] }
  divide(p, q, 4, acc)
  acc.folhas.sort((a, b) => b.w * b.h - a.w * a.h)
  const salas = acc.folhas.map((f, i) => {
    const tp = tipos[Math.min(i, tipos.length - 1)] ?? 'quarto'
    const s: Sala = sala(p, f.x, f.y, f.w, f.h, PISO_DO_COMODO[tp] ?? 'madeira')
    s.tipo = tp
    return s
  })
  for (const d of acc.portas) p.portas.set((d.v ? 'v:' : 'h:') + d.x + ':' + d.y, 'porta')
  return salas
}

const MOBILIA_DA_CASA: Record<string, (p: Planta, s: Sala) => void> = {
  sala: (p, s) => {
    obj(p, 'tapete', s.x + 1, s.y + 1, Math.max(1, s.w - 2), Math.max(1, s.h - 2), { cor: '#4a3a5a' })
    encosta(p, s, 'sofa', 2, 1, { cor: p.r.um(['#4a5a7a', '#6a3a3a', '#4a6a4a']) })
    encosta(p, s, 'lareira', 1, 1, { bloq: 'parede' })
    encosta(p, s, 'estante', 2, 1)
    varios(p, s, 'vaso', 1, encosta)
  },
  cozinha: (p, s) => {
    encosta(p, s, 'fogao', 1, 1)
    encosta(p, s, 'pia', 1, 1)
    encosta(p, s, 'bancada', 2, 1)
    noMeio(p, s, 'mesa', 1, 1)
  },
  jantar: (p, s) => {
    noMeio(p, s, 'mesa', Math.max(2, s.w - 3), 1)
    encosta(p, s, 'estante', 2, 1)
  },
  banheiro: (p, s) => {
    encosta(p, s, 'banheira', 2, 1)
    encosta(p, s, 'pia', 1, 1)
  },
  escritorio: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    encosta(p, s, 'estante', 2, 1)
    encosta(p, s, 'estante', 2, 1)
  },
  quarto: (p, s) => {
    encosta(p, s, 'cama', 1, 2, { cor: p.r.um(['#7a2e2e', '#2e4a7a', '#4a6a2e', '#6a5a2e']) })
    encosta(p, s, 'bau', 1, 1)
    encosta(p, s, 'estante', 1, 1)
  },
}

function mobiliaCasa(p: Planta, s: Sala): void {
  const fn = MOBILIA_DA_CASA[s.tipo ?? ''] ?? MOBILIA_DA_CASA.quarto
  fn?.(p, s)
}

function portaDaFrente(p: Planta, salas: Sala[], yBase: number): Casa {
  const na = salas.filter((s) => s.y + s.h === yBase)
  const s = na.find((x) => x.tipo === 'sala') ?? na[0] ?? salas[0]
  if (!s) return [0, yBase]
  const pos = Math.floor(s.w / 2)
  portaSala(p, s, 's', pos)
  return [s.x + pos, s.y + s.h]
}

function janelasExternas(p: Planta, salas: Sala[], q: Ret): void {
  for (const s of salas) {
    if (s.tipo === 'banheiro') continue
    if (s.y === q.y) janelas(p, s, 'n', 3)
    if (s.x === q.x) janelas(p, s, 'o', 3)
    if (s.x + s.w === q.x + q.w) janelas(p, s, 'l', 3)
    if (s.y + s.h === q.y + q.h) janelas(p, s, 's', 4)
  }
}

function mansao(r: Sorteio): Planta {
  const C = 32
  const R = 24
  const p = planta(C, R, 'grama', r)
  p.parede = 'tijolo'
  const jardim = novaZona(p, { borda: 'janela', est: 'cerca' })
  cada(p, 1, 1, C - 2, R - 2, (x, y) => p.zona.set(x, y, jardim))
  const w = r.int(20, 24)
  const h = r.int(13, 15)
  const q: Ret = { x: Math.floor((C - w) / 2), y: 2, w, h }
  const salas = comodos(p, q, ['sala', 'jantar', 'cozinha', 'quarto', 'quarto', 'escritorio', 'banheiro', 'quarto'])
  const [fx, fy] = portaDaFrente(p, salas, q.y + h)
  janelasExternas(p, salas, q)
  porta(p, fx, R - 2, 's', 'aberto')
  poeChao(p, fx, fy, 1, R - fy, 'calcada')
  reservaPortas(p)
  for (const s of salas) mobiliaCasa(p, s)
  const porao = r.pick(salas.filter((s) => s.tipo !== 'banheiro'))
  if (porao && encosta(p, porao, 'escada', 1, 2)) {
    const es = ultimoObj(p)
    if (es) marca(p, 'Escada para o porão', es.x + 0.5, es.y + es.h + 0.3, 'sangue')
  }
  for (let k = 0; k < 40; k++) {
    const ax = r.int(1, C - 2)
    const ay = r.int(1, R - 2)
    if (p.zona.get(ax, ay) === jardim && p.mat.get(ax, ay) === 'grama' && mobLivre(p, ax, ay, 1, 1)) {
      obj(p, r.chance(0.6) ? 'arbusto' : 'arvore', ax, ay, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.25 })
    }
  }
  const sl = salas.find((s) => s.tipo === 'sala') ?? salas[0]
  if (sl) naSala(p, sl, 'Morador', 1)
  if (porao) naSala(p, porao, 'Figura misteriosa', 1)
  pjs(p, fx - 2, R - 3, 5, 2)
  if (r.chance(0.5)) espelha(p)
  return p
}

/* ---------- FAZENDA ---------- */

function casaDaFazenda(p: Planta, q: Casa, cy: number): Sala[] {
  const r = p.r
  const hx = q[0] + 1
  const hy = q[1] + 1
  const salas = comodos(p, { x: hx, y: hy, w: r.int(10, 12), h: r.int(8, 9) }, ['sala', 'cozinha', 'quarto', 'quarto', 'banheiro'])
  ocupa(p, hx - 1, hy - 1, 14, 11)
  const hh = salas.reduce((m, s) => Math.max(m, s.y + s.h), 0) - hy
  const ww = salas.reduce((m, s) => Math.max(m, s.x + s.w), 0) - hx
  const lado: Lado = hy < cy ? 's' : 'n'
  const sf = salas.find((s) => (lado === 's' ? s.y + s.h === hy + hh : s.y === hy)) ?? salas[0]
  if (sf) portaSala(p, sf, lado)
  janelasExternas(p, salas, { x: hx, y: hy, w: ww, h: hh })
  return salas
}

function fazenda(r: Sorteio): Planta {
  const C = 40
  const R = 30
  const p = planta(C, R, 'grama', r)
  p.parede = 'madeira'
  const quad = r.mistura<Casa>([[1, 1], [21, 1], [1, 16], [21, 16]])
  const qd = (i: number): Casa => quad[i] ?? [1, 1]
  const cx = Math.floor(C / 2)
  const cy = Math.floor(R / 2)
  poeChao(p, 0, cy - 1, C, 2, 'terra')
  poeChao(p, cx - 1, 0, 2, R, 'terra')
  ocupa(p, 0, cy - 1, C, 2)
  ocupa(p, cx - 1, 0, 2, R)
  const salas = casaDaFazenda(p, qd(0), cy)
  const bw = r.int(9, 11)
  const bh = r.int(7, 8)
  const bx = qd(1)[0] + 1
  const by = qd(1)[1] + 1
  const celeiro = sala(p, bx, by, bw, bh, 'palha')
  ocupa(p, bx - 1, by - 1, bw + 2, bh + 2)
  const lc: Lado = by < cy ? 's' : 'n'
  const pc = Math.floor(bw / 2) - 1
  portaSala(p, celeiro, lc, pc, 'aberto')
  portaSala(p, celeiro, lc, pc + 1, 'aberto')
  const cw = r.int(8, 10)
  const ch = r.int(6, 7)
  const kx = qd(2)[0] + 1
  const ky = qd(2)[1] + 1
  const curral = sala(p, kx, ky, cw, ch, 'terra', { borda: 'janela', est: 'cerca' })
  ocupa(p, kx - 1, ky - 1, cw + 2, ch + 2)
  portaSala(p, curral, ky < cy ? 's' : 'n', Math.floor(cw / 2), 'aberto')
  const fw = r.int(12, 15)
  const fh = r.int(8, 10)
  const fx = qd(3)[0] + 1
  const fy = qd(3)[1] + 1
  poeChao(p, fx, fy, fw, fh, 'plantacao')
  ocupa(p, fx, fy, fw, fh)
  marca(p, 'Plantação', fx + fw / 2, fy - 0.3, 'ok')
  reservaPortas(p)
  for (const s of salas) mobiliaCasa(p, s)
  for (let i = 0; i < 4; i++) encosta(p, celeiro, 'feno', 1, 1)
  noMeio(p, celeiro, 'carroca', 2, 1, { bloq: 'janela' })
  encosta(p, celeiro, 'caixote', 1, 1)
  for (let a = 0; a < r.int(3, 5); a++) {
    noMeio(p, curral, 'animal', 2, 1, { cor: r.um(['#6b4a2e', '#d8d2c4', '#2e2a26']), rot: r.chance(0.5) ? 0 : Math.PI })
  }
  p.mob.set(fx + Math.floor(fw / 2), fy + Math.floor(fh / 2), false)
  obj(p, 'espantalho', fx + Math.floor(fw / 2), fy + Math.floor(fh / 2), 1, 1)
  if (mobLivre(p, cx + 1, cy + 1, 1, 1)) obj(p, 'poco', cx + 1, cy + 1, 1, 1, { bloq: 'janela', forma: 'circ', folga: 0.2 })
  for (let k = 0; k < 60; k++) {
    const ax = r.int(0, C - 1)
    const ay = r.int(0, R - 1)
    if (!p.ocup.get(ax, ay) && mobLivre(p, ax, ay, 1, 1)) {
      obj(p, 'arvore', ax, ay, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.22 })
      p.ocup.set(ax, ay, true)
    }
  }
  const sl = salas.find((s) => s.tipo === 'sala') ?? salas[0]
  if (sl) naSala(p, sl, 'Fazendeiro', 1)
  naSala(p, celeiro, 'Peão', 2)
  npcs(p, 'Algo no milharal', 1, fx, fy, fw, fh)
  pjs(p, 0, cy - 1, 4, 2)
  return p
}

/* ---------- HOSPITAL ---------- */

const CORES_CARRO: [string, ...string[]] = ['#7a2a2a', '#2a4a7a', '#bdbdbd', '#2e2e2e', '#c9a04a']

const NOME_NO_HOSPITAL: Record<string, string> = {
  enfermaria: 'Enfermaria', cirurgia: 'Cirurgia', laboratorio: 'Laboratório', almoxarifado: 'Almoxarifado',
  escritorio: 'Escritório', necroterio: 'Necrotério', contencao: 'Contenção',
}

const ALAS_DO_HOSPITAL: Record<string, (p: Planta, s: Sala) => void> = {
  enfermaria: (p, s) => {
    for (let i = 0; i < Math.floor(s.w / 2); i++) encosta(p, s, 'maca', 1, 2)
    naSala(p, s, 'Paciente', 1)
  },
  cirurgia: (p, s) => {
    noMeio(p, s, 'mesaCirurgia', 1, 2)
    encosta(p, s, 'bancada', 2, 1)
    naSala(p, s, 'Cirurgião', 1)
  },
  laboratorio: (p, s) => {
    encosta(p, s, 'bancada', 2, 1)
    encosta(p, s, 'bancada', 2, 1)
    encosta(p, s, 'tanque', 1, 1)
    naSala(p, s, 'Pesquisador', 1)
  },
  almoxarifado: (p, s) => {
    encosta(p, s, 'estante', 1, 2)
    varios(p, s, 'caixote', 3, encosta)
  },
  escritorio: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    encosta(p, s, 'estante', 2, 1)
  },
  contencao: (p, s) => {
    noMeio(p, s, 'tanque', 1, 1)
    noMeio(p, s, 'tanque', 1, 1)
    naSala(p, s, 'Criatura', 1)
  },
  necroterio: (p, s) => {
    for (let j = 0; j < 2; j++) encosta(p, s, 'maca', 1, 2)
    encosta(p, s, 'estante', 2, 1)
  },
}

type Fileira = { de: number; ate: number; folga: number; y: number; h: number; lado: Lado; larg: [number, number]; comJanela: boolean }

function fileiraDeSalas(p: Planta, f: Fileira, tipos: readonly string[], salas: Sala[]): void {
  const r = p.r
  let x = f.de
  const lista = r.mistura(tipos)
  while (x < f.ate - f.folga) {
    let w = Math.min(r.int(f.larg[0], f.larg[1]), f.ate - x)
    if (f.ate - x - w < 4) w = f.ate - x
    const s = sala(p, x, f.y, w, f.h, 'azulejo')
    s.tipo = lista[salas.length % lista.length]
    portaSala(p, s, f.lado, r.int(1, Math.max(1, w - 2)))
    if (f.comJanela) janelas(p, s, 's', 3)
    salas.push(s)
    x += w
  }
}

function hospital(r: Sorteio): Planta {
  const C = 36
  const R = 26
  const p = planta(C, R, 'asfalto', r)
  p.parede = 'concreto'
  const x0 = 1
  const x1 = C - 1
  const yc = r.int(9, 10)
  const yTop = 1
  const yBot = yc + 3
  const hBot = r.int(7, 8)
  const corr = sala(p, x0, yc, x1 - x0, 3, 'azulejo')
  const tipos = r.chance(0.5)
    ? ['laboratorio', 'laboratorio', 'almoxarifado', 'escritorio', 'contencao', 'enfermaria', 'necroterio']
    : ['enfermaria', 'enfermaria', 'cirurgia', 'almoxarifado', 'escritorio', 'necroterio', 'laboratorio']
  const salas: Sala[] = []
  fileiraDeSalas(p, { de: x0, ate: x1, folga: 3, y: yTop, h: yc - yTop, lado: 's', larg: [5, 8], comJanela: false }, tipos, salas)
  const rw = r.int(8, 10)
  const rx = Math.floor((C - rw) / 2)
  fileiraDeSalas(p, { de: x0, ate: rx, folga: 0, y: yBot, h: hBot, lado: 'n', larg: [5, 7], comJanela: true }, tipos, salas)
  fileiraDeSalas(p, { de: rx + rw, ate: x1, folga: 0, y: yBot, h: hBot, lado: 'n', larg: [5, 7], comJanela: true }, tipos, salas)
  const rec = sala(p, rx, yBot, rw, hBot, 'piso')
  rec.tipo = 'recepcao'
  portaSala(p, rec, 'n', Math.floor(rw / 2) - 1, 'aberto')
  portaSala(p, rec, 'n', Math.floor(rw / 2), 'aberto')
  portaSala(p, rec, 's', Math.floor(rw / 2) - 1)
  portaSala(p, rec, 's', Math.floor(rw / 2))
  portaSala(p, corr, 'o', 1)
  portaSala(p, corr, 'l', 1)
  reservaPortas(p)
  for (const s of salas) {
    const t = s.tipo ?? 'necroterio'
    const fn = ALAS_DO_HOSPITAL[t] ?? ALAS_DO_HOSPITAL.necroterio
    fn?.(p, s)
    const nm = NOME_NO_HOSPITAL[t]
    if (nm) marca(p, nm, s.x + s.w / 2, s.y + (s.y < yc ? 0.5 : s.h - 0.5))
  }
  const tranc = r.pick(salas.filter((s) => s.y < yc))
  if (tranc) marca(p, 'Porta trancada', tranc.x + tranc.w / 2, yc + 0.4, 'sangue')
  encosta(p, rec, 'balcao', 3, 1, { bloq: 'janela' })
  varios(p, rec, 'cadeira', 3, encosta)
  varios(p, rec, 'vaso', 1, encosta)
  naSala(p, rec, 'Plantonista', 1)
  poe(p, 'Segurança', [corr.x, corr.y, corr.w, corr.h], true)
  const py = yBot + hBot + 1
  for (let cx = 1; cx < C - 2; cx += 2) {
    if (cx >= rx - 1 && cx <= rx + rw) continue
    if (r.chance(0.6) && py + 2 <= R) obj(p, 'carro', cx, py, 1, 2, { bloq: 'janela', cor: r.um(CORES_CARRO) })
  }
  pjs(p, rx, R - 2, rw, 2)
  return p
}

/* ---------- QUARTEIRAO ---------- */

const TIPOS_PREDIO: [string, ...string[]] = ['loja', 'bar', 'lanchonete', 'farmacia', 'apartamento', 'loja', 'escritorio']
const NOME_PREDIO: Record<string, string> = { loja: 'Loja', bar: 'Bar', lanchonete: 'Lanchonete', farmacia: 'Farmácia', apartamento: 'Prédio', escritorio: 'Escritório' }

function cruzamento(p: Planta, ry: number, vx: number): void {
  poeChao(p, 0, ry, p.cols, 4, 'asfalto')
  poeChao(p, vx, 0, 4, p.rows, 'asfalto')
  ocupa(p, 0, ry - 2, p.cols, 8)
  ocupa(p, vx - 2, 0, 8, p.rows)
  for (let x = 0; x < p.cols; x += 2) if (x < vx - 1 || x > vx + 4) obj(p, 'faixa', x, ry + 1.5, 1, 1)
  for (let y = 0; y < p.rows; y += 2) if (y < ry - 1 || y > ry + 4) obj(p, 'faixa', vx + 1.55, y, 0.9, 1)
  obj(p, 'zebra', vx, ry - 2, 4, 1)
  obj(p, 'zebra', vx, ry + 4, 4, 1)
  obj(p, 'zebra', vx - 2, ry, 1, 4)
  obj(p, 'zebra', vx + 4, ry, 1, 4)
}

function fachada(p: Planta, s: Sala, lado: Lado): void {
  const pos = p.r.int(1, Math.max(1, s.w - 2))
  portaSala(p, s, lado, pos)
  for (let j = 1; j < s.w - 1; j++) if (j !== pos) portaSala(p, s, lado, j, 'janela')
}

type Quadra = { x: number; y: number; w: number; h: number; lado: Lado }

function prediosDaQuadra(p: Planta, q: Quadra, predios: Sala[]): void {
  const r = p.r
  let x = q.x
  const lim = q.x + q.w
  while (x < lim - 3) {
    let w = Math.min(r.int(5, 8), lim - x)
    if (lim - x - w < 4) w = lim - x
    if (r.chance(0.18) && w < lim - x - 4) {
      obj(p, 'lixeira', x, q.lado === 's' ? q.y + 1 : q.y + q.h - 2, 1, 1)
      x += 2
      continue
    }
    const s = sala(p, x, q.y, w, q.h, r.chance(0.5) ? 'piso' : 'madeira')
    s.tipo = r.um(TIPOS_PREDIO)
    fachada(p, s, q.lado)
    predios.push(s)
    x += w
  }
}

const lojaMobilia = (p: Planta, s: Sala) => {
  encosta(p, s, 'estante', 2, 1)
  encosta(p, s, 'estante', 2, 1)
  noMeio(p, s, 'balcao', 2, 1, { bloq: 'janela' })
}
const barMobilia = (p: Planta, s: Sala) => {
  encosta(p, s, 'balcao', 3, 1, { bloq: 'janela' })
  noMeio(p, s, 'mesaRedonda', 1, 1)
  noMeio(p, s, 'mesaRedonda', 1, 1)
}

const MOBILIA_PREDIO: Record<string, (p: Planta, s: Sala) => void> = {
  loja: lojaMobilia,
  farmacia: lojaMobilia,
  bar: barMobilia,
  lanchonete: barMobilia,
  apartamento: (p, s) => {
    encosta(p, s, 'escada', 1, 2)
    varios(p, s, 'vaso', 1, encosta)
  },
  escritorio: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    encosta(p, s, 'estante', 2, 1)
  },
}

function vagaDeCarro(p: Planta, ry: number, vx: number): Area | null {
  const r = p.r
  if (r.chance(0.6)) {
    const cx = r.int(0, p.cols - 3)
    return cx > vx - 3 && cx < vx + 5 ? null : [cx, ry + r.um([0, 3]), 2, 1]
  }
  const cy = r.int(0, p.rows - 3)
  return cy > ry - 3 && cy < ry + 5 ? null : [vx + r.um([0, 3]), cy, 1, 2]
}

function carrosNaRua(p: Planta, ry: number, vx: number): void {
  const n = p.r.int(3, 5)
  for (let k = 0; k < n; k++) {
    const v = vagaDeCarro(p, ry, vx)
    if (v && mobLivre(p, v[0], v[1], v[2], v[3])) obj(p, 'carro', v[0], v[1], v[2], v[3], { bloq: 'janela', cor: p.r.um(CORES_CARRO) })
  }
}

function rua(r: Sorteio): Planta {
  const C = 40
  const R = 28
  const p = planta(C, R, 'concreto', r)
  p.parede = 'tijolo'
  const ry = r.int(12, 14)
  const vx = r.int(17, 22)
  cruzamento(p, ry, vx)
  const predios: Sala[] = []
  const quadras: Quadra[] = [
    { x: 0, y: 0, w: vx - 2, h: ry - 2, lado: 's' },
    { x: vx + 6, y: 0, w: C - vx - 6, h: ry - 2, lado: 's' },
    { x: 0, y: ry + 6, w: vx - 2, h: R - ry - 6, lado: 'n' },
    { x: vx + 6, y: ry + 6, w: C - vx - 6, h: R - ry - 6, lado: 'n' },
  ]
  for (const q of quadras) prediosDaQuadra(p, q, predios)
  reservaPortas(p)
  for (const s of predios) {
    MOBILIA_PREDIO[s.tipo ?? '']?.(p, s)
    marca(p, NOME_PREDIO[s.tipo ?? ''] ?? '', s.x + s.w / 2, s.y + s.h / 2, 'ouro')
  }
  const postes: Casa[] = [[2, ry - 1], [C - 3, ry - 1], [2, ry + 4], [C - 3, ry + 4], [vx - 1, 3], [vx + 4, R - 4]]
  for (const [x, y] of postes) if (mobLivre(p, x, y, 1, 1)) obj(p, 'poste', x, y, 1, 1)
  carrosNaRua(p, ry, vx)
  npcs(p, 'Pedestre', 2, 0, ry - 2, C, 2)
  poe(p, 'Suspeito', [vx - 2, ry + 4, 8, 4], true)
  const loja = r.pick(predios)
  if (loja) naSala(p, loja, 'Lojista', 1)
  pjs(p, 0, ry + 4, 4, 2)
  return p
}

/* ---------- NAVE ---------- */

const ALAS_DA_NAVE: Record<string, (p: Planta, s: Sala) => void> = {
  alojamento: (p, s) => {
    encosta(p, s, 'cama', 1, 2, { cor: '#3d4c5c' })
    encosta(p, s, 'cama', 1, 2, { cor: '#3d4c5c' })
  },
  enfermaria: (p, s) => {
    encosta(p, s, 'maca', 1, 2)
    encosta(p, s, 'bancada', 2, 1)
  },
  refeitorio: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    varios(p, s, 'cadeira', 3, noMeio)
  },
  carga: (p, s) => {
    for (let i = 0; i < 3; i++) encosta(p, s, 'contentor', 1, 2, { cor: p.r.um(['#5d6e50', '#7a5a2a', '#4a5a7a']) })
  },
  laboratorio: (p, s) => {
    encosta(p, s, 'bancada', 2, 1)
    encosta(p, s, 'tanque', 1, 1)
  },
  armas: (p, s) => {
    encosta(p, s, 'estante', 2, 1)
    encosta(p, s, 'contentor', 1, 1, { cor: '#6a2a2a' })
  },
}

function alasDaNave(p: Planta, y0: number, x0: number, x1: number): Sala[] {
  const r = p.r
  const tipos = r.mistura(['alojamento', 'enfermaria', 'refeitorio', 'carga', 'laboratorio', 'armas'])
  const salas: Sala[] = []
  let k = 0
  const linhas: Casa[] = [[y0 - 1, -1], [y0 + 2, 1]]
  for (const [ly, dir] of linhas) {
    let x = x0
    while (x < x1 - 3) {
      let w = Math.min(r.int(4, 6), x1 - x)
      if (x1 - x - w < 4) w = x1 - x
      const h = r.int(4, 6)
      const s = sala(p, x, dir < 0 ? ly - h + 1 : ly, w, h, 'metal')
      s.tipo = tipos[k++ % tipos.length]
      portaSala(p, s, dir < 0 ? 's' : 'n', r.int(1, Math.max(1, w - 2)))
      salas.push(s)
      x += w
    }
  }
  return salas
}

function nave(r: Sorteio): Planta {
  const p = planta(40, 24, 'espaco', r)
  p.parede = 'metal'
  const y0 = r.int(10, 11)
  const x0 = r.int(8, 9)
  const x1 = r.int(31, 32)
  const corr = sala(p, x0, y0, x1 - x0, 2, 'metal')
  const ponte = sala(p, x1, y0 - 4, r.int(5, 6), 10, 'metal')
  portaSala(p, ponte, 'o', 4, 'porta')
  portaSala(p, ponte, 'o', 5, 'porta')
  const eng = sala(p, x0 - 6, y0 - 6, 6, 14, 'grade')
  portaSala(p, eng, 'l', 6)
  portaSala(p, eng, 'l', 7)
  const salas = alasDaNave(p, y0, x0, x1)
  const cima = salas.filter((s) => s.y < y0)
  const alvo = cima[Math.floor(cima.length / 2)]
  let ax = x0 + 7
  let eclusa = false
  if (alvo) {
    ax = alvo.x + Math.floor(alvo.w / 2)
    if (alvo.y - 2 >= 0) {
      const ec = sala(p, ax - 1, alvo.y - 2, 2, 2, 'grade')
      portaSala(p, ec, 's', 0)
      portaSala(p, ec, 'n', 0)
      marca(p, 'Câmara de descompressão', ax, alvo.y - 2.4, 'aviso')
      eclusa = true
    }
  }
  reservaPortas(p)
  obj(p, 'console', ponte.x + ponte.w - 2, ponte.y + 3, 1, 4, { bloq: 'janela' })
  obj(p, 'console', ponte.x + 1, ponte.y + 1, 2, 1)
  obj(p, 'console', ponte.x + 1, ponte.y + ponte.h - 2, 2, 1)
  obj(p, 'cadeira', ponte.x + ponte.w - 3, ponte.y + 4, 1, 1)
  marca(p, 'Ponte', ponte.x + ponte.w / 2, ponte.y - 0.3, 'ouro')
  obj(p, 'reator', eng.x + 1, eng.y + 2, 3, 3, { bloq: 'parede', forma: 'circ', folga: 0.3 })
  obj(p, 'reator', eng.x + 1, eng.y + eng.h - 5, 3, 3, { bloq: 'parede', forma: 'circ', folga: 0.3 })
  marca(p, 'Engenharia', eng.x + eng.w / 2, eng.y - 0.3, 'ouro')
  for (const s of salas) ALAS_DA_NAVE[s.tipo ?? '']?.(p, s)
  poe(p, 'Capitão', [ponte.x + ponte.w - 3, ponte.y + 1, 2, ponte.h - 2], true)
  poe(p, 'Androide', [eng.x, eng.y, eng.w, eng.h], true)
  npcs(p, 'Tripulante', 2, corr.x, corr.y, corr.w, corr.h)
  const carga = salas.find((s) => s.tipo === 'carga') ?? salas.at(-1)
  if (carga) naSala(p, carga, 'Intruso', 1)
  pjs(p, eclusa ? ax - 3 : x0 + 4, y0, 6, 2)
  return p
}

/* ---------- ESTACAO ---------- */

const NOME_MODULO: Record<string, string> = { hangar: 'Hangar', controle: 'Controle', laboratorio: 'Laboratório', alojamento: 'Alojamento', gerador: 'Gerador' }

const MOBILIA_MODULO: Record<string, (p: Planta, m: Sala) => void> = {
  hangar: (p, m) => {
    noMeio(p, m, 'nave', 4, 3, { bloq: 'parede', folga: 0.35 })
    for (let k = 0; k < 3; k++) encosta(p, m, 'contentor', 1, 2, { cor: p.r.um(['#5d6e50', '#7a5a2a', '#4a5a7a']) })
  },
  controle: (p, m) => {
    encosta(p, m, 'console', 3, 1, { bloq: 'janela' })
    encosta(p, m, 'console', 1, 2)
    noMeio(p, m, 'mesa', 2, 1)
    naSala(p, m, 'Comandante', 1)
  },
  laboratorio: (p, m) => {
    encosta(p, m, 'bancada', 2, 1)
    encosta(p, m, 'bancada', 2, 1)
    encosta(p, m, 'tanque', 1, 1)
    naSala(p, m, 'Técnico', 2)
  },
  alojamento: (p, m) => {
    for (let k = 0; k < 3; k++) encosta(p, m, 'cama', 1, 2, { cor: '#3d4c5c' })
    noMeio(p, m, 'mesa', 1, 1)
  },
  gerador: (p, m) => {
    noMeio(p, m, 'reator', 3, 3, { bloq: 'parede', forma: 'circ', folga: 0.3 })
    encosta(p, m, 'console', 1, 1)
  },
}

function modulos(p: Planta): Sala[] {
  const r = p.r
  const tipos = ['hangar', 'controle', 'laboratorio', 'alojamento', 'gerador']
  const slots = r.mistura<Casa>([[2, 2], [15, 2], [28, 2], [2, 17], [15, 17], [28, 17]]).slice(0, 5)
  const mods = slots.map((s, i) => {
    const t = tipos[i] ?? 'gerador'
    const grande = t === 'hangar'
    const w = grande ? r.int(10, 11) : r.int(7, 9)
    const h = grande ? r.int(9, 10) : r.int(6, 8)
    const x = Math.min(p.cols - w - 1, s[0] + r.int(0, 2))
    const y = Math.min(p.rows - h - 1, s[1] + r.int(0, 2))
    const m = sala(p, x, y, w, h, t === 'gerador' ? 'grade' : 'metal')
    m.tipo = t
    return m
  })
  return mods.sort((a, b) => a.x + a.y * 0.5 - (b.x + b.y * 0.5))
}

function casasDeFora(p: Planta): Casa[] {
  const fora: Casa[] = []
  cada(p, 0, 0, p.cols, p.rows, (x, y) => { if (p.zona.get(x, y) === -1 && !p.mob.get(x, y)) fora.push([x, y]) })
  return fora
}

function estacao(r: Sorteio): Planta {
  const R = 30
  const p = planta(40, R, 'marte', r)
  p.parede = 'metal'
  const mods = modulos(p)
  const tubo = novaZona(p)
  for (let i = 1; i < mods.length; i++) corredor(p, mods[i - 1] as Sala, mods[i] as Sala, tubo, 'metal', 2, semprePorta)
  const hangar = mods.find((m) => m.tipo === 'hangar') ?? mods[0]
  if (!hangar) return p
  const lado: Lado = hangar.y > R / 2 ? 's' : 'n'
  const pos = Math.floor(hangar.w / 2) - 1
  for (let q = 0; q < 3; q++) portaSala(p, hangar, lado, pos + q - 1, 'porta')
  marca(p, 'Portão do hangar', hangar.x + hangar.w / 2, lado === 's' ? hangar.y + hangar.h + 0.5 : hangar.y - 0.5, 'aviso')
  reservaPortas(p)
  for (const m of mods) {
    MOBILIA_MODULO[m.tipo ?? '']?.(p, m)
    marca(p, NOME_MODULO[m.tipo ?? ''] ?? '', m.x + m.w / 2, m.y + 0.5, 'ouro')
  }
  espalha(p, 40, () => 'rocha', false)
  const fora = casasDeFora(p)
  const an = r.pick(fora)
  if (an) obj(p, 'antena', an[0], an[1], 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.2 })
  const ro = r.pick(fora)
  if (ro && mobLivre(p, ro[0], ro[1], 2, 1)) obj(p, 'carro', ro[0], ro[1], 2, 1, { bloq: 'janela', cor: '#c9a04a' })
  poe(p, 'Segurança', [hangar.x, hangar.y, hangar.w, hangar.h], true)
  const vul = r.pick(fora)
  if (vul) poe(p, 'Presença desconhecida', [vul[0], vul[1], 1, 1], true)
  pjs(p, hangar.x, hangar.y, hangar.w, hangar.h)
  return p
}

/* ---------- ARENA ---------- */

type ZonasArena = { piso: number; tunel: number }

function tunel(p: Planta, gy: number, inicio: number, passo: number, zonas: ZonasArena): void {
  let x = inicio
  while (dentro(p, x, gy) && p.zona.get(x, gy) !== zonas.piso) {
    cada(p, x, gy, 1, 2, (i, j) => { p.zona.set(i, j, zonas.tunel); p.mat.set(i, j, 'laje') })
    x += passo
  }
  for (let k = 0; k < 2; k++) portaEntre(p, [x - passo, gy + k], [x, gy + k], 'porta')
}

function poeCobertura(p: Planta, tipo: string, q: Area): void {
  const [x, y, w, h] = q
  if (tipo === 'coluna') obj(p, 'coluna', x, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.18 })
  else if (tipo === 'caixote') obj(p, 'caixote', x, y, 1, 1, { bloq: 'janela' })
  else obj(p, 'estrado', x, y, w, h, { bloq: 'janela', folga: 0.25 })
}

function coberturas(p: Planta, el: Elipse, gy: number, piso: number): void {
  const r = p.r
  const n = r.int(3, 5)
  const { cx, cy, ex, ey } = el
  let feitos = 0
  for (let t = 0; t < 60 && feitos < n; t++) {
    const x = r.int(Math.floor(cx - ex + 2), Math.floor(cx) - 2)
    const y = r.int(Math.floor(cy - ey + 2), Math.floor(cy + ey - 3))
    const tipo = r.um(['coluna', 'coluna', 'caixote', 'muro'])
    const largo = tipo === 'muro' && r.chance(0.5)
    const w = largo ? 2 : 1
    const h = tipo === 'muro' && !largo ? 2 : 1
    const xm = p.cols - x - w
    const naPorta = Math.abs(y - gy) <= 1 && x < cx - ex + 4
    const cabe = mobLivre(p, x, y, w, h) && mobLivre(p, xm, y, w, h) && p.zona.get(x, y) === piso && p.zona.get(xm, y) === piso
    if (naPorta || !cabe) continue
    poeCobertura(p, tipo, [x, y, w, h])
    poeCobertura(p, tipo, [xm, y, w, h])
    feitos++
  }
}

function arena(r: Sorteio): Planta {
  const C = 30
  const R = 24
  const p = planta(C, R, 'degraus', r)
  p.parede = 'pedra'
  rochaEm(p, 0, 0, C, R, 'degraus')
  const el: Elipse = { cx: C / 2, cy: R / 2, ex: r.entre(10.5, 12), ey: r.entre(8, 9) }
  const zonas: ZonasArena = { piso: novaZona(p), tunel: novaZona(p) }
  const gy = Math.floor(el.cy) - 1
  cada(p, 0, 0, C, R, (x, y) => {
    if (((x + 0.5 - el.cx) / el.ex) ** 2 + ((y + 0.5 - el.cy) / el.ey) ** 2 < 1) {
      p.zona.set(x, y, zonas.piso)
      p.mat.set(x, y, 'areia')
    }
  })
  tunel(p, gy, 0, 1, zonas)
  tunel(p, gy, C - 1, -1, zonas)
  reservaPortas(p)
  coberturas(p, el, gy, zonas.piso)
  obj(p, 'estatua', Math.floor(el.cx) - 1, Math.floor(el.cy) - 1, 2, 2, { bloq: 'parede', folga: 0.3 })
  marca(p, 'Camarote', el.cx, 1, 'ouro', true)
  npcs(p, 'Oponente', 3, C - 5, gy - 1, 5, 4)
  pjs(p, 0, gy - 1, 5, 4)
  return p
}

/* ---------- CATALOGO ---------- */

export type Molde = { id: string; nome: string; estilos: string[]; desc: string; gera: (r: Sorteio) => Planta }

export const MOLDES: Molde[] = [
  { id: 'masmorra', nome: 'Masmorra', estilos: ['fantasia'], desc: 'Salas e corredores na rocha, portas, armadilhas e a sala do chefe.', gera: masmorra },
  { id: 'taverna', nome: 'Taverna', estilos: ['fantasia'], desc: 'Salão com mesas, balcão e lareira, cozinha e despensa com alçapão.', gera: taverna },
  { id: 'vila', nome: 'Vila', estilos: ['fantasia'], desc: 'Praça com poço e feira, casas, ferreiro e templo, ruas de terra.', gera: vila },
  { id: 'caverna', nome: 'Caverna ou mina', estilos: ['fantasia'], desc: 'Galerias irregulares, rio subterrâneo e o covil no fundo.', gera: caverna },
  { id: 'castelo', nome: 'Salão do trono', estilos: ['fantasia'], desc: 'Trono no estrado, colunas, guarda, arsenal, biblioteca e capela.', gera: castelo },
  { id: 'estrada', nome: 'Emboscada na estrada', estilos: ['fantasia', 'moderno'], desc: 'Estrada na mata, carroça tombada e bandidos atrás das árvores.', gera: estrada },
  { id: 'acampamento', nome: 'Acampamento', estilos: ['fantasia'], desc: 'Fogueira, barracas, cavalos e sentinelas numa clareira.', gera: acampamento },
  { id: 'navio', nome: 'Navio', estilos: ['fantasia'], desc: 'Convés com mastros e canhões, cabine do capitão e porão. Às vezes atracado.', gera: navio },
  { id: 'mansao', nome: 'Casa ou mansão', estilos: ['moderno'], desc: 'Cômodos mobiliados, jardim cercado e uma escada para o porão.', gera: mansao },
  { id: 'fazenda', nome: 'Fazenda', estilos: ['moderno', 'fantasia'], desc: 'Casa, celeiro, curral, plantação e o que se esconde no milharal.', gera: fazenda },
  { id: 'hospital', nome: 'Hospital ou laboratório', estilos: ['moderno', 'scifi'], desc: 'Corredor longo, alas, cirurgia, portas trancadas e estacionamento.', gera: hospital },
  { id: 'rua', nome: 'Quarteirão', estilos: ['moderno'], desc: 'Cruzamento com carros, lojas, bar, beco e postes.', gera: rua },
  { id: 'nave', nome: 'Nave espacial', estilos: ['scifi'], desc: 'Ponte, corredor central, engenharia, carga e câmara de descompressão.', gera: nave },
  { id: 'base', nome: 'Estação ou base', estilos: ['scifi'], desc: 'Módulos ligados por túneis, hangar, controle e gerador.', gera: estacao },
  { id: 'arena', nome: 'Arena', estilos: ['fantasia', 'moderno', 'scifi'], desc: 'Areia, coberturas espelhadas e dois portões. Combate em qualquer sistema.', gera: arena },
]

export const FILTROS: [string, string][] = [['todos', 'Todos'], ['fantasia', 'Fantasia'], ['moderno', 'Moderno'], ['scifi', 'Ficção científica']]

export function gera(m: Molde, semente: number): Planta {
  const p = m.gera(sorteio(semente))
  p.semente = semente
  return p
}
