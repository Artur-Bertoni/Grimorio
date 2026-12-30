import { t as traduz } from '@/shared/i18n/i18n'
import {
  acertaDesenho,
  acertaParede,
  acertaToken,
  afinaTraco,
  arred,
  encaixa,
  encaixaPonto,
  formaDaArea,
  num,
  pt,
  type Elemento,
  type Pt,
  type TipoArea,
  type Xy,
} from '@/features/map/map-geometry'
import { FORMAS_DESENHO, type Ferramenta, type Rascunho } from '@/features/map/map-options'
import {
  alternaSel,
  caixaDoEl,
  camera,
  desenha,
  ehPorta,
  ehSel,
  encaixando,
  fogModo,
  gm,
  grade,
  lado,
  movivel,
  MP,
  mudou,
  oculto,
  ordenados,
  pincelada,
  presoPeloMapa,
  raio,
  selecao,
  selecionados,
  selecionaIds,
} from '@/features/map/map-state'
import {
  criaDesenho,
  criaForma,
  criaTraco,
  lote,
  mover,
  ping,
  rotaDoServidor,
  chaveRota,
} from '@/features/map/map-actions'
import { aviso } from '@/shared/layers/layers'
import { vocabAgora } from '@/shared/state/state'
import type { MotorMapa } from './renderer'

/* ---------- TIPOS ---------- */

type Base = { sx: number; sy: number; moveu: boolean }
type Amostra = { x: number; y: number; t: number }
type Snap = { el: Elemento; pts?: Pt[]; x: number; y: number }

type Arraste =
  | (Base & { m: 'n' | 'r' | 'a' | 'pn' })
  | (Base & { m: 'p'; ox: number; oy: number; tipo: string; amostras: Amostra[] })
  | (Base & { m: 'd' | 'dp' | 'dm' | 'dl'; forma: string; p: Xy })
  | (Base & { m: 's'; a: Xy; b: Xy; add: boolean; base: number[] })
  | (Base & { m: 't'; el: Elemento; dx: number; dy: number; ox: number; oy: number; trilha: Pt[] })
  | (Base & { m: 'g'; el: Elemento; snaps: Snap[]; an: Xy; dx: number; dy: number; delta: Xy })

type ArrasteDe<M extends Arraste['m']> = Extract<Arraste, { m: M }>

type Pinca = { d: number; base: { z: number; x: number; y: number }; cx: number; cy: number }

type AcoesDoMapa = {
  edita: (e: Elemento) => void
  editaMeu: (e: Elemento) => void
  novaMarca: (p: Xy) => void
}

type Tecla = { altKey: boolean; clientX: number; clientY: number }

export const PASSO_DO_ZOOM = 1.25
const PASSO_DA_RODA = 90

let avisouEm = 0

/* ---------- FERRAMENTA ---------- */

export function ferramenta(f: Ferramenta): void {
  MP.ferramenta = f
  if (f.startsWith('a-')) MP.areaTipo = f
  MP.regua = null
  MP.area = null
  MP.rascunho = null
  MP.caixa = null
  desenha()
  mudou()
}

export function alternaFerramenta(f: Ferramenta): void {
  ferramenta(MP.ferramenta === f ? 'mover' : f)
}

export function reguaModo(m: 'reta' | 'trajeto'): void {
  MP.reguaModo = m
  MP.regua = null
  desenha()
  mudou()
}

export function mira(): boolean {
  return MP.ferramenta !== 'mover' && MP.ferramenta !== 'selecionar'
}

export function ehPoli(r: Rascunho | null): boolean {
  return !!r && (r.forma === 'poligono' || r.forma === 'parede')
}

export function limpaRascunhos(): boolean {
  if (!MP.regua && !MP.area && !MP.rascunho) return false
  MP.regua = null
  MP.area = null
  MP.rascunho = null
  desenha()
  mudou()
  return true
}

/* ---------- PONTOS ---------- */

function livre(e: Pick<Tecla, 'altKey'>): boolean {
  const enc = encaixando()
  if (gm()) return enc ? e.altKey : !e.altKey
  return !enc
}

