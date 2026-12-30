import { t as traduz } from '@/shared/i18n/i18n'
import { api, mensagemDeErro } from '@/shared/lib/api'
import {
  pt,
  caixaDe,
  dentroFog,
  dentroPoli,
  GRADE_PADRAO,
  ladoDe,
  num,
  poligonoVisao,
  raioToken,
  trechosDe,
  VISAO_PADRAO,
  type Area,
  type Caixa,
  type Elemento,
  type Grade,
  type Mapa,
  type Pt,
  type Regras,
  type VistaJogador,
  type Xy,
} from './map-geometry'
import {
  CAMADAS,
  type Camera,
  type EstiloDesenho,
  type Ferramenta,
  type Medida,
  type Pincel,
  type Ping,
  type Rascunho,
  type Regua,
} from './map-options'
import { lojaApp, vocabAgora } from '@/shared/state/state'
import { criaLoja, gravarLocal, lerLocal, useLoja } from '@/shared/state/store'
import { aviso } from '@/shared/layers/layers'
import { nivelAgora } from '@/motion/level'

/* ---------- TIPOS ---------- */

type Deslize = { pts: Pt[]; ac: number[]; len: number; dur: number; t0: number }
type Rota = {
  chave?: string
  r?: Pt[] | false | null
  indo?: string | null
  quer?: { chave: string; id: number; x: number; y: number; trajeto: Pt[] } | null
}
export type RespostaEstado = {
  seq?: number
  igual?: boolean
  mapa: Mapa
  elementos?: Elemento[]
  vista?: VistaJogador | null
}

/* ---------- ESTADO ---------- */

export const MP = {
  cid: null as number | null,
  lista: [] as Mapa[],
  id: null as number | null,
  mapa: null as Mapa | null,
  els: [] as Elemento[],
  seq: 0,
  sel: null as number | null,
  multi: [] as number[],
  carregado: false,
  carregando: false,
  querAbrir: null as number | null,
  arrastando: null as number[] | null,
  segurando: false,
  pings: [] as Ping[],
  ocultas: {} as Record<string, boolean>,
  caixa: null as { a: Xy; b: Xy } | null,
  area: null as Area | null,
  rascunho: null as Rascunho | null,
  regua: null as Regua | null,
  medida: null as Medida | null,
  estilo: { cor: 'ouro', esp: 3, preench: 0, vis: true } as EstiloDesenho,
  pincel: { casas: 2, ponta: 'redondo', suave: true } as Pincel,
  pincelCur: null as Xy | null,
  ferramenta: 'mover' as Ferramenta,
  areaTipo: 'a-cone' as Ferramenta,
  reguaModo: 'reta' as 'reta' | 'trajeto',
  paredeKind: 'parede',
  fogForma: 'retangulo',
  fogRevela: true,
  comoJogador: false,
  vista: null as VistaJogador | null,
  vistaV: 0,
  rota: null as Rota | null,
  vezVista: '',
  portaSom: 0,
  cameras: {} as Record<string, Camera>,
}

const deslizes = new Map<number, Deslize>()
let visaoCache: { sig: string; polis: { x: number; y: number; r: number; pts: Pt[] }[] } | null = null

export const lojaMapa = criaLoja({ v: 0, modo: '' as '' | 'sse' | 'polling' })

export function useMapa<S>(seletor: (e: { v: number; modo: '' | 'sse' | 'polling' }) => S): S {
  return useLoja(lojaMapa, seletor)
}

export function mudou(): void {
  lojaMapa.set((e) => ({ v: e.v + 1 }))
}

const ouvintesDesenho = new Set<() => void>()
const ouvintesCamera = new Set<(c: { x: number; y: number; z: number }) => void>()

export function aoDesenhar(fn: () => void): () => void {
  ouvintesDesenho.add(fn)
  return () => {
    ouvintesDesenho.delete(fn)
  }
}

export function aoLevar(fn: (c: { x: number; y: number; z: number }) => void): () => void {
  ouvintesCamera.add(fn)
  return () => {
    ouvintesCamera.delete(fn)
  }
}

