import { t as traduz } from '@/shared/i18n/i18n'
import { lojaGuia, mudaGuia, type CenaGuia, type Guia, type SessaoGuia } from '@/shared/state/guide'
import { sincronizaTurno } from '@/features/map/map-turn'
import { moverNaLista, uid } from '@/shared/lib/paths'
import { CORES_T, novaSessao } from './session-list'
import { salvarMesa } from '@/shared/state/state'
import { criaLoja, useLoja } from '@/shared/state/store'
import type { Vocab } from '@/shared/lib/vocab'
import { ESTREITA } from '@/shared/lib/viewport'

/* ---------- TIPOS ---------- */

type TipoBloco = 'leitura' | 'lista' | 'quem' | 'avancar' | 'dialogo' | 'nota' | 'testes' | 'trilha' | 'imagens'

export const TIPOS_BLOCO = (): [TipoBloco, string][] => [
  ['leitura', traduz('Leitura em voz alta')],
  ['lista', traduz('Lista')],
  ['quem', traduz('Quem está lá')],
  ['avancar', traduz('Para avançar')],
  ['dialogo', traduz('Diálogo')],
  ['nota', traduz('Segredo só seu')],
  ['testes', traduz('Testes')],
  ['trilha', traduz('Trilha')],
  ['imagens', traduz('Imagens')],
]

export const MARCAS = (): [string, string][] => [
  ['nota', traduz('sem marca')],
  ['gancho', 'gancho'],
  ['pista', 'pista'],
  ['item', 'item'],
  ['forcado', traduz('obrigatório')],
]

export type ItemQuem = { t: string; motiva?: string; img?: string }
export type ItemAvancar = { t: string; tipo?: string; sub?: string[] }
export type ItemDialogo = { quem?: string; fala: string }
export type ItemTeste = { p?: string; t: string; f?: string[] }
export type ItemTrilha = { sit?: string; faixa: string; cat?: string }

export type BlocoCena = {
  tipo: string
  rotulo?: string
  nota?: string
  texto?: string
  itens?: unknown[]
  [k: string]: unknown
}

export type Territorio = { id: string; nome: string; cor?: string; x?: number; y?: number; padrao?: boolean }

type Obrigatorio = { cid: string; n: string; texto: string }

export function nomeTipo(t: string): string {
  return TIPOS_BLOCO().find((x) => x[0] === t)?.[1] ?? t
}

export function txt(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : ''
}

function lista<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : []
}

export function territoriosDe(s: SessaoGuia): Territorio[] {
  return lista<Territorio>(s.territorios)
}

export function blocosDe(c: CenaGuia): BlocoCena[] {
  return lista<BlocoCena>(c.blocos)
}

export function itensDe<T>(b: BlocoCena): T[] {
  return lista<T>(b.itens)
}

export function blocoDoTipo(c: CenaGuia, tipo: string): BlocoCena | undefined {
  return blocosDe(c).find((b) => b.tipo === tipo)
}

export function territorioDe(s: SessaoGuia, id: unknown): Territorio {
  const t = territoriosDe(s).find((x) => x.id === id)
  return t ?? { id: '', nome: '—', cor: 'var(--line2)' }
}

export function sessaoDe(g: Guia | null, sid: string): SessaoGuia | null {
  return g?.sessoes.find((s) => s.id === sid) ?? null
}

export function cenaDe(s: SessaoGuia | null, cid: string): CenaGuia | null {
  return s?.cenas.find((c) => c.id === cid) ?? null
}

/* ---------- ESTADO DA TELA ---------- */

type EstadoSessao = { ini: boolean; aberta: string; rbox: string; painel: boolean; escolheu: boolean }

export function painelFechadoDeSaida(): boolean {
  return globalThis.matchMedia?.(ESTREITA).matches ?? false
}

export const lojaSessao = criaLoja<EstadoSessao>({
  ini: false,
  aberta: '',
  rbox: 'obrig',
  painel: !painelFechadoDeSaida(),
  escolheu: false,
})

export function useSessaoUi<S>(seletor: (e: EstadoSessao) => S): S {
  return useLoja(lojaSessao, seletor)
}

/* ---------- BLOCOS ---------- */