function pontoDesenho(e: Pick<Tecla, 'altKey'>, p: Xy): Xy {
  return livre(e) ? p : encaixaPonto(p.x, p.y, grade())
}

function tokenEm(x: number, y: number): Elemento | null {
  const l = ordenados()
  for (let i = l.length - 1; i >= 0; i--) {
    const e = l[i]
    if (e?.tipo === 'TOKEN' && !oculto(e) && acertaToken(e, x, y, lado())) return e
  }
  return null
}

function elementoEm(x: number, y: number): Elemento | null {
  const l = ordenados()
  const z = camera().z
  for (let i = l.length - 1; i >= 0; i--) {
    const e = l[i]
    if (!e || (e.tipo === 'FOG' && fogModo() === 'nenhum') || pincelada(e) || (presoPeloMapa(e) && !ehPorta(e)))
      continue
    let acerta: boolean
    if (e.tipo === 'TOKEN') acerta = !oculto(e) && acertaToken(e, x, y, lado())
    else if (e.tipo === 'PAREDE') acerta = acertaParede(e, x, y, z)
    else acerta = acertaDesenho(e, x, y, z)
    if (acerta) return e
  }
  return null
}

function centro(e: Elemento): Xy {
  return { x: num(e.dados.x, 0), y: num(e.dados.y, 0) }
}

function pontoDaRegua(e: Pick<Tecla, 'altKey'>, p: Xy): Xy {
  const t = tokenEm(p.x, p.y)
  if (t) return centro(t)
  return livre(e) ? p : encaixa(p.x, p.y, 1, grade())
}

function pontoDaArea(e: Pick<Tecla, 'altKey'>, p: Xy): Xy {
  const t = tokenEm(p.x, p.y)
  return t ? centro(t) : pontoDesenho(e, p)
}

function saiDoMapa(): void {
  if (!MP.pincelCur) return
  MP.pincelCur = null
  desenha()
}

/* ---------- REGUA E POLIGONO ---------- */

function pontoDoTrajeto(a: Xy): void {
  const r = MP.regua
  if (!r?.pts || r.fim) {
    MP.regua = { a, b: a, pts: [a], fim: false, cursor: a }
    return
  }
  r.pts.push(a)
  r.b = a
}

export function terminaTrajeto(doisCliques: boolean): void {
  const r = MP.regua
  if (!r?.pts) return
  if (doisCliques && r.pts.length > 1) {
    const u = r.pts.at(-1)
    const v = r.pts.at(-2)
    if (u && v && Math.hypot(u.x - v.x, u.y - v.y) < 2) r.pts.pop()
  }
  r.fim = true
  r.cursor = null
  desenha()
}

export function trajetoAberto(): boolean {
  return !!MP.regua?.pts && !MP.regua.fim
}

function pontoPoligono(p: Xy, forma: string): void {
  const r = MP.rascunho
  if (!r) {
    MP.rascunho = { forma, pts: [[p.x, p.y]], cursor: p }
    return
  }
  const pr = pt(r.pts, 0)
  if (r.forma === 'poligono' && r.pts.length >= 3 && Math.hypot(p.x - pr[0], p.y - pr[1]) <= 10 / camera().z) {
    fechaPoligono(false)
    return
  }
  r.pts.push([p.x, p.y])
}

export function fechaPoligono(doisCliques: boolean): void {
  const r = MP.rascunho
  if (!r) return
  const pts = [...r.pts]
  if (doisCliques && pts.length > 1) {
    const u = pts.at(-1)
    const a = pts.at(-2)
    if (u && a && Math.hypot(u[0] - a[0], u[1] - a[1]) < 2) pts.pop()
  }
  MP.rascunho = null
  if (pts.length >= (r.forma === 'parede' ? 2 : 3)) criaForma(r.forma, pts)
  desenha()
  mudou()
}

export function tiraUltimoPonto(): void {
  const r = MP.rascunho
  if (!r) return
  r.pts.pop()
  if (!r.pts.length) MP.rascunho = null
  desenha()
}