export function desenha(): void {
  for (const f of ouvintesDesenho) f()
}

export function repinta(): void {
  desenha()
  mudou()
}

/* ---------- PAPEL E MAPA ---------- */

export function gm(): boolean {
  return lojaApp.get().papel === 'MESTRE'
}

export function cid(): number | null {
  return lojaApp.get().cid
}

export function rota(p = ''): string {
  return '/api/c/' + (MP.cid ?? cid()) + '/mapas' + p
}

export function rotaDoMapa(p = ''): string {
  return rota(p)
}

export function grade(): Grade {
  return MP.mapa?.grid ?? GRADE_PADRAO
}

export function lado(): number {
  return ladoDe(grade())
}

export function unidade(): string {
  return String(grade().unidade || '')
}

export function regras(): Regras {
  return MP.mapa?.regras ?? {}
}

export function encaixando(): boolean {
  return regras().encaixe !== false
}

export function fogModo(): string {
  return regras().fog || 'nenhum'
}

function fogOpaco(): boolean {
  return !gm() || MP.comoJogador
}

export function clima(): string {
  return regras().clima || 'nenhum'
}

export function el(id: unknown): Elemento | null {
  const n = Number(id)
  return MP.els.find((e) => e.id === n) ?? null
}

function doMapa(id: unknown): Mapa | null {
  const n = Number(id)
  return MP.lista.find((m) => m.id === n) ?? null
}

/* ---------- CAMADAS ---------- */

export function camadaDe(e: Elemento): string {
  return (CAMADAS as readonly string[]).includes(e.camada ?? '') ? (e.camada as string) : 'personagens'
}

export function camadaNome(id: string): string {
  const { Vm } = vocabAgora()
  const nomes: Record<string, string> = {
    cenario: traduz('Cenário'),
    objetos: traduz('Objetos'),
    personagens: Vm('personagens'),
    npcs: Vm('npcs'),
    decoracao: traduz('Decoração'),
  }
  return nomes[id] ?? id
}

export function camadaOculta(id: string): boolean {
  return !!MP.ocultas[id]
}

export function camadaTrancada(id: string): boolean {
  return (regras().trancadas ?? []).includes(id)
}

export function trancado(e: Elemento): boolean {
  return trancadoPorSi(e) || presoPeloMapa(e)
}

export function trancadoPorSi(e: Elemento): boolean {
  return !!e.bloqueado || camadaTrancada(camadaDe(e))
}

export function ehPorta(e: Elemento): boolean {
  return e.tipo === 'PAREDE' && e.dados.kind === 'porta'
}

export function presoPeloMapa(e: Elemento): boolean {
  if (!regras().trancaTudo || e.tipo === 'FOG') return false
  return e.tipo !== 'TOKEN' || !['personagens', 'npcs'].includes(camadaDe(e))
}

export function movivel(e: Elemento): boolean {
  return gm() ? !trancado(e) : !!e.podeMover && !camadaTrancada(camadaDe(e)) && !presoPeloMapa(e)
}

export function ordenados(): Elemento[] {
  const out: Elemento[] = []
  for (const c of CAMADAS) {
    if (camadaOculta(c)) continue
    for (const e of MP.els) if (camadaDe(e) === c) out.push(e)
  }
  return out
}

export function pincelada(e: Elemento): boolean {
  return e.tipo === 'FOG' && e.dados.forma === 'traco'
}

export function nomeDoTipo(e: Elemento): string {
  const nomes: Record<string, string> = {
    DESENHO: traduz('Desenho'),
    PAREDE: traduz('Parede'),
    FOG: traduz('Área de névoa'),
  }
  return nomes[e.tipo] ?? vocabAgora().Vm('token')
}

/* ---------- SELECAO ---------- */

export function selecao(): number[] {
  if (MP.multi.length) return [...MP.multi]
  return MP.sel == null ? [] : [MP.sel]
}