const NOVO_ITEM: Record<string, () => unknown> = {
  lista: () => '',
  quem: () => ({ t: '', motiva: '', img: '' }),
  avancar: () => ({ t: '', tipo: 'nota', sub: [] }),
  dialogo: () => ({ quem: '', fala: '' }),
  testes: () => ({ p: '', t: '', f: [] }),
  trilha: () => ({ sit: '', faixa: '', cat: '' }),
}

export const ADD_DO_BLOCO: Record<string, string> = {
  lista: 'item',
  quem: 'pessoa',
  avancar: 'item',
  dialogo: 'fala',
  testes: 'teste',
  trilha: 'faixa',
}

export function novoItem(tipo: string): unknown {
  return NOVO_ITEM[tipo]?.() ?? ''
}

export function temNovoItem(tipo: string): boolean {
  return tipo in NOVO_ITEM
}

function novoBloco(tipo: string): BlocoCena {
  if (tipo === 'leitura') return { tipo, rotulo: '', nota: '', texto: '' }
  if (tipo === 'nota') return { tipo, rotulo: '', texto: '' }
  return { tipo, rotulo: '', itens: temNovoItem(tipo) ? [novoItem(tipo)] : [] }
}

const SEM_CONTEUDO = new Set(['tipo', 'cat', 'id', 'n'])

export function vazio(x: unknown): boolean {
  if (x === null || x === undefined) return true
  if (typeof x === 'string') return !x.trim()
  if (Array.isArray(x)) return x.every(vazio)
  if (typeof x === 'object') return Object.entries(x).every(([k, v]) => SEM_CONTEUDO.has(k) || vazio(v))
  return false
}

export function limpa<T>(x: T): T {
  if (Array.isArray(x)) return x.filter((y) => !vazio(y)).map((y) => limpa(y)) as T
  if (x && typeof x === 'object') {
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Array.isArray(v) ? limpa(v) : v])) as T
  }
  return x
}

/* ---------- MUDANCAS ---------- */

export function mudaSessao(sid: string, fn: (s: SessaoGuia) => SessaoGuia): void {
  mudaGuia((g) => {
    let mudou = false
    const sessoes = g.sessoes.map((s) => {
      if (s.id !== sid) return s
      const nova = fn(s)
      mudou = nova !== s
      return nova
    })
    return mudou ? { ...g, sessoes } : g
  })
}

export function mudaCena(sid: string, cid: string, fn: (c: CenaGuia) => CenaGuia): void {
  mudaSessao(sid, (s) => {
    let mudou = false
    const cenas = s.cenas.map((c) => {
      if (c.id !== cid) return c
      const nova = fn(c)
      mudou = nova !== c
      return nova
    })
    return mudou ? { ...s, cenas } : s
  })
}

export function mudaBloco(sid: string, cid: string, bi: number, fn: (b: BlocoCena) => BlocoCena): void {
  mudaCena(sid, cid, (c) => {
    const blocos = blocosDe(c)
    const b = blocos[bi]
    if (!b) return c
    const novo = fn(b)
    return novo === b ? c : { ...c, blocos: blocos.map((x, i) => (i === bi ? novo : x)) }
  })
}

export function blocoAgora(sid: string, cid: string, bi: number): BlocoCena | null {
  const c = cenaDe(sessaoDe(lojaGuia.get().guia, sid), cid)
  return c ? (blocosDe(c)[bi] ?? null) : null
}

export function cenaAgora(sid: string, cid: string): CenaGuia | null {
  return cenaDe(sessaoDe(lojaGuia.get().guia, sid), cid)
}

export function sessaoAgora(sid: string): SessaoGuia | null {
  return sessaoDe(lojaGuia.get().guia, sid)
}

export function poeBloco(sid: string, cid: string, tipo: string): number {
  let i = -1
  mudaCena(sid, cid, (c) => {
    const blocos = blocosDe(c)
    i = blocos.length
    return { ...c, blocos: [...blocos, novoBloco(tipo)] }
  })
  return i
}

export function tiraBloco(sid: string, cid: string, bi: number): void {
  mudaCena(sid, cid, (c) => ({ ...c, blocos: blocosDe(c).filter((_, i) => i !== bi) }))
}

export function ordenaBlocos(sid: string, cid: string, de: number, para: number): void {
  mudaCena(sid, cid, (c) => ({ ...c, blocos: moverNaLista(blocosDe(c), de, para) }))
}