export function fixaArea(): void {
  const a = MP.area
  const f = a && formaDaArea(a, grade())
  if (!f || !gm()) return
  MP.area = null
  if (f.k === 'c')
    criaDesenho('circulo', [
      [f.x, f.y],
      [f.x + f.r, f.y],
    ])
  else criaDesenho('poligono', f.pts)
  desenha()
  mudou()
}

/* ---------- GRUPO ---------- */

function ancora(e: Elemento): Xy {
  if (e.tipo !== 'TOKEN') {
    const p = pt(e.dados.pts ?? [], 0)
    return { x: p[0], y: p[1] }
  }
  return centro(e)
}

function snap(e: Elemento): Snap {
  const d = e.dados
  if (e.tipo !== 'TOKEN') return { el: e, pts: (d.pts ?? []).map((q): Pt => [q[0], q[1]]), x: 0, y: 0 }
  return { el: e, x: num(d.x, 0), y: num(d.y, 0) }
}

function aplicaSnap(s: Snap, dx: number, dy: number): void {
  const d = s.el.dados
  if (s.pts) d.pts = s.pts.map((q): Pt => [q[0] + dx, q[1] + dy])
  else {
    d.x = s.x + dx
    d.y = s.y + dy
  }
}

function itemMovido(e: Elemento): { id: number; dados: Record<string, unknown> } {
  const d = e.dados
  if (d.pts) return { id: e.id, dados: { pts: d.pts.map((q) => [arred(q[0]), arred(q[1])]) } }
  return { id: e.id, dados: { x: arred(num(d.x, 0)), y: arred(num(d.y, 0)) } }
}

function deltaFinal(a: ArrasteDe<'g'>, solto: boolean): Xy {
  if (solto) return a.delta
  const tx = a.an.x + a.delta.x
  const ty = a.an.y + a.delta.y
  const s = a.el.tipo === 'TOKEN' ? encaixa(tx, ty, num(a.el.dados.tam, 1), grade()) : encaixaPonto(tx, ty, grade())
  return { x: s.x - a.an.x, y: s.y - a.an.y }
}

function restauraGrupo(a: ArrasteDe<'g'>): void {
  for (const s of a.snaps) aplicaSnap(s, 0, 0)
  desenha()
}

function restaura(a: Arraste | null): void {
  if (!a?.moveu) return
  if (a.m === 't') {
    a.el.dados.x = a.ox
    a.el.dados.y = a.oy
    desenha()
  } else if (a.m === 'g') restauraGrupo(a)
}

function soltaGrupo(a: ArrasteDe<'g'>, solto: boolean): void {
  const f = deltaFinal(a, solto)
  MP.arrastando = null
  if (Math.abs(f.x) < 0.05 && Math.abs(f.y) < 0.05) {
    restauraGrupo(a)
    return
  }
  const un = a.snaps.length === 1 ? a.snaps[0] : null
  if (un && !un.pts) {
    aplicaSnap(un, 0, 0)
    void mover(un.el, arred(un.x + f.x), arred(un.y + f.y))
    return
  }
  const itens = a.snaps.map((s) => {
    aplicaSnap(s, f.x, f.y)
    return itemMovido(s.el)
  })
  lote(itens, traduz('Não consegui mover')).catch(() => restauraGrupo(a))
}

export function anda(dx: number, dy: number, esquerda: boolean): void {
  const sels = selecionados().filter(movivel)
  if (!sels.length) return
  const g = grade()
  const T = lado()
  let pdx = dx * T
  let pdy = dy * T
  if (g.tipo === 'hex' && dy !== 0) {
    pdy = (dy * 1.5 * T) / Math.sqrt(3)
    pdx = ((esquerda ? -1 : 1) * T) / 2
  }
  const so = sels.length === 1 ? sels[0] : null
  if (so?.tipo === 'TOKEN') {
    const d = so.dados
    const x = num(d.x, 0) + pdx
    const y = num(d.y, 0) + pdy
    const s = encaixando() ? encaixa(x, y, num(d.tam, 1), g) : { x, y }
    void mover(so, arred(s.x), arred(s.y))
    return
  }
  const itens = sels.map((e) => {
    const sn = snap(e)
    aplicaSnap(sn, pdx, pdy)
    const it = itemMovido(e)
    aplicaSnap(sn, 0, 0)
    return it
  })
  lote(itens, traduz('Não consegui mover')).catch(() => undefined)
}

