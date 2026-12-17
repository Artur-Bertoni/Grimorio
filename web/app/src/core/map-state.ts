import { api, mensagemDeErro } from './api'
import {
  pt, arred, arredPts, caixaDe, dentroFog, dentroPoli, GRADE_PADRAO, ladoDe, num, poligonoVisao, raioToken, trechosDe, VISAO_PADRAO,
  type Area, type Caixa, type Elemento, type Grade, type Mapa, type Pt, type Regras, type VistaJogador, type Xy,
} from './map-geometry'
import { marcaErro, marcaSalvando, marcaSalvo } from './saving'
import { lojaApp, vocabAgora } from './state'
import { criaLoja, gravarLocal, lerLocal, useLoja } from './store'
import { aviso, avisoAcao } from '../layers/layers'
import { avisaTurno } from '../layers/moments'
import { nivelAgora } from '../motion/level'
import { som } from '../motion/sounds'

/* ---------- TIPOS ---------- */

export type Ferramenta =
  | 'mover' | 'selecionar' | 'ping' | 'regua' | 'a-cone' | 'a-circulo' | 'a-linha'
  | 'linha' | 'circulo' | 'retangulo' | 'poligono' | 'marca' | 'livre' | 'parede' | 'fog' | 'pincel'

export type Ping = { x: number; y: number; quem: string; t: number }
export type Regua = { a: Xy; b: Xy; pts?: Xy[]; fim?: boolean; cursor?: Xy | null }
export type Medida = {
  x0: number; y0: number; x1: number; y1: number
  el?: Elemento; destino?: { x: number; y: number; R: number }
  trilha?: Pt[]; semCaminho?: boolean; contorno?: boolean; rotaChave?: string; visao?: boolean
}
export type Rascunho = { forma: string; pts: Pt[]; cursor?: Xy | null; larg?: number; ponta?: string; suave?: boolean }
export type EstiloDesenho = { cor: string; esp: number; preench: number; vis: boolean }
export type Pincel = { casas: number; ponta: string; suave: boolean }
export type Camera = { z: number; x: number; y: number; novo: boolean; modo?: 'inteiro' | 'preenche' }

type Deslize = { pts: Pt[]; ac: number[]; len: number; dur: number; t0: number }
type Rota = { chave?: string; r?: Pt[] | false | null; indo?: string | null; quer?: { chave: string; id: number; x: number; y: number; trajeto: Pt[] } | null }
type RespostaEstado = { seq?: number; igual?: boolean; mapa: Mapa; elementos?: Elemento[]; vista?: VistaJogador | null }
type Evento = Record<string, unknown> & { tipo?: string }

export const CAMADAS = ['cenario', 'objetos', 'personagens', 'npcs', 'decoracao'] as const
export const CORES: [string, string][] = [['ouro', 'Dourado'], ['sangue', 'Vermelho'], ['neutro', 'Neutro'], ['ok', 'Verde'], ['aviso', 'Laranja']]
export const PAREDES: [string, string][] = [['parede', 'Parede'], ['janela', 'Janela'], ['porta', 'Porta']]
export const FOG_MODOS: [string, string][] = [['nenhum', 'Desligada'], ['manual', 'Manual'], ['visao', 'Pela visão']]
export const FORMAS_FOG: [string, string][] = [['retangulo', 'Retângulo'], ['circulo', 'Círculo'], ['poligono', 'Polígono']]
export const PONTAS: [string, string][] = [['redondo', 'Redondo'], ['quadrado', 'Quadrado'], ['losango', 'Losango']]
export const TAMANHOS: [string, string][] = [['0.5', 'Meia casa'], ['1', '1 casa'], ['2', '2 × 2'], ['3', '3 × 3'], ['4', '4 × 4']]
export const CLIMAS: [string, string][] = [['nenhum', 'Nenhum'], ['chuva', 'Chuva'], ['tempestade', 'Tempestade'], ['neve', 'Neve'], ['neblina', 'Neblina'], ['cinzas', 'Cinzas']]
export const FORMAS_DESENHO = ['linha', 'circulo', 'retangulo', 'poligono', 'marca', 'livre']
export const PING_MS = 3500
const POLL_MS = 3000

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
  areaEfeito: '' as string,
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
  return () => { ouvintesDesenho.delete(fn) }
}

export function aoLevar(fn: (c: { x: number; y: number; z: number }) => void): () => void {
  ouvintesCamera.add(fn)
  return () => { ouvintesCamera.delete(fn) }
}