export function alternaFeito(sid: string, cid: string): void {
  mudaCena(sid, cid, (c) => ({ ...c, feito: !c.feito }))
}

export function poeCena(sid: string, tid: string, Vm: Vocab): string {
  const id = uid('c')
  mudaSessao(sid, (s) => {
    let terrs = territoriosDe(s)
    if (!terrs.length) terrs = [{ id: uid('t'), nome: Vm('territorio') + ' 1', cor: CORES_T[0]?.[0], padrao: true }]
    const territorio = terrs.some((t) => t.id === tid) ? tid : (terrs[0]?.id ?? '')
    const cena: CenaGuia = {
      id,
      n: Vm('cena') + ' ' + (s.cenas.length + 1),
      titulo: '',
      territorio,
      feito: false,
      blocos: [],
    }
    return { ...s, territorios: terrs, cenas: [...s.cenas, cena] }
  })
  return id
}

export function tiraCena(sid: string, cid: string): void {
  mudaSessao(sid, (s) => ({ ...s, cenas: s.cenas.filter((c) => c.id !== cid) }))
}

export function ordenaCenas(sid: string, de: number, para: number): void {
  mudaSessao(sid, (s) => ({ ...s, cenas: moverNaLista(s.cenas, de, para) }))
}

export function moveCena(sid: string, id: string, terrId: string, k: number): void {
  mudaSessao(sid, (s) => {
    const c = s.cenas.find((x) => x.id === id)
    if (!c) return s
    const resto = s.cenas.filter((x) => x.id !== id)
    const movida = { ...c, territorio: terrId }
    const doTerr = resto.filter((x) => x.territorio === terrId)
    let destino = resto.length
    const alvo = doTerr[k]
    if (alvo) destino = resto.indexOf(alvo)
    else if (doTerr.length) destino = resto.indexOf(doTerr.at(-1) as CenaGuia) + 1
    const cenas = [...resto]
    cenas.splice(destino, 0, movida)
    return { ...s, cenas }
  })
}

export function moveTerritorio(sid: string, tid: string, x: number, y: number): void {
  mudaSessao(sid, (s) => ({ ...s, territorios: territoriosDe(s).map((t) => (t.id === tid ? { ...t, x, y } : t)) }))
}

/* ---------- PAINEL ---------- */

function corta(t: string, n: number): string {
  return t.length > n ? t.slice(0, n) + '…' : t
}

export function obrigatorios(s: SessaoGuia): Obrigatorio[] {
  const out: Obrigatorio[] = []
  for (const c of s.cenas) {
    const n = txt(c.n)
    if (c.forcado) out.push({ cid: c.id, n, texto: txt(c.titulo) })
    const ab = blocoDoTipo(c, 'avancar')
    for (const a of ab ? itensDe<ItemAvancar>(ab) : []) {
      if (a.tipo === 'forcado') out.push({ cid: c.id, n, texto: corta(txt(a.t), 92) })
    }
  }
  return out
}

export function progresso(s: SessaoGuia): { feitas: number; total: number; pc: number } {
  const total = s.cenas.length
  const feitas = s.cenas.filter((c) => c.feito).length
  return { feitas, total, pc: total ? Math.round((feitas / total) * 100) : 0 }
}

/* ---------- ENCERRAR ---------- */

type Encerramento = { guia: Guia; prox: SessaoGuia | null; pend: CenaGuia[]; movTerr: string[] }

const IDS = ['npcIds', 'localIds', 'pistaIds'] as const

function juntaIds(a: SessaoGuia, b: SessaoGuia): Partial<SessaoGuia> {
  const out: Record<string, string[]> = {}
  for (const k of IDS) {
    const destino = lista<string>(b[k])
    out[k] = [...destino, ...lista<string>(a[k]).filter((id) => !destino.includes(id))]
  }
  return out
}

function proximaDe(g: Guia, s: SessaoGuia): SessaoGuia | null {
  return g.sessoes.find((x) => Number(x.numero) === (Number(s.numero) || 0) + 1) ?? null
}