/* ---------- TOKEN ---------- */

function anotaTrilha(a: ArrasteDe<'t'>, x: number, y: number): void {
  const u = a.trilha.at(-1)
  if (u && Math.hypot(x - u[0], y - u[1]) < lado() / 2) return
  a.trilha.push([x, y])
  if (a.trilha.length > 50) a.trilha = a.trilha.filter((_, i) => i === 0 || i % 2 === 0 || i === a.trilha.length - 1)
}

function segueToken(a: ArrasteDe<'t'>, e: Tecla, p: Xy): void {
  MP.arrastando = [a.el.id]
  const d = a.el.dados
  d.x = p.x - a.dx
  d.y = p.y - a.dy
  const s = livre(e) ? { x: d.x, y: d.y } : encaixa(d.x, d.y, num(d.tam, 1), grade())
  anotaTrilha(a, d.x, d.y)
  const trilha: Pt[] = [...a.trilha, [s.x, s.y]]
  const rota = rotaDoServidor(a.el, s.x, s.y, trilha)
  MP.medida = {
    x0: a.ox,
    y0: a.oy,
    x1: s.x,
    y1: s.y,
    el: a.el,
    destino: { x: s.x, y: s.y, R: raio(a.el) },
    trilha: Array.isArray(rota) ? rota : trilha,
    semCaminho: rota === false,
    contorno: Array.isArray(rota),
    rotaChave: chaveRota(a.el, s.x, s.y),
  }
}

function segueGrupo(a: ArrasteDe<'g'>, e: Tecla, p: Xy): void {
  MP.arrastando = a.snaps.map((s) => s.el.id)
  a.delta = { x: p.x - a.dx - a.an.x, y: p.y - a.dy - a.an.y }
  for (const s of a.snaps) aplicaSnap(s, a.delta.x, a.delta.y)
  if (a.el.tipo !== 'TOKEN') return
  const f = deltaFinal(a, livre(e))
  const x1 = a.an.x + f.x
  const y1 = a.an.y + f.y
  MP.medida = { x0: a.an.x, y0: a.an.y, x1, y1, el: a.el, destino: { x: x1, y: y1, R: raio(a.el) } }
}

function soltaToken(a: ArrasteDe<'t'>, solto: boolean): void {
  const el = a.el
  const d = el.dados
  const s = solto ? { x: num(d.x, 0), y: num(d.y, 0) } : encaixa(num(d.x, 0), num(d.y, 0), num(d.tam, 1), grade())
  d.x = a.ox
  d.y = a.oy
  MP.arrastando = null
  const rota = rotaDoServidor(el, s.x, s.y, [...a.trilha, [s.x, s.y]])
  if (rota === false) {
    desenha()
    aviso(traduz('Não há por onde passar: tem parede no caminho.'), 'aviso')
    return
  }
  void mover(el, arred(s.x), arred(s.y), rota ? rota.slice(1, -1) : a.trilha.slice(1))
}

/* ---------- PINCEL ---------- */

function pincelLarg(): number {
  return Math.max(4, Math.round(MP.pincel.casas * lado()))
}

function comecaPincel(e: Tecla, p: Xy): Arraste {
  MP.rascunho = {
    forma: 'traco',
    pts: [[p.x, p.y]],
    larg: pincelLarg(),
    ponta: MP.pincel.ponta,
    suave: MP.pincel.suave,
  }
  MP.pincelCur = p
  return { m: 'pn', sx: e.clientX, sy: e.clientY, moveu: false }
}

function seguePincel(q: Xy): void {
  const r = MP.rascunho
  MP.pincelCur = q
  if (r?.forma !== 'traco') return
  const u = r.pts.at(-1)
  if (!u || Math.hypot(q.x - u[0], q.y - u[1]) >= Math.max(2 / camera().z, (r.larg ?? 70) * 0.12))
    r.pts.push([q.x, q.y])
}