export function ehSel(id: number): boolean {
  if (MP.multi.length) return MP.multi.includes(id)
  return MP.sel === id
}

export function selecionaIds(ids: readonly (number | string)[]): void {
  const l = ids.map(Number)
  MP.multi = l.length > 1 ? l : []
  MP.sel = l.length ? (l.at(-1) as number) : null
}

export function selecionados(): Elemento[] {
  return selecao()
    .map(el)
    .filter((e): e is Elemento => !!e)
}

export function alternaSel(id: number): void {
  const l = selecao()
  const i = l.indexOf(id)
  if (i >= 0) l.splice(i, 1)
  else l.push(id)
  selecionaIds(l)
}

export function podaSel(): void {
  selecionaIds(selecao().filter((id) => !!el(id)))
}

/* ---------- VISAO ---------- */

export function visaoPadrao(): number {
  return num(regras().visaoPadrao, VISAO_PADRAO)
}

function alcanceDe(e: Elemento): number {
  const d = e.dados
  const v = d.visao ?? d.visaoFicha
  return v == null ? visaoPadrao() : num(v, visaoPadrao())
}

export function memoriaLigada(): boolean {
  return fogModo() === 'visao' && !!regras().fogMemoria
}

function fontesVisao(): { x: number; y: number; r: number }[] {
  const T = lado()
  const out: { x: number; y: number; r: number }[] = []
  for (const e of MP.els) {
    if (e.tipo !== 'TOKEN') continue
    const casas = alcanceDe(e)
    const seu = gm() ? num(e.dono, 0) > 0 : !!e.meu
    if (seu && casas > 0) out.push({ x: num(e.dados.x, 0), y: num(e.dados.y, 0), r: casas * T })
  }
  return out
}

export function visaoAgora(): { sig: string; polis: { x: number; y: number; r: number; pts: Pt[] }[] } {
  const f = fontesVisao()
  const t = trechosDe(MP.els, true)
  const sig = f.map((s) => s.x + ',' + s.y + ',' + s.r).join(';') + '|' + t.map((s) => s.join(',')).join(';')
  if (visaoCache?.sig !== sig)
    visaoCache = { sig, polis: f.map((s) => ({ ...s, pts: poligonoVisao(s.x, s.y, s.r, t) })) }
  return visaoCache
}

function revelado(x: number, y: number): boolean {
  const modo = fogModo()
  if (modo === 'nenhum') return true
  let r = false
  for (const e of MP.els) if (e.tipo === 'FOG' && dentroFog(e, x, y)) r = !!e.dados.revela
  if (r || modo !== 'visao') return r
  return visaoAgora().polis.some((p) => Math.hypot(x - p.x, y - p.y) <= p.r && dentroPoli(x, y, p.pts))
}

export function oculto(e: Elemento): boolean {
  if (gm() && MP.comoJogador && e.visivel === false && e.tipo !== 'FOG') return true
  if (!gm() || e.tipo !== 'TOKEN' || fogModo() === 'nenhum' || !fogOpaco()) return false
  if (num(e.dono, 0) > 0) return false
  return !revelado(num(e.dados.x, 0), num(e.dados.y, 0))
}

/* ---------- CAMERA ---------- */

export function camera(): Camera {
  const k = String(MP.id)
  MP.cameras[k] ??= { z: 1, x: 0, y: 0, novo: true }
  return MP.cameras[k]
}

export function segueVez(): boolean {
  return lerLocal('grim_mapa_segue') === '1'
}

export function alternaSegueVez(): void {
  const liga = !segueVez()
  gravarLocal('grim_mapa_segue', liga ? '1' : '0')
  aviso(liga ? traduz('A tela vai acompanhar quem tem a vez') : traduz('A tela não acompanha mais a vez'), 'ok')
  if (liga) {
    MP.vezVista = ''
    desenha()
  }
}

/* ---------- MOVIMENTO NA TELA ---------- */