export function encerra(g: Guia, sid: string, Vm: Vocab): Encerramento | null {
  const s = sessaoDe(g, sid)
  if (!s) return null
  const pend = s.cenas.filter((c) => !c.feito)
  if (!pend.length) {
    return {
      guia: { ...g, sessoes: g.sessoes.map((x) => (x.id === sid ? { ...x, status: 'encerrada' } : x)) },
      prox: null,
      pend,
      movTerr: [],
    }
  }
  let base = g
  let prox = proximaDe(g, s)
  if (!prox) {
    const r = novaSessao(g, (Number(s.numero) || 0) + 1, '', '', Vm)
    base = r.guia
    prox = r.sessao
  }
  const daqui = territoriosDe(s)
  const terrs = [...territoriosDe(prox)]
  const movTerr: string[] = []
  for (const c of pend) {
    const t = daqui.find((x) => x.id === c.territorio)
    if (t && !terrs.some((x) => x.id === t.id)) {
      terrs.push({ id: t.id, nome: t.nome, cor: t.cor })
      movTerr.push(t.nome)
    }
  }
  const cenas = [...prox.cenas, ...pend]
  const primeiro = terrs[0]
  if (terrs.length > 1 && primeiro?.padrao && !cenas.some((c) => c.territorio === primeiro.id)) terrs.shift()
  const novaProx: SessaoGuia = { ...prox, ...juntaIds(s, prox), territorios: terrs, cenas }
  const novaS: SessaoGuia = { ...s, status: 'encerrada', cenas: s.cenas.filter((c) => !!c.feito) }
  const proxId = prox.id
  const sessoes = base.sessoes.map((x) => {
    if (x.id === sid) return novaS
    if (x.id === proxId) return novaProx
    return x
  })
  return { guia: { ...base, sessoes }, prox: novaProx, pend, movTerr }
}

/* ---------- INICIATIVA ---------- */

export type EntradaIni = {
  id: string
  nome: string
  v: string | number
  oc?: boolean
  elencoId?: string
  tokenId?: string
}
export type Ini = { lista: EntradaIni[]; vez: string; rodada: number }

export function iniDe(s: SessaoGuia | null): Ini {
  const i = s?.ini && typeof s.ini === 'object' ? (s.ini as Partial<Ini>) : {}
  return { lista: lista<EntradaIni>(i.lista), vez: txt(i.vez), rodada: Number(i.rodada) || 1 }
}

export function iniOrdem(ini: Ini): EntradaIni[] {
  return [...ini.lista].sort((a, b) => (Number(b.v) || 0) - (Number(a.v) || 0))
}

export function semValor(v: unknown): boolean {
  return v === '' || v === null || v === undefined
}

function espelho(ini: Ini): Record<string, unknown> | null {
  const o = iniOrdem(ini)
  if (!o.length) return null
  return {
    rodada: ini.rodada,
    vez: Math.max(
      0,
      o.findIndex((x) => x.id === ini.vez),
    ),
    lista: o.map((x) => ({ nome: x.oc ? '???' : x.nome, v: x.oc ? '' : x.v })),
  }
}

export function mudaIni(sid: string, fn: (ini: Ini) => Ini): Ini | null {
  let nova: Ini | null = null
  mudaSessao(sid, (s) => {
    nova = fn(iniDe(s))
    return { ...s, ini: nova }
  })
  if (nova) {
    const pub = espelho(nova)
    salvarMesa({ ini: pub })
    sincronizaTurno(nova, pub)
  }
  return nova
}

export function primeiroDaVez(ini: Ini): string {
  return iniOrdem(ini)[0]?.id ?? ''
}

export function passaVez(ini: Ini): Ini {
  const o = iniOrdem(ini)
  if (!o.length) return ini
  let i = o.findIndex((x) => x.id === ini.vez) + 1
  let rodada = ini.rodada
  if (i >= o.length) {
    i = 0
    rodada += 1
  }
  return { ...ini, vez: o[i]?.id ?? '', rodada }
}

export const INI_VAZIA: Ini = { lista: [], vez: '', rodada: 1 }

const FORMULA_INI = /^(\d{0,2})d(\d{1,4})\s*([+-]\s*\d{1,3})?$/i

export function leFormulaIni(f: string): { n: number; lados: number; soma: number } | null {
  const m = FORMULA_INI.exec(f.trim())
  if (!m) return null
  return { n: Number(m[1]) || 1, lados: Number(m[2]), soma: m[3] ? Number.parseInt(m[3].replaceAll(/\s/g, ''), 10) : 0 }
}