function terminaPincel(cancelou: boolean): void {
  const r = MP.rascunho
  MP.rascunho = null
  if (cancelou || r?.forma !== 'traco') {
    desenha()
    return
  }
  criaTraco(r)
}

/* ---------- DESENHO ---------- */

function comecaDesenho(e: Tecla, p: Xy, forma: string): Arraste {
  const a = pontoDesenho(e, p)
  const base = { sx: e.clientX, sy: e.clientY, moveu: false, forma, p: a }
  if (forma === 'marca') return { ...base, m: 'dm' }
  if (forma === 'poligono' || forma === 'parede') return { ...base, m: 'dp' }
  if (forma === 'livre') {
    MP.rascunho = { forma, pts: [[p.x, p.y]] }
    return { ...base, m: 'dl' }
  }
  MP.rascunho = {
    forma,
    pts: [
      [a.x, a.y],
      [a.x, a.y],
    ],
  }
  return { ...base, m: 'd' }
}

function terminaDesenho(a: ArrasteDe<'d' | 'dp' | 'dm' | 'dl'>, cancelou: boolean, acoes: AcoesDoMapa): void {
  if (a.m === 'dl') {
    const r = MP.rascunho
    MP.rascunho = null
    if (!cancelou && a.moveu && r && r.pts.length >= 2) criaForma('livre', afinaTraco(r.pts))
    desenha()
    return
  }
  if (a.m === 'd') {
    const r = MP.rascunho
    MP.rascunho = null
    if (!cancelou && a.moveu && r) {
      const [p0, p1] = [pt(r.pts, 0), pt(r.pts, 1)]
      if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) >= 2) criaForma(r.forma, r.pts)
    }
    desenha()
    return
  }
  if (cancelou || a.moveu) return
  if (a.m === 'dm') acoes.novaMarca(a.p)
  else pontoPoligono(a.p, a.forma)
}

/* ---------- SELECAO ---------- */

function terminaCaixa(a: ArrasteDe<'s'>, cancelou: boolean): void {
  MP.caixa = null
  if (cancelou) return
  if (!a.moveu) {
    if (!a.add) selecionaIds([])
    return
  }
  const r = {
    x0: Math.min(a.a.x, a.b.x),
    y0: Math.min(a.a.y, a.b.y),
    x1: Math.max(a.a.x, a.b.x),
    y1: Math.max(a.a.y, a.b.y),
  }
  const ids = ordenados()
    .filter((e) => {
      if (pincelada(e) || presoPeloMapa(e)) return false
      const b = caixaDoEl(e)
      return b.x1 >= r.x0 && b.x0 <= r.x1 && b.y1 >= r.y0 && b.y0 <= r.y1
    })
    .map((e) => e.id)
  selecionaIds([...a.base, ...ids.filter((i) => !a.base.includes(i))])
}

function avisaUmaVez(msg: string): void {
  if (Date.now() - avisouEm < 1500) return
  avisouEm = Date.now()
  aviso(msg, 'aviso')
}

/* ---------- MOTOR ---------- */