function desliza(id: number, de: Xy, para: Xy, via: unknown): void {
  if (
    nivelAgora() === 'desligado' ||
    (de.x === para.x && de.y === para.y) ||
    !Number.isFinite(de.x) ||
    !Number.isFinite(de.y)
  ) {
    deslizes.delete(id)
    return
  }
  const pts: Pt[] = [posNaTela({ id, tipo: 'TOKEN', dados: { x: de.x, y: de.y } })]
  if (Array.isArray(via)) {
    for (const p of via) if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) pts.push([p[0], p[1]])
  }
  pts.push([para.x, para.y])
  let len = 0
  const ac = [0]
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pt(pts, i)[0] - pt(pts, i - 1)[0], pt(pts, i)[1] - pt(pts, i - 1)[1])
    ac.push(len)
  }
  const fator = nivelAgora() === 'suave' ? 0.6 : 1
  deslizes.set(id, { pts, ac, len, dur: Math.min(1800, Math.max(260, len / 0.6)) * fator, t0: performance.now() })
}

export function posNaTela(e: Pick<Elemento, 'id' | 'tipo' | 'dados'>): Pt {
  const x = num(e.dados.x, 0)
  const y = num(e.dados.y, 0)
  const a = deslizes.get(e.id)
  if (!a) return [x, y]
  const k = (performance.now() - a.t0) / a.dur
  if (k >= 1 || a.len <= 0) {
    deslizes.delete(e.id)
    return [x, y]
  }
  const ease = k * k * (3 - 2 * k)
  const alvo = ease * a.len
  let i = 1
  const ac = (k: number) => a.ac[k] ?? a.len
  while (i < a.ac.length - 1 && ac(i) < alvo) i++
  const seg = ac(i) - ac(i - 1)
  const t = seg > 0 ? (alvo - ac(i - 1)) / seg : 1
  const p = pt(a.pts, i - 1)
  const q = pt(a.pts, i)
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
}

export function deslizando(): boolean {
  return deslizes.size > 0
}

export function deslizaMudados(antigos: readonly Elemento[], novos: readonly Elemento[], via?: unknown): void {
  const pos = new Map<number, Xy>()
  for (const e of antigos)
    if (e.tipo === 'TOKEN') pos.set(e.id, { x: num(e.dados.x, Number.NaN), y: num(e.dados.y, Number.NaN) })
  for (const e of novos) {
    const p = pos.get(e.id)
    if (e.tipo !== 'TOKEN' || !p || MP.arrastando?.includes(e.id)) continue
    desliza(e.id, p, { x: num(e.dados.x, 0), y: num(e.dados.y, 0) }, via)
  }
}

/* ---------- LEITURA ---------- */

export function guarda(e: Elemento): void {
  const i = MP.els.findIndex((x) => x.id === e.id)
  if (i >= 0) MP.els[i] = e
  else MP.els.push(e)
}

export function guardaElemento(e: Elemento): void {
  guarda(e)
  repinta()
}

export function trocaNaLista(m: Mapa | null | undefined): void {
  if (!m) return
  const i = MP.lista.findIndex((x) => x.id === m.id)
  if (i >= 0) MP.lista[i] = m
}

function chaveMapa(m: Mapa | null): string {
  if (!m) return ''
  const { seq: _s, ...c } = m
  return JSON.stringify(c)
}

export async function carregaLista(): Promise<Mapa[]> {
  const l = await api<Mapa[]>(rota())
  MP.lista = Array.isArray(l) ? l : []
  return MP.lista
}

function escolhido(): number | null {
  const quer = MP.querAbrir
  MP.querAbrir = null
  const m = doMapa(quer) ?? doMapa(MP.id) ?? MP.lista.find((x) => x.ativo) ?? (gm() ? MP.lista[0] : null)
  return m ? m.id : null
}

export async function sincroniza(): Promise<void> {
  const c = MP.cid
  MP.carregando = true
  try {
    await carregaLista()
    if (c !== MP.cid) return
    MP.carregado = true
    await abrir(escolhido())
  } catch (e) {
    MP.carregado = true
    repinta()
    aviso(mensagemDeErro(e) || traduz('Não consegui ler os mapas'), 'erro')
  } finally {
    MP.carregando = false
    mudou()
  }
}