export function desenha(): void {
  for (const f of ouvintesDesenho) f()
}

function repinta(): void {
  desenha()
  mudou()
}

/* ---------- PAPEL E MAPA ---------- */

export function gm(): boolean {
  return lojaApp.get().papel === 'MESTRE'
}

function cid(): number | null {
  return lojaApp.get().cid
}

function rota(p = ''): string {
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

export function fogOpaco(): boolean {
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
  const nomes: Record<string, string> = { cenario: 'Cenário', objetos: 'Objetos', personagens: Vm('personagens'), npcs: Vm('npcs'), decoracao: 'Decoração' }
  return nomes[id] ?? id
}

export function camadaOculta(id: string): boolean {
  return !!MP.ocultas[id]
}

export function camadaTrancada(id: string): boolean {
  return (regras().trancadas ?? []).includes(id)
}

export function trancado(e: Elemento): boolean {
  return !!e.bloqueado || camadaTrancada(camadaDe(e))
}

export function movivel(e: Elemento): boolean {
  return gm() ? !trancado(e) : !!e.podeMover && !camadaTrancada(camadaDe(e))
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
  const nomes: Record<string, string> = { DESENHO: 'Desenho', PAREDE: 'Parede', FOG: 'Área de névoa' }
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
  return selecao().map(el).filter((e): e is Elemento => !!e)
}

export function alternaSel(id: number): void {
  const l = selecao()
  const i = l.indexOf(id)
  if (i >= 0) l.splice(i, 1)
  else l.push(id)
  selecionaIds(l)
}

function podaSel(): void {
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

export function fontesVisao(): { x: number; y: number; r: number }[] {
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
  if (visaoCache?.sig !== sig) visaoCache = { sig, polis: f.map((s) => ({ ...s, pts: poligonoVisao(s.x, s.y, s.r, t) })) }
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
  aviso(liga ? 'A tela vai acompanhar quem tem a vez' : 'A tela não acompanha mais a vez', 'ok')
  if (liga) {
    MP.vezVista = ''
    desenha()
  }
}

/* ---------- MOVIMENTO NA TELA ---------- */

export function movimentoReduzido(): boolean {
  return nivelAgora() !== 'completo'
}

function desliza(id: number, de: Xy, para: Xy, via: unknown): void {
  if (nivelAgora() === 'desligado' || (de.x === para.x && de.y === para.y) || !Number.isFinite(de.x) || !Number.isFinite(de.y)) {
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

function deslizaMudados(antigos: readonly Elemento[], novos: readonly Elemento[], via?: unknown): void {
  const pos = new Map<number, Xy>()
  for (const e of antigos) if (e.tipo === 'TOKEN') pos.set(e.id, { x: num(e.dados.x, Number.NaN), y: num(e.dados.y, Number.NaN) })
  for (const e of novos) {
    const p = pos.get(e.id)
    if (e.tipo !== 'TOKEN' || !p || MP.arrastando?.includes(e.id)) continue
    desliza(e.id, p, { x: num(e.dados.x, 0), y: num(e.dados.y, 0) }, via)
  }
}

/* ---------- LEITURA ---------- */

function guarda(e: Elemento): void {
  const i = MP.els.findIndex((x) => x.id === e.id)
  if (i >= 0) MP.els[i] = e
  else MP.els.push(e)
}

export function guardaElemento(e: Elemento): void {
  guarda(e)
  repinta()
}

function trocaNaLista(m: Mapa | null | undefined): void {
  if (!m) return
  const i = MP.lista.findIndex((x) => x.id === m.id)
  if (i >= 0) MP.lista[i] = m
}

function chaveMapa(m: Mapa | null): string {
  if (!m) return ''
  const { seq: _s, ...c } = m
  return JSON.stringify(c)
}

async function carregaLista(): Promise<Mapa[]> {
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
    aviso(mensagemDeErro(e) || 'Não consegui ler os mapas', 'erro')
  } finally {
    MP.carregando = false
    mudou()
  }
}

function zeraMapa(): void {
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
    aviso(mensagemDeErro(e) || 'Não consegui abrir o mapa', 'erro')
  }
}

function aplicaEstado(r: RespostaEstado | null): void {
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

function agendaRecarga(): void {
  clearTimeout(recargaT)
  recargaT = window.setTimeout(() => {
    if (MP.arrastando) {
      agendaRecarga()
      return
    }
    void recarrega()
  }, 150)
}

/* ---------- TEMPO REAL ---------- */

let fonte: EventSource | null = null
let fonteT = 0
let poll = 0
let voltas = 0

function eventoDoMapa(d: Evento): boolean {
  return Number(d.mapa) === MP.id
}

function avancaSeq(d: Evento): void {
  MP.seq = Math.max(MP.seq, num(d.seq, 0))
}

function somDaPorta(antes: Elemento, depois: Elemento): void {
  const porta = depois.tipo === 'PAREDE' && depois.dados.kind === 'porta'
  if (porta && !!antes.dados.aberta !== !!depois.dados.aberta && Date.now() - MP.portaSom > 1500) som('porta')
}

const EVENTOS: Record<string, (d: Evento) => void> = {
  ola: () => { void sincroniza() },
  ativo: (d) => {
    for (const m of MP.lista) m.ativo = m.id === Number(d.ativo)
    if (!gm()) {
      zeraMapa()
      void sincroniza()
      return
    }
    if (MP.mapa) MP.mapa.ativo = MP.mapa.id === Number(d.ativo)
    repinta()
  },
  lista: () => { if (gm()) void sincroniza() },
  mapa: (d) => {
    const m = d.mapa as Mapa | undefined
    trocaNaLista(m)
    if (m?.id !== MP.id) return
    if (!gm()) {
      agendaRecarga()
      return
    }
    MP.mapa = m
    avancaSeq(d)
    repinta()
  },
  vista: (d) => { if (eventoDoMapa(d)) agendaRecarga() },
  elemento: (d) => {
    if (!eventoDoMapa(d)) return
    avancaSeq(d)
    const novo = d.el as Elemento
    if (MP.arrastando?.includes(novo.id)) return
    const antes = el(novo.id)
    if (antes) {
      deslizaMudados([antes], [novo], d.via)
      somDaPorta(antes, novo)
    }
    guarda(novo)
    repinta()
  },
  ping: (d) => {
    if (!eventoDoMapa(d)) return
    MP.pings.push({ x: num(d.x, 0), y: num(d.y, 0), quem: !d.meu && typeof d.quem === 'string' ? d.quem : '', t: Date.now() })
    som('ping')
    desenha()
  },
  leva: (d) => {
    if (!eventoDoMapa(d) || gm()) return
    const c = { x: num(d.x, 0), y: num(d.y, 0), z: num(d.z, 1) }
    for (const f of ouvintesCamera) f(c)
  },
  ordem: (d) => {
    if (!eventoDoMapa(d)) return
    avancaSeq(d)
    void recarrega()
  },
  turno: (d) => {
    if (d.novo) avisaTurno(num(d.rodada, 0))
    if (d.mapa != null && eventoDoMapa(d) && (d.novo || num(d.seq, 0) > MP.seq)) recarregaTurno()
  },
  some: (d) => {
    if (!eventoDoMapa(d)) return
    avancaSeq(d)
    MP.els = MP.els.filter((e) => e.id !== Number(d.id))
    podaSel()
    repinta()
  },
}

function evento(d: Evento): void {
  const f = EVENTOS[String(d.tipo)]
  if (f) f(d)
}

function recarregaTurno(): void {
  if (!MP.id) return
  if (MP.arrastando) {
    setTimeout(recarregaTurno, 400)
    return
  }
  void recarrega()
}

function pergunta(): void {
  if (document.hidden || MP.cid !== cid()) return
  if (!MP.id) {
    carregaLista().then(() => { if (MP.lista.length) void sincroniza() }).catch(() => undefined)
    return
  }
  const id = MP.id
  api<RespostaEstado>(rota('/' + id + '?desde=' + MP.seq)).then((r) => {
    if (id !== MP.id || MP.arrastando) return
    aplicaEstado(r)
  }).catch((e: unknown) => {
    if ((e as { status?: number })?.status === 404) {
      MP.id = null
      void sincroniza()
    }
  })
}

function caiParaPolling(): void {
  fonte?.close()
  fonte = null
  clearTimeout(fonteT)
  if (!poll) poll = window.setInterval(pergunta, POLL_MS)
  lojaMapa.set({ modo: 'polling' })
}

function zera(): void {
  MP.lista = []
  zeraMapa()
  MP.carregado = false
  MP.ocultas = {}
  MP.pings = []
  MP.cameras = {}
  deslizes.clear()
  visaoCache = null
}

function desliga(): void {
  fonte?.close()
  fonte = null
  clearTimeout(fonteT)
  if (poll) clearInterval(poll)
  poll = 0
  lojaMapa.set({ modo: '' })
}

let usos = 0

export function usaConexao(c: number): () => void {
  usos += 1
  liga(c)
  let solto = false
  return () => {
    if (solto) return
    solto = true
    usos -= 1
    if (usos === 0) desliga()
  }
}

function liga(c: number): void {
  if (MP.cid !== c) {
    desliga()
    zera()
    MP.cid = c
  }
  if (fonte || poll) return
  if (typeof EventSource === 'undefined') {
    caiParaPolling()
    if (!MP.carregado) void sincroniza()
    return
  }
  const es = new EventSource(rota('/eventos'))
  let ouviu = false
  fonte = es
  voltas = 0
  fonteT = window.setTimeout(() => { if (!ouviu && fonte === es) caiParaPolling() }, 8000)
  es.addEventListener('mapa', (ev) => {
    ouviu = true
    voltas = 0
    if (lojaMapa.get().modo !== 'sse') lojaMapa.set({ modo: 'sse' })
    let d: Evento | null = null
    try {
      d = JSON.parse((ev as MessageEvent<string>).data) as Evento
    } catch {
      d = null
    }
    if (d) evento(d)
  })
  es.onerror = () => {
    if (fonte !== es) return
    voltas += 1
    if (es.readyState === EventSource.CLOSED || voltas >= 4) caiParaPolling()
  }
}

/* ---------- GRAVAR ---------- */

async function grava<T>(promessa: Promise<T>, msg: string): Promise<T> {
  marcaSalvando()
  try {
    const r = await promessa
    marcaSalvo()
    return r
  } catch (e) {
    marcaErro()
    aviso(mensagemDeErro(e) || msg, 'erro')
    throw e
  }
}

function quieto(p: Promise<unknown>): void {
  p.catch(() => undefined)
}

export function avisaLimite(r: Elemento): void {
  const d = r.dados
  aviso('Passou do deslocamento deste turno: usou ' + fmtN(d.usado) + ' de ' + fmtN(d.desl) + ' ' + unidade() + '.', 'aviso')
}

function fmtN(v: unknown): string {
  return String(Math.round(num(v, 0) * 100) / 100).replace('.', ',')
}

export async function mover(e: Elemento, x: number, y: number, trilha?: Pt[]): Promise<void> {
  const ax = e.dados.x
  const ay = e.dados.y
  e.dados.x = x
  e.dados.y = y
  if (ax !== x || ay !== y) som('solta')
  desenha()
  const corpo: Record<string, unknown> = { dados: { x, y } }
  if (trilha?.length) corpo.trajeto = arredPts(trilha)
  try {
    const r = await grava(api<Elemento & { passou?: boolean }>(rota('/' + MP.id + '/elementos/' + e.id), { method: 'PUT', body: corpo }), 'Não consegui mover')
    if (r?.id) guarda(r)
    repinta()
    if (r?.passou) avisaLimite(r)
  } catch {
    e.dados.x = ax
    e.dados.y = ay
    desenha()
  }
}

export async function mudaElemento(e: Elemento, corpo: Record<string, unknown>, msg?: string): Promise<Elemento> {
  const r = await grava(api<Elemento>(rota('/' + MP.id + '/elementos/' + e.id), { method: 'PUT', body: corpo }), msg || 'Não consegui salvar o ' + vocabAgora().vmin('token'))
  if (r?.id) guarda(r)
  repinta()
  return r
}

export async function criaElemento(corpo: Record<string, unknown>, msg?: string): Promise<Elemento> {
  const r = await grava(api<Elemento>(rota('/' + MP.id + '/elementos'), { method: 'POST', body: corpo }), msg || 'Não consegui pôr o ' + vocabAgora().vmin('token'))
  if (r?.id) {
    guarda(r)
    selecionaIds([r.id])
  }
  repinta()
  return r
}

export function criaDesenho(forma: string, pts: Pt[], rotulo = '', efeito = ''): void {
  const e = MP.estilo
  quieto(criaElemento({
    tipo: 'DESENHO', visivel: e.vis,
    dados: { forma, pts: arredPts(pts), cor: e.cor, esp: e.esp, preench: efeito ? Math.max(e.preench, 0.25) : e.preench, rotulo, efeito },
  }, 'Não consegui pôr o desenho'))
}

type ItemLote = { id: number; remover?: boolean; bloqueado?: boolean; visivel?: boolean; ordem?: string; camada?: string; dados?: Record<string, unknown> }

export async function lote(itens: ItemLote[], msg?: string): Promise<{ seq?: number; itens?: (Elemento & { removido?: boolean })[] }> {
  const r = await grava(api<{ seq?: number; itens?: (Elemento & { removido?: boolean })[] }>(rota('/' + MP.id + '/elementos'), { method: 'PUT', body: { itens } }), msg || 'Não consegui salvar')
  MP.seq = Math.max(MP.seq, r?.seq ?? 0)
  for (const x of r?.itens ?? []) {
    if (x.removido) MP.els = MP.els.filter((e) => e.id !== x.id)
    else guarda(x)
  }
  podaSel()
  repinta()
  return r
}

function itensDaAcao(k: string, els: Elemento[], valor?: string): ItemLote[] {
  if (k === 'trancar') {
    const tranca = !els.every((e) => e.bloqueado)
    return els.filter((e) => !!e.bloqueado !== tranca).map((e) => ({ id: e.id, bloqueado: tranca }))
  }
  const soltos = els.filter((e) => !e.bloqueado)
  if (k === 'visivel') {
    const comum = els.filter((e) => e.tipo === 'TOKEN' || e.tipo === 'DESENHO')
    const mostra = !comum.every((e) => e.visivel !== false)
    return comum.filter((e) => !e.bloqueado).map((e) => ({ id: e.id, visivel: mostra }))
  }
  if (k === 'frente' || k === 'tras') {
    const ord = [...soltos].sort((a, b) => MP.els.indexOf(a) - MP.els.indexOf(b))
    if (k === 'tras') ord.reverse()
    return ord.map((e) => ({ id: e.id, ordem: k }))
  }
  return soltos.filter((e) => (e.tipo === 'TOKEN' || e.tipo === 'DESENHO') && camadaDe(e) !== valor).map((e) => ({ id: e.id, camada: valor }))
}

export function acaoSelecao(k: string, valor?: string): void {
  const todos = selecionados()
  const els = todos.filter((e) => !camadaTrancada(camadaDe(e)))
  if (!todos.length) return
  if (k === 'remover') {
    removeSelecao(els, todos.length - els.length)
    return
  }
  const itens = itensDaAcao(k, els, valor)
  if (!itens.length) {
    aviso('Nada para mudar: o que está trancado precisa ser destrancado antes.', 'aviso')
    return
  }
  quieto(lote(itens))
}

function removeSelecao(els: Elemento[], deFora: number): void {
  const soltos = els.filter((e) => !e.bloqueado)
  const presos = els.length - soltos.length + deFora
  if (!soltos.length) {
    aviso('Está trancado: destranque para remover.', 'aviso')
    return
  }
  const mid = MP.id
  lote(soltos.map((e) => ({ id: e.id, remover: true })), 'Não consegui remover').then((r) => {
    avisoAcao(soltos.length + ' removidos' + (presos ? ' (' + presos + ' trancados ficaram)' : ''), 'Desfazer', () => {
      if (mid === MP.id) void desfazComAviso(r?.seq)
    })
  }).catch(() => undefined)
}

export async function removeElemento(e: Elemento): Promise<void> {
  const mid = MP.id
  try {
    const r = await grava(api<{ seq?: number }>(rota('/' + mid + '/elementos/' + e.id), { method: 'DELETE' }), 'Não consegui remover')
    MP.els = MP.els.filter((x) => x.id !== e.id)
    podaSel()
    repinta()
    avisoAcao(nomeDoTipo(e) + ' removido', 'Desfazer', () => {
      if (mid === MP.id) void desfazComAviso(r?.seq)
    })
  } catch {
    return
  }
}

async function desfazComAviso(seq?: number): Promise<void> {
  if (await desfaz(seq)) aviso('Desfeito')
}

type Desfeito = { seq?: number; id: number; el?: Elemento | null; outros?: { id: number; el?: Elemento | null }[] }

export async function desfaz(seq?: number | string): Promise<Desfeito | null> {
  const mid = MP.id
  if (!mid) return null
  try {
    const r = await api<Desfeito>(rota('/' + mid + '/desfazer'), { method: 'POST', body: seq ? { seq: Number(seq) } : {} })
    if (mid !== MP.id || !r) return r
    MP.seq = Math.max(MP.seq, r.seq ?? 0)
    const todos = [r, ...(r.outros ?? [])]
    for (const x of todos) {
      if (x.el) guarda(x.el)
      else MP.els = MP.els.filter((e) => e.id !== x.id)
    }
    const vivos = todos.filter((x) => x.el).map((x) => x.id)
    if (vivos.length) selecionaIds(vivos)
    else podaSel()
    repinta()
    return r
  } catch (e) {
    const nada = (e as { status?: number })?.status === 409
    aviso(nada ? 'Não há nada seu para desfazer' : mensagemDeErro(e) || 'Não consegui desfazer', nada ? 'aviso' : 'erro')
    return null
  }
}

/* ---------- MAPA ---------- */

export async function criaMapa(corpo: Record<string, unknown>): Promise<Mapa> {
  const m = await grava(api<Mapa>(rota(), { method: 'POST', body: corpo }), 'Não consegui criar o ' + vocabAgora().vmin('mapa'))
  MP.lista.push(m)
  MP.querAbrir = m.id
  await sincroniza()
  return m
}

export async function salvaMapa(corpo: Record<string, unknown>): Promise<Mapa> {
  const m = await grava(api<Mapa>(rota('/' + MP.id), { method: 'PUT', body: corpo }), 'Não consegui salvar o ' + vocabAgora().vmin('mapa'))
  MP.mapa = m
  trocaNaLista(m)
  repinta()
  return m
}

export function salvaRegras(mais: Regras): Promise<Mapa> {
  return salvaMapa({ regras: { ...regras(), ...mais } })
}

export async function ativa(id: number, liga: boolean): Promise<void> {
  const r = await grava(api<{ ativo?: number | null }>(rota('/' + id + '/ativo'), { method: 'POST', body: { ativo: liga } }), 'Não consegui trocar o ' + vocabAgora().vmin('mapa') + ' ativo')
  EVENTOS.ativo?.({ ativo: r ? r.ativo : null })
}

export async function apagaMapa(id: number): Promise<void> {
  await grava(api(rota('/' + id), { method: 'DELETE' }), 'Não consegui apagar o ' + vocabAgora().vmin('mapa'))
  if (id === MP.id) zeraMapa()
  await sincroniza()
}

export function ping(p: Xy): void {
  if (!MP.id) return
  if (lojaMapa.get().modo !== 'sse') {
    MP.pings.push({ x: p.x, y: p.y, quem: '', t: Date.now() })
    som('ping')
    desenha()
  }
  api(rota('/' + MP.id + '/ping'), { method: 'POST', body: { x: arred(p.x), y: arred(p.y) } }).catch(() => undefined)
}

export async function leva(c: { x: number; y: number; z: number }): Promise<void> {
  if (!MP.id) return
  await grava(api(rota('/' + MP.id + '/leva'), { method: 'POST', body: { x: arred(c.x), y: arred(c.y), z: Math.round(c.z * 100) / 100 } }), 'Não consegui levar a visão de todos')
}

export function alternaPorta(e: Elemento): void {
  som('porta')
  MP.portaSom = Date.now()
  quieto(mudaElemento(e, { dados: { aberta: !e.dados.aberta } }, 'Não consegui mexer na porta'))
}

export function trocaVariante(e: Elemento, id: string): void {
  const d = e.dados
  const v = (d.vars ?? []).find((x) => x.id === id)
  if (!v || d.variante === id) return
  const antes = { variante: d.variante, img: d.img }
  d.variante = id
  d.img = v.img
  desenha()
  mudaElemento(e, { dados: { variante: id } }, 'Não consegui trocar a variação').catch(() => {
    d.variante = antes.variante
    d.img = antes.img
    desenha()
  })
}

/* ---------- PAREDE E NEVOA ---------- */

export function criaForma(forma: string, pts: Pt[]): void {
  if (MP.ferramenta === 'parede') {
    quieto(criaElemento({ tipo: 'PAREDE', dados: { kind: MP.paredeKind, pts: arredPts(pts), aberta: false } }, 'Não consegui pôr a parede'))
    return
  }
  if (MP.ferramenta === 'fog') {
    quieto(criaElemento({ tipo: 'FOG', dados: { forma, pts: arredPts(pts), revela: MP.fogRevela } }, 'Não consegui desenhar a névoa'))
    return
  }
  criaDesenho(forma, pts)
}

export function criaTraco(r: Rascunho): void {
  quieto(criaElemento({
    tipo: 'FOG',
    dados: { forma: 'traco', pts: arredPts(r.pts.length > 100 ? afina(r.pts) : r.pts), larg: r.larg, ponta: r.ponta, suave: r.suave !== false, revela: MP.fogRevela },
  }, 'Não consegui pintar a névoa'))
}

function afina(pts: Pt[]): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < 100; i++) out.push(pt(pts, Math.round((i * (pts.length - 1)) / 99)))
  return out
}

export async function cobreTudo(): Promise<void> {
  const l = MP.els.filter((e) => e.tipo === 'FOG')
  if (!l.length) return
  await lote(l.map((e) => ({ id: e.id, remover: true })), 'Não consegui cobrir o mapa')
}

export async function revelaTudo(): Promise<void> {
  const m = MP.mapa
  if (!m) return
  await cobreTudo()
  await criaElemento({ tipo: 'FOG', dados: { forma: 'retangulo', pts: [[0, 0], [m.largura, m.altura]], revela: true } }, 'Não consegui revelar o mapa')
}

export function trancaCamada(id: string): void {
  const t = [...(regras().trancadas ?? [])]
  const i = t.indexOf(id)
  if (i >= 0) t.splice(i, 1)
  else t.push(id)
  quieto(salvaRegras({ trancadas: t }))
}

/* ---------- ROTA DO JOGADOR ---------- */

export function chaveRota(e: Elemento, x: number, y: number): string {
  return e.id + ':' + arred(x) + ',' + arred(y)
}

export function rotaDoServidor(e: Elemento, x: number, y: number, trilha: Pt[]): Pt[] | false | null {
  if (gm() || !MP.vista?.paredes) return null
  MP.rota ??= {}
  const R = MP.rota
  const chave = chaveRota(e, x, y)
  if (R.chave === chave) return R.r ?? null
  if (R.indo !== chave) {
    R.quer = { chave, id: e.id, x: arred(x), y: arred(y), trajeto: arredPts(trilha.slice(1, -1)) }
    pedeRota()
  }
  return null
}

function pedeRota(): void {
  const R = MP.rota
  if (!R || R.indo || !R.quer) return
  const q = R.quer
  R.quer = null
  R.indo = q.chave
  api<{ livre?: boolean; semCaminho?: boolean; pts?: Pt[] }>(rota('/' + MP.id + '/rota'), { method: 'POST', body: { id: q.id, x: q.x, y: q.y, trajeto: q.trajeto } })
    .then((r) => {
      R.chave = q.chave
      if (r.livre) R.r = null
      else R.r = r.semCaminho ? false : (r.pts ?? null)
      aplicaRota(q.chave, R.r)
    })
    .catch(() => undefined)
    .finally(() => {
      R.indo = null
      pedeRota()
    })
}

function aplicaRota(chave: string, r: Pt[] | false | null | undefined): void {
  const a = MP.medida
  if (a?.rotaChave !== chave) return
  a.semCaminho = r === false
  a.contorno = Array.isArray(r)
  if (Array.isArray(r)) a.trilha = r
  desenha()
}

/* ---------- TURNO ---------- */

export async function novoTurno(): Promise<void> {
  if (!gm()) return
  await api(rota('/turno'), { method: 'POST' }).catch(() => null)
}

export function tokenDoElenco(elencoId: string): string {
  const t = MP.els.find((e) => e.tipo === 'TOKEN' && String(e.dados.elencoId ?? '') === elencoId)
  return t ? String(t.id) : ''
}

export function caixaDoEl(e: Elemento): Caixa {
  return caixaDe(e, lado())
}

export function raio(e: Elemento): number {
  return raioToken(e, lado())
}

export function variantesDe(e: Elemento | null): { id: string; nome?: string; img: string }[] {
  return Array.isArray(e?.dados.vars) ? (e.dados.vars ?? []) : []
}

export function alvoDasVariantes(): Elemento | null {
  if (MP.multi.length || MP.sel == null || MP.arrastando) return null
  const e = el(MP.sel)
  if (e?.tipo !== 'TOKEN' || oculto(e) || variantesDe(e).length < 2 || !(gm() || e.meu)) return null
  return e
}