export function ligaEntrada(motor: MotorMapa, cv: HTMLCanvasElement, acoes: AcoesDoMapa): () => void {
  const toques = new Map<number, Xy>()
  let pinca: Pinca | null = null
  let arr: Arraste | null = null

  const doisToques = (): [Xy, Xy] | null => {
    const l = [...toques.values()]
    return l.length === 2 ? [l[0] as Xy, l[1] as Xy] : null
  }

  const fundo = (e: PointerEvent): Arraste => {
    const v = camera()
    return { m: 'p', sx: e.clientX, sy: e.clientY, ox: v.x, oy: v.y, moveu: false, tipo: e.pointerType, amostras: [] }
  }

  const nada = (e: PointerEvent): Arraste => ({ m: 'n', sx: e.clientX, sy: e.clientY, moveu: false })

  function comecaJogador(e: PointerEvent, p: Xy): Arraste {
    const t = tokenEm(p.x, p.y)
    selecionaIds(t ? [t.id] : [])
    if (t?.esperaVez)
      avisaUmaVez(traduz('Ainda não é a vez de {{nome}}.', { nome: t.dados.nome || vocabAgora().Vm('token') }))
    if (t && movivel(t)) {
      const c = centro(t)
      return {
        m: 't',
        el: t,
        dx: p.x - c.x,
        dy: p.y - c.y,
        sx: e.clientX,
        sy: e.clientY,
        ox: c.x,
        oy: c.y,
        moveu: false,
        trilha: [[c.x, c.y]],
      }
    }
    return fundo(e)
  }

  function comecaSelecao(e: PointerEvent, p: Xy): Arraste {
    const el = elementoEm(p.x, p.y)
    const aditivo = e.shiftKey || e.ctrlKey || e.metaKey
    if (el) {
      if (aditivo) {
        alternaSel(el.id)
        return nada(e)
      }
      if (!ehSel(el.id)) selecionaIds([el.id])
      if (movivel(el)) {
        const snaps = selecionados().filter(movivel).map(snap)
        const an = ancora(el)
        return {
          m: 'g',
          el,
          snaps,
          an,
          dx: p.x - an.x,
          dy: p.y - an.y,
          delta: { x: 0, y: 0 },
          sx: e.clientX,
          sy: e.clientY,
          moveu: false,
        }
      }
      if (!ehPorta(el)) avisaUmaVez(traduz('Está trancado: destranque para mexer.'))
      return fundo(e)
    }
    if (MP.ferramenta === 'selecionar' || aditivo) {
      MP.caixa = { a: p, b: p }
      return {
        m: 's',
        a: p,
        b: p,
        add: aditivo,
        base: aditivo ? selecao() : [],
        sx: e.clientX,
        sy: e.clientY,
        moveu: false,
      }
    }
    selecionaIds([])
    return fundo(e)
  }

  function comeca(e: PointerEvent): Arraste {
    const p = motor.mundoDe(e.clientX, e.clientY)
    const f = MP.ferramenta
    if (e.button === 1) return fundo(e)
    if (f === 'ping') {
      ping(p)
      return nada(e)
    }
    if (f === 'regua') {
      const a = pontoDaRegua(e, p)
      if (MP.reguaModo === 'trajeto') {
        pontoDoTrajeto(a)
        return nada(e)
      }
      MP.regua = { a, b: a }
      return { m: 'r', sx: e.clientX, sy: e.clientY, moveu: false }
    }
    if (f.startsWith('a-')) {
      const o = pontoDaArea(e, p)
      MP.area = { tipo: f.slice(2) as TipoArea, a: o, b: o }
      return { m: 'a', sx: e.clientX, sy: e.clientY, moveu: false }
    }
    if (gm()) {
      if (FORMAS_DESENHO.includes(f)) return comecaDesenho(e, p, f)
      if (f === 'parede') return comecaDesenho(e, p, 'parede')
      if (f === 'fog') return comecaDesenho(e, p, MP.fogForma)
      if (f === 'pincel') return comecaPincel(e, p)
      return comecaSelecao(e, p)
    }
    return comecaJogador(e, p)
  }

  function segue(a: Arraste, e: PointerEvent): void {
    const dx = e.clientX - a.sx
    const dy = e.clientY - a.sy
    if (!a.moveu && Math.abs(dx) < 4 && Math.abs(dy) < 4) return
    a.moveu = true
    const p = motor.mundoDe(e.clientX, e.clientY)
    switch (a.m) {
      case 'pn':
        seguePincel(p)
        break
      case 'r':
        if (MP.regua) MP.regua.b = pontoDaRegua(e, p)
        break
      case 'a':
        if (MP.area) MP.area.b = pontoDaArea(e, p)
        break
      case 'dl': {
        const l = MP.rascunho?.pts
        const u = l?.at(-1)
        if (l && u && Math.hypot(p.x - u[0], p.y - u[1]) * camera().z >= 3) l.push([p.x, p.y])
        break
      }
      case 'd': {
        const b = pontoDesenho(e, p)
        if (MP.rascunho) MP.rascunho.pts[1] = [b.x, b.y]
        break
      }
      case 's':
        a.b = p
        MP.caixa = { a: a.a, b: a.b }
        break
      case 't':
        segueToken(a, e, p)
        break
      case 'g':
        segueGrupo(a, e, p)
        break
      case 'p':
        motor.posiciona(a.ox + dx, a.oy + dy)
        a.amostras.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
        if (a.amostras.length > 6) a.amostras.shift()
        break
      default:
        break
    }
    desenha()
  }

  function inerciaDe(a: ArrasteDe<'p'>): void {
    if (a.tipo === 'mouse') return
    const l = a.amostras
    const ultimo = l.at(-1)
    const primeiro = l.find((q) => ultimo && ultimo.t - q.t < 100)
    if (!ultimo || !primeiro || ultimo.t === primeiro.t) return
    const dt = ultimo.t - primeiro.t
    motor.inercia((ultimo.x - primeiro.x) / dt, (ultimo.y - primeiro.y) / dt)
  }

  function termina(a: Arraste, e: Tecla, cancelou: boolean): void {
    const desfeito = !a.moveu || cancelou
    if (!desfeito && a.m === 't') soltaToken(a, livre(e))
    else if (!desfeito && a.m === 'g') soltaGrupo(a, livre(e))
    else {
      restaura(a)
      MP.arrastando = null
    }
    if (a.m === 'r' && desfeito) MP.regua = null
    if (a.m === 'a' && desfeito) MP.area = null
    if (a.m === 'd' || a.m === 'dp' || a.m === 'dm' || a.m === 'dl') terminaDesenho(a, cancelou, acoes)
    if (a.m === 'pn') terminaPincel(cancelou)
    if (a.m === 's') terminaCaixa(a, cancelou)
    if (a.m === 'p' && !desfeito) inerciaDe(a)
  }

  function desce(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button > 1) return
    try {
      cv.setPointerCapture(e.pointerId)
    } catch {
      /* NOSONAR */
    }
    toques.set(e.pointerId, { x: e.clientX, y: e.clientY })
    MP.segurando = true
    motor.para()
    const par = doisToques()
    if (par) {
      restaura(arr)
      MP.arrastando = null
      MP.medida = null
      MP.rascunho = null
      MP.caixa = null
      arr = null
      const r = cv.getBoundingClientRect()
      pinca = {
        d: Math.hypot(par[0].x - par[1].x, par[0].y - par[1].y) || 1,
        base: { ...camera() },
        cx: (par[0].x + par[1].x) / 2 - r.left,
        cy: (par[0].y + par[1].y) / 2 - r.top,
      }
      desenha()
      return
    }
    arr = comeca(e)
    desenha()
    mudou()
  }

  function movePinca(p: Pinca, par: [Xy, Xy]): void {
    const r = cv.getBoundingClientRect()
    const d = Math.hypot(par[0].x - par[1].x, par[0].y - par[1].y) || 1
    motor.zoomDireto((p.base.z * d) / p.d, p.cx, p.cy, p.base)
    const v = camera()
    motor.posiciona(v.x + (par[0].x + par[1].x) / 2 - r.left - p.cx, v.y + (par[0].y + par[1].y) / 2 - r.top - p.cy)
  }

  function mostraAlvo(e: PointerEvent): void {
    if (mira() || e.pointerType !== 'mouse') {
      cv.removeAttribute('data-pega')
      return
    }
    const p = motor.mundoDe(e.clientX, e.clientY)
    const el = gm() ? elementoEm(p.x, p.y) : tokenEm(p.x, p.y)
    cv.toggleAttribute('data-pega', !!el && movivel(el))
  }

  function move(e: PointerEvent): void {
    if (toques.has(e.pointerId)) toques.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (MP.ferramenta === 'pincel' && !arr) {
      MP.pincelCur = motor.mundoDe(e.clientX, e.clientY)
      desenha()
    }
    if (pinca) {
      const par = doisToques()
      if (par) movePinca(pinca, par)
      return
    }
    if (arr) {
      segue(arr, e)
      cv.toggleAttribute('data-arrasta', arr.moveu && 'tgp'.includes(arr.m))
      return
    }
    mostraAlvo(e)
    if (ehPoli(MP.rascunho) && MP.rascunho) {
      MP.rascunho.cursor = pontoDesenho(e, motor.mundoDe(e.clientX, e.clientY))
      desenha()
    } else if (trajetoAberto() && MP.regua) {
      MP.regua.cursor = pontoDaRegua(e, motor.mundoDe(e.clientX, e.clientY))
      desenha()
    }
  }

  function fim(e: PointerEvent, cancelou: boolean): void {
    toques.delete(e.pointerId)
    if (!doisToques()) pinca = null
    if (!toques.size) MP.segurando = false
    const a = arr
    arr = null
    cv.removeAttribute('data-arrasta')
    if (a) termina(a, e, cancelou)
    else MP.arrastando = null
    MP.medida = null
    try {
      cv.releasePointerCapture(e.pointerId)
    } catch {
      /* NOSONAR */
    }
    desenha()
    mudou()
  }

  function sobe(e: PointerEvent): void {
    fim(e, false)
  }

  function cancela(e: PointerEvent): void {
    fim(e, true)
  }

  function duplo(e: MouseEvent): void {
    if (ehPoli(MP.rascunho)) {
      fechaPoligono(true)
      return
    }
    if (trajetoAberto()) {
      terminaTrajeto(true)
      return
    }
    const p = motor.mundoDe(e.clientX, e.clientY)
    if (!gm()) {
      const t = tokenEm(p.x, p.y)
      if (t?.meu) acoes.editaMeu(t)
      return
    }
    if (mira()) return
    const el = elementoEm(p.x, p.y)
    if (el) acoes.edita(el)
  }

  function daRoda(e: WheelEvent, dx: number, dy: number): boolean {
    if (e.deltaMode !== 0) return true
    const passo = (e as WheelEvent & { wheelDelta?: number }).wheelDelta ?? 0
    if (dx !== 0 && dy !== 0) return false
    const d = dx || dy
    return (passo !== 0 && passo % 120 === 0) || (Math.abs(d) >= 50 && Number.isInteger(d))
  }

  function roda(e: WheelEvent): void {
    e.preventDefault()
    const r = cv.getBoundingClientRect()
    const linha = e.deltaMode === 0 ? 1 : 16
    const dx = e.deltaX * linha
    const dy = e.deltaY * linha
    if (daRoda(e, dx, dy)) {
      const d = dy || dx
      if (e.shiftKey) motor.move(-Math.sign(d) * PASSO_DA_RODA, 0)
      else if (e.ctrlKey || e.metaKey) motor.move(0, -Math.sign(d) * PASSO_DA_RODA)
      else motor.zoomEm(e.clientX - r.left, e.clientY - r.top, d < 0 ? PASSO_DO_ZOOM : 1 / PASSO_DO_ZOOM)
      return
    }
    if (e.ctrlKey) motor.zoomEm(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * 0.01))
    else motor.move(-dx, -dy)
  }

  cv.addEventListener('pointerdown', desce)
  cv.addEventListener('pointermove', move)
  cv.addEventListener('pointerup', sobe)
  cv.addEventListener('pointercancel', cancela)
  cv.addEventListener('pointerleave', saiDoMapa)
  cv.addEventListener('dblclick', duplo)
  cv.addEventListener('wheel', roda, { passive: false })
  return () => {
    cv.removeEventListener('pointerdown', desce)
    cv.removeEventListener('pointermove', move)
    cv.removeEventListener('pointerup', sobe)
    cv.removeEventListener('pointercancel', cancela)
    cv.removeEventListener('pointerleave', saiDoMapa)
    cv.removeEventListener('dblclick', duplo)
    cv.removeEventListener('wheel', roda)
    MP.segurando = false
    MP.arrastando = null
  }
}