export function zeraMapa(): void {
  MP.id = null
  MP.mapa = null
  MP.els = []
  MP.seq = 0
  MP.vista = null
  MP.rota = null
  selecionaIds([])
}

export async function abrir(id: number | null): Promise<void> {
  const troca = id !== MP.id
  if (troca) {
    zeraMapa()
    MP.regua = null
    MP.area = null
    MP.rascunho = null
  }
  MP.id = id
  if (!MP.id) {
    repinta()
    return
  }
  await recarrega()
}

export async function recarrega(): Promise<void> {
  const id = MP.id
  try {
    const r = await api<RespostaEstado>(rota('/' + id))
    if (id === MP.id) aplicaEstado(r)
  } catch (e) {
    if ((e as { status?: number })?.status === 404 && id === MP.id) {
      MP.id = null
      void sincroniza()
      return
    }
    aviso(mensagemDeErro(e) || traduz('Não consegui abrir o mapa'), 'erro')
  }
}

export function aplicaEstado(r: RespostaEstado | null): void {
  if (!r) return
  MP.seq = r.seq ?? 0
  if (r.igual) return
  const mesmo = chaveMapa(MP.mapa) === chaveMapa(r.mapa)
  if (mesmo) deslizaMudados(MP.els, r.elementos ?? [])
  MP.mapa = r.mapa
  MP.els = r.elementos ?? []
  if ((r.vista?.png ?? '') !== (MP.vista?.png ?? '')) MP.vistaV += 1
  MP.vista = r.vista ?? null
  podaSel()
  trocaNaLista(r.mapa)
  repinta()
}

let recargaT = 0

export function agendaRecarga(): void {
  clearTimeout(recargaT)
  recargaT = window.setTimeout(() => {
    if (MP.arrastando) {
      agendaRecarga()
      return
    }
    void recarrega()
  }, 150)
}

export function zeraTudo(): void {
  MP.lista = []
  zeraMapa()
  MP.carregado = false
  MP.ocultas = {}
  MP.pings = []
  MP.cameras = {}
  deslizes.clear()
  visaoCache = null
}

const LEVA_VALE_MS = 15000
let levaGuardada: { mapa: number; c: { x: number; y: number; z: number }; em: number } | null = null

export function levaCameras(c: { x: number; y: number; z: number }, mapa: number): void {
  levaGuardada = { mapa, c, em: Date.now() }
  for (const f of ouvintesCamera) f(c)
}

export function tiraLevaGuardada(): { x: number; y: number; z: number } | null {
  const g = levaGuardada
  levaGuardada = null
  if (!g || g.mapa !== MP.id || Date.now() - g.em > LEVA_VALE_MS) return null
  return g.c
}

export function marcaAtivo(ativo: unknown): void {
  for (const m of MP.lista) m.ativo = m.id === Number(ativo)
  if (!gm()) {
    zeraMapa()
    void sincroniza()
    return
  }
  if (MP.mapa) MP.mapa.ativo = MP.mapa.id === Number(ativo)
  repinta()
}

/* ---------- PEÇAS ---------- */

export function caixaDoEl(e: Elemento): Caixa {
  return caixaDe(e, lado())
}

export function raio(e: Elemento): number {
  return raioToken(e, lado())
}

export function variantesDe(e: Elemento | null): { id: string; nome?: string; img: string }[] {
  return Array.isArray(e?.dados.vars) ? (e.dados.vars ?? []) : []
}

export function alvoRapido(): Elemento | null {
  if (MP.multi.length || MP.sel == null || MP.arrastando || MP.segurando) return null
  if (MP.ferramenta !== 'mover' && MP.ferramenta !== 'selecionar') return null
  const e = el(MP.sel)
  if (!e || oculto(e)) return null
  return gm() || (e.tipo === 'TOKEN' && e.meu) ? e : null
}
