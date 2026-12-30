import { dataDoIdioma } from '@/shared/i18n/format'
import { t as traduz } from '@/shared/i18n/i18n'
import { api } from '@/shared/lib/api'
import { EL, type TipoElenco } from '@/features/cast/cast-state'
import {
  lojaGuia,
  type CampanhaGuia,
  type CenaGuia,
  type EntradaIndice,
  type Guia,
  type ItemElenco,
  type SessaoGuia,
} from '@/shared/state/guide'
import { nomeDoc } from '@/shared/state/catalog'
import { conteudoDe, fichasDaCampanha, type FichaResumo } from '@/features/sheets/sheets'
import { campanhaAtual, lojaApp, vocabAgora } from '@/shared/state/state'
import { corta, fatia, norm, txt } from '@/shared/lib/text'

/* ---------- INDICE ---------- */

export type PaginaIdx = { d: string; p: number; s?: string; t?: string }
export type DocIdx = { id: string; abrev?: string; nome?: string }
export type Indice = { docs: DocIdx[]; pages: PaginaIdx[] }

type Preparado = { pg: string[]; sq: string[]; tok: Map<string, number[]>; chaves: string[] }

let indice: { cid: number; v: Indice } | null = null
let pedido: { cid: number; p: Promise<Indice> } | null = null
let preparado: { ix: Indice; n: Preparado } | null = null

const VAZIO: Indice = { docs: [], pages: [] }

export function indiceAgora(): Indice | null {
  const cid = lojaApp.get().cid
  return indice?.cid === cid ? indice.v : null
}

export function carregaIndice(): Promise<Indice> {
  const cid = lojaApp.get().cid
  if (cid === null) return Promise.resolve(VAZIO)
  if (indice?.cid === cid) return Promise.resolve(indice.v)
  if (pedido?.cid === cid) return pedido.p
  const p = api<Partial<Indice>>('/api/c/' + cid + '/indice')
    .then((j) => ({ docs: [...(j?.docs ?? [])], pages: [...(j?.pages ?? [])] }))
    .catch(() => VAZIO)
    .then((v) => {
      if (lojaApp.get().cid === cid) {
        indice = { cid, v }
        preparado = null
      }
      if (pedido?.cid === cid) pedido = null
      return v
    })
  pedido = { cid, p }
  return p
}

export function recarregaIndice(): Promise<Indice> {
  indice = null
  pedido = null
  preparado = null
  return carregaIndice()
}

function prepara(ix: Indice): Preparado {
  if (preparado?.ix === ix) return preparado.n
  const pg: string[] = []
  const sq: string[] = []
  const tok = new Map<string, number[]>()
  ix.pages.forEach((p, i) => {
    const t = norm(p.t ?? '')
    pg.push(t)
    sq.push(t.replaceAll(/[^a-z0-9]+/g, ''))
    for (const w of new Set(t.split(/[^a-z0-9]+/))) {
      if (w.length < 2) continue
      const l = tok.get(w)
      if (l) l.push(i)
      else tok.set(w, [i])
    }
  })
  const n = { pg, sq, tok, chaves: [...tok.keys()] }
  preparado = { ix, n }
  return n
}

/* ---------- DADOS DA BUSCA NA CAMPANHA ---------- */

type DadosBusca = {
  categoriasBusca?: unknown
  sinonimos?: unknown
  canonicas?: unknown
  referencia?: unknown
}

export function dadosDaBusca(
  guia: Guia | null = lojaGuia.get().guia,
  mesa: Record<string, unknown> | null = lojaApp.get().mesaBruta,
): DadosBusca {
  if (lojaApp.get().papel === 'MESTRE' && guia) return guia.campanha
  return mesa ?? {}
}

export type Assunto = { id: string; nome: string; termos: string[] | null }

export function assuntosDaBusca(d: DadosBusca = dadosDaBusca()): Assunto[] {
  const l = d.categoriasBusca
  const proprios = Array.isArray(l) ? l : []
  return [
    { id: 'tudo', nome: traduz('Tudo'), termos: null },
    ...proprios.map((c: { nome?: unknown; termos?: unknown }, i) => ({
      id: 'c' + i,
      nome: txt(c?.nome),
      termos: (Array.isArray(c?.termos) ? c.termos : []).map((t) => norm(t).trim()).filter(Boolean),
    })),
  ]
}

function sinonimos(d: DadosBusca): Record<string, string[]> {
  const s = d.sinonimos
  return s && typeof s === 'object' ? (s as Record<string, string[]>) : {}
}

function canonicas(d: DadosBusca): Record<string, [string, number, string?][]> {
  const s = d.canonicas
  return s && typeof s === 'object' ? (s as Record<string, [string, number, string?][]>) : {}
}

type GrupoReferencia = { t: string; itens: string[] }

function referenciaDaBusca(d: DadosBusca = dadosDaBusca()): GrupoReferencia[] {
  const r = d.referencia
  return Array.isArray(r)
    ? r.filter((g): g is GrupoReferencia => !!g && Array.isArray((g as GrupoReferencia).itens))
    : []
}

/* ---------- TRECHO E MARCA ---------- */

function trecho(t: string, q: string): string {
  const n = norm(t)
  const k = norm(q)
  const i = n.indexOf(k)
  if (!k || i < 0) return ''
  const a = Math.max(0, i - 70)
  const b = Math.min(t.length, i + k.length + 110)
  return (a > 0 ? '…' : '') + fatia(t, a, b).replaceAll(/\s+/g, ' ') + (b < t.length ? '…' : '')
}

type Parte = { t: string; ini: number; m?: boolean }

export function partesMarcadas(s: string, q: string): Parte[] {
  const k = norm(q)
  const partes: Parte[] = []
  let p = 0
  if (k) {
    const t = norm(s)
    let i = t.indexOf(k)
    while (i >= 0) {
      partes.push({ t: s.slice(p, i), ini: p }, { t: s.slice(i, i + k.length), ini: i, m: true })
      p = i + k.length
      i = t.indexOf(k, p)
    }
  }
  partes.push({ t: s.slice(p), ini: p })
  return partes.filter((x) => x.t)
}

type Bloco<T> = { ini: number; v: T }

export function emBlocos(texto: string, sep: RegExp): Bloco<string>[] {
  const out: Bloco<string>[] = []
  let ini = 0
  for (const m of texto.matchAll(sep)) {
    out.push({ ini, v: texto.slice(ini, m.index) })
    ini = m.index + m[0].length
  }
  out.push({ ini, v: texto.slice(ini) })
  return out
}

/* ---------- PONTUACAO ---------- */

export type ResultadoLivro = {
  sc: number
  i: number
  d: string
  p: number
  s: string
  sn: string
  ab: string
  canon?: boolean
}

type Mapa = Map<number, number>

function escapa(s: string): string {
  return s.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}

function defineTermo(txt: string, t: string): boolean {
  try {
    return new RegExp(String.raw`(^|[.\n;:»])\s*` + escapa(t) + String.raw`\s*[.:•]\s+[a-zà-ÿA-Z("]`, 'i').test(txt)
  } catch {
    return false
  }
}

function mapaDe(n: Preparado, t: string, peso: number): Mapa {
  const m: Mapa = new Map()
  n.tok.get(t)?.forEach((i) => m.set(i, peso))
  if (t.length >= 4) {
    for (const k of n.chaves) {
      if (k.length > t.length && k.startsWith(t))
        n.tok.get(k)?.forEach((i) => {
          if (!m.has(i)) m.set(i, Math.round(peso * 0.65))
        })
    }
  }
  if (m.size) return m
  const sqt = t.replaceAll(/[^a-z0-9]+/g, '')
  if (sqt.length >= 4)
    n.sq.forEach((s, i) => {
      if (s.includes(sqt)) m.set(i, Math.round(peso * 0.35))
    })
  return m
}

function intersecao(a: Mapa | null, b: Mapa): Mapa {
  if (a === null) return b
  const u: Mapa = new Map()
  a.forEach((v, i) => {
    const w = b.get(i)
    if (w !== undefined) u.set(i, Math.min(v, w))
  })
  return u
}

function mapaDoTermo(n: Preparado, t: string, extras: string[]): Mapa {
  const m = mapaDe(n, t, t.length <= 3 ? 8 : 14)
  for (const sy of extras) {
    let mm: Mapa | null = null
    for (const st of norm(sy).split(/\s+/)) mm = intersecao(mm, mapaDe(n, st, 7))
    mm?.forEach((v, i) => {
      if (!m.has(i)) m.set(i, v)
    })
  }
  return m
}

type Consulta = { k: string; termos: string[]; frases: string[]; mapas: Mapa[] }

function montaConsulta(n: Preparado, q: string, d: DadosBusca): Consulta | null {
  const k = norm(q).trim()
  if (k.length < 2) return null
  const termos = k.split(/\s+/).filter((x) => x.length >= 2)
  if (!termos.length) return null
  const sin = sinonimos(d)
  const alt = sin[k] ?? null
  const frases: string[] = termos.length > 1 ? [termos.join(' ')] : []
  const poeFrase = (sy: string) => {
    const f = norm(sy)
    if (f.indexOf(' ') > 0 && !frases.includes(f)) frases.push(f)
  }
  alt?.forEach(poeFrase)
  termos.forEach((t) => sin[t]?.forEach(poeFrase))
  const mapas = termos.map((t) => mapaDoTermo(n, t, alt && termos.length === 1 ? alt : (sin[t] ?? [])))
  return { k, termos, frases, mapas }
}

function pontosTitulo(c: Consulta, sec: string): number {
  const emTit = c.termos.filter((t) => sec.includes(t)).length
  if (emTit === c.termos.length) return 70
  return emTit ? 32 : 0
}

function pontosTermo(c: Consulta, txt: string): number {
  const t0 = c.termos[0] ?? ''
  const pos = txt.indexOf(t0)
  let sc = 0
  if (pos >= 0 && pos < 320) sc += 20
  else if (pos >= 0 && txt.length && pos < txt.length * 0.15) sc += 10
  let vezes = 0
  let pp = pos
  while (pp >= 0 && vezes < 6) {
    vezes += 1
    pp = txt.indexOf(t0, pp + t0.length)
  }
  sc += Math.min(4, vezes - 1) * 2
  if (defineTermo(txt, t0)) sc += 70
  return sc
}

function pontosFrases(c: Consulta, txt: string): number {
  let fr = 0
  for (const f of c.frases) {
    const fp = txt.indexOf(f)
    if (fp < 0) continue
    fr = Math.max(fr, fp < 320 ? 75 : 55)
    if (defineTermo(txt, f)) fr = Math.max(fr, 95)
  }
  return fr
}

function pontosPerto(c: Consulta, txt: string): number {
  if (c.termos.length < 2) return 0
  const a = txt.indexOf(c.termos[0] ?? '')
  const b = txt.indexOf(c.termos[1] ?? '')
  return a >= 0 && b >= 0 && Math.abs(a - b) < 120 ? 20 : 0
}

function soma(c: Consulta, i: number): number | null {
  let sc = 0
  for (const m of c.mapas) {
    const v = m.get(i)
    if (v === undefined) return null
    sc += v
  }
  return sc
}

function resumoDaPagina(p: PaginaIdx, termo: string): string {
  return trecho(p.t ?? '', termo) || corta(String(p.t ?? '').replaceAll(/\s+/g, ' '), 150)
}

function fixadas(ix: Indice, c: Consulta, abrevs: Map<string, string>, fd: string, d: DadosBusca): ResultadoLivro[] {
  const fix = canonicas(d)[c.k]
  if (!fix?.length) return []
  const vistos = new Set<string>()
  const out: ResultadoLivro[] = []
  for (const [ab0, num, rot] of fix) {
    const abv = String(ab0).toUpperCase()
    if (fd !== 'todos' && String(abrevs.get(fd) ?? '').toUpperCase() !== abv) continue
    const i = ix.pages.findIndex((p) => p.p === num && String(abrevs.get(p.d) ?? p.d).toUpperCase() === abv)
    const p = ix.pages[i]
    const ch = abv + ':' + num
    if (!p || vistos.has(ch)) continue
    vistos.add(ch)
    out.push({
      sc: 9999,
      i,
      d: p.d,
      p: num,
      s: rot || p.s || '',
      ab: abv,
      canon: true,
      sn: resumoDaPagina(p, c.termos[0] ?? ''),
    })
  }
  return out
}

function cabeNoFiltro(p: PaginaIdx, texto: string, sec: string, fd: string, assunto: Assunto | undefined): boolean {
  if (fd !== 'todos' && p.d !== fd) return false
  return !assunto?.termos || assunto.termos.some((t) => sec.includes(t) || texto.slice(0, 260).includes(t))
}

function pontosDaPagina(c: Consulta, texto: string, sec: string): number {
  const fr = pontosFrases(c, texto)
  const fora = /indice remissivo|sumario|creditos|folha de rosto|sobrecapa/.test(sec) ? 120 : 0
  return pontosTitulo(c, sec) + pontosTermo(c, texto) + fr + (fr ? 0 : pontosPerto(c, texto)) - fora
}

export function buscaNosLivros(
  ix: Indice | null,
  q: string,
  fd: string,
  fc: string,
  d: DadosBusca = dadosDaBusca(),
): ResultadoLivro[] {
  if (!ix?.pages.length) return []
  const n = prepara(ix)
  const c = montaConsulta(n, q, d)
  if (!c?.mapas[0]) return []
  const assunto = assuntosDaBusca(d).find((a) => a.id === fc)
  const abrevs = new Map(ix.docs.map((d) => [d.id, d.abrev ?? d.id]))
  const out: ResultadoLivro[] = []
  for (const i of c.mapas[0].keys()) {
    const sc = soma(c, i)
    const p = ix.pages[i]
    if (sc === null || !p) continue
    const texto = n.pg[i] ?? ''
    const sec = norm(p.s ?? '')
    if (!cabeNoFiltro(p, texto, sec, fd, assunto)) continue
    out.push({
      sc: sc + pontosDaPagina(c, texto, sec),
      i,
      d: p.d,
      p: p.p,
      s: p.s ?? '',
      sn: resumoDaPagina(p, c.termos[0] ?? ''),
      ab: abrevs.get(p.d) ?? p.d,
    })
  }
  out.sort((a, b) => b.sc - a.sc)
  const pin = fixadas(ix, c, abrevs, fd, d)
  if (!pin.length) return out.slice(0, 50)
  const fora = new Set(pin.map((x) => x.ab + ':' + x.p))
  return [...pin, ...out.filter((x) => !fora.has(String(x.ab).toUpperCase() + ':' + x.p))].slice(0, 50)
}

/* ---------- PAGINA ---------- */

function docIdPorAbrev(ab: string): string {
  const a = String(ab).toUpperCase()
  return indiceAgora()?.docs.find((d) => (d.abrev ?? '').toUpperCase() === a)?.id ?? ab
}

export function paginaDoIndice(ab: string, num: number): PaginaIdx | null {
  const did = docIdPorAbrev(ab)
  const up = String(did).toUpperCase()
  return indiceAgora()?.pages.find((p) => p.p === num && (p.d === did || String(p.d).toUpperCase() === up)) ?? null
}

/* ---------- CAMPANHA E MESA ---------- */

export type AlvoBusca =
  | { tipo: 'mesa'; sub: string }
  | { tipo: 'ficha'; f: FichaResumo }
  | { tipo: 'elenco'; sub: string }
  | { tipo: 'item'; tp: TipoElenco; x: ItemElenco }
  | { tipo: 'cena'; sessao: string; cena: string }
  | { tipo: 'home' }
  | { tipo: 'pdf'; ab: string; p: number }

export type ResultadoCampanha = { src: string; ti: string; sub: string; sn: string; alvo: AlvoBusca }

type Registro = Record<string, unknown>

function lista(v: unknown): Registro[] {
  return Array.isArray(v) ? v.filter((x): x is Registro => !!x && typeof x === 'object') : []
}

function textoDoItem(x: unknown): string {
  if (typeof x === 'string') return x
  if (!x || typeof x !== 'object') return ''
  const o = x as Registro
  const sub = Array.isArray(o.sub) ? o.sub.map(txt).join(' ') : ''
  const f = Array.isArray(o.f) ? o.f.map(txt).join(' ') : ''
  return [o.t, o.motiva, o.quem, o.fala, o.p, o.sit, o.faixa].map(txt).filter(Boolean).join(' ') + ' ' + sub + ' ' + f
}

function textoCena(c: CenaGuia): string {
  const p = [txt(c.titulo)]
  for (const b of lista(c.blocos)) {
    if (b.texto) p.push(txt(b.texto))
    if (b.nota) p.push(txt(b.nota))
    if (Array.isArray(b.itens)) b.itens.forEach((x) => p.push(textoDoItem(x)))
  }
  return p.join(' · ')
}

function territorio(s: SessaoGuia, id: unknown): string {
  const ts = lista(s.territorios)
  const t = ts.find((x) => x.id === id) ?? ts.find((x) => x.padrao) ?? ts[0]
  return txt(t?.nome)
}

type FonteBusca = { guia: Guia | null; mesa: Record<string, unknown> | null; fichas: FichaResumo[] }

function fonteAgora(): FonteBusca {
  return { guia: lojaGuia.get().guia, mesa: lojaApp.get().mesaBruta, fichas: fichasDaCampanha(lojaApp.get().cid) }
}

function buscaNaMesa(q: string, k: string, m: Registro, r: ResultadoCampanha[]): void {
  for (const x of lista(m.resumos)) {
    if (norm(txt(x.titulo) + ' ' + txt(x.texto)).includes(k))
      r.push({
        src: traduz('Resumo'),
        ti: traduz('Sessão {{txt}} · {{txt2}}', { txt: txt(x.n), txt2: txt(x.titulo) }),
        sub: dataDoIdioma(txt(x.data)),
        sn: trecho(txt(x.texto), q),
        alvo: { tipo: 'mesa', sub: 'resumos' },
      })
  }
  for (const x of lista(m.ev)) {
    const t = txt(x.texto)
    if (norm(txt(x.nome) + ' ' + t).includes(k))
      r.push({
        src: traduz('Evidência'),
        ti: txt(x.nome),
        sub: '',
        sn: trecho(t, q) || corta(t, 110),
        alvo: { tipo: 'mesa', sub: 'ev' },
      })
  }
  for (const [chave, src] of [
    ['npcs', traduz('Pessoa')],
    ['locais', traduz('Lugar')],
  ] as const) {
    for (const x of lista(m[chave])) {
      if (norm(txt(x.nome) + ' ' + txt(x.desc)).includes(k))
        r.push({ src, ti: txt(x.nome), sub: '', sn: txt(x.desc), alvo: { tipo: 'mesa', sub: 'quem' } })
    }
  }
}

function buscaFichas(q: string, k: string, fichas: FichaResumo[], r: ResultadoCampanha[]): void {
  const mestre = lojaApp.get().papel === 'MESTRE'
  const { Vm } = vocabAgora()
  for (const f of fichas) {
    const t = conteudoDe(f)
      .campos.map((x) => x.rot + ' ' + x.val)
      .join(' · ')
    if (norm(f.nome + ' ' + t).includes(k))
      r.push({
        src: Vm('ficha'),
        ti: f.nome,
        sub: mestre && !f.minha ? txt(f.dono) : '',
        sn: norm(f.nome).includes(k) ? '' : trecho(t, q),
        alvo: { tipo: 'ficha', f },
      })
  }
}

function buscaMesa(q: string, k: string, fonte: FonteBusca): ResultadoCampanha[] {
  const r: ResultadoCampanha[] = []
  buscaNaMesa(q, k, fonte.mesa ?? {}, r)
  buscaFichas(q, k, fonte.fichas, r)
  return r
}

function buscaElenco(g: Guia, q: string, k: string, r: ResultadoCampanha[]): void {
  const { Vm } = vocabAgora()
  for (const p of g.elenco.personagens) {
    if (norm([p.nome, p.subtitulo, p.etiquetas, p.notas].map(txt).join(' ')).includes(k))
      r.push({
        src: Vm('personagem'),
        ti: p.nome,
        sub: txt(p.subtitulo),
        sn: txt(p.etiquetas) || txt(p.notas),
        alvo: { tipo: 'item', tp: 'personagens', x: p },
      })
  }
  for (const tp of ['npcs', 'locais', 'pistas'] as const) {
    for (const x of g.elenco[tp]) {
      const t = txt(x.desc) || txt(x.texto)
      if (norm([x.nome, t, txt(x.segredo)].join(' ')).includes(k))
        r.push({
          src: Vm(EL[tp].voc),
          ti: x.nome,
          sub: traduz('Elenco'),
          sn: trecho(t, q) || corta(t, 110),
          alvo: { tipo: 'item', tp, x },
        })
    }
  }
}

function buscaIndiceDosLivros(c: CampanhaGuia, k: string, r: ResultadoCampanha[]): void {
  for (const d of c.indiceAS ?? []) {
    const confere = (o: EntradaIndice, caminho: string) => {
      if (o.p && norm(o.t).includes(k))
        r.push({
          src: d.doc,
          ti: o.t,
          sub: caminho,
          sn: traduz('Índice · página {{p}}', { p: o.p }),
          alvo: { tipo: 'pdf', ab: d.doc, p: o.p },
        })
    }
    for (const gr of d.grupos ?? []) {
      confere(gr, d.nome)
      for (const it of gr.itens ?? []) {
        confere(it, d.nome + ' · ' + gr.t)
        for (const s2 of it.sub ?? []) confere(s2, d.nome + ' · ' + it.t)
      }
    }
  }
}

export function buscaCampanha(q: string, fonte: FonteBusca = fonteAgora()): ResultadoCampanha[] {
  const k = norm(q)
  if (!k) return []
  const r = buscaMesa(q, k, fonte)
  const g = fonte.guia
  if (lojaApp.get().papel !== 'MESTRE' || !g) return r
  const { Vm } = vocabAgora()
  buscaElenco(g, q, k, r)
  for (const s of g.sessoes) {
    for (const c of s.cenas) {
      const blob = textoCena(c)
      if (norm(blob).includes(k))
        r.push({
          src: 'S' + txt(s.numero),
          ti: txt(c.n) + ' · ' + txt(c.titulo),
          sub: territorio(s, c.territorio),
          sn: trecho(blob, q),
          alvo: { tipo: 'cena', sessao: s.id, cena: c.id },
        })
    }
  }
  for (const s of g.campanha.secoes ?? []) {
    const blob = [
      s.titulo,
      s.texto,
      ...(s.itens ?? []).map((x) => (typeof x === 'string' ? x : txt(x.t) + ' ' + txt(x.d))),
    ].join(' · ')
    if (norm(blob).includes(k))
      r.push({ src: Vm('campanha'), ti: s.titulo, sub: traduz('seção'), sn: trecho(blob, q), alvo: { tipo: 'home' } })
  }
  buscaIndiceDosLivros(g.campanha, k, r)
  return r
}

export type ResultadoReferencia = { t: string; x: string }

export function buscaReferencia(q: string, d: DadosBusca = dadosDaBusca()): ResultadoReferencia[] {
  const k = norm(q)
  const r: ResultadoReferencia[] = []
  for (const g of referenciaDaBusca(d)) {
    for (const x of g.itens) if (norm(x).includes(k)) r.push({ t: g.t, x })
  }
  return r
}

/* ---------- IA ---------- */

export function iaNome(): string {
  return txt(lojaApp.get().mesaBruta?.iaNome).trim() || 'Claude'
}

export function iaArt(): string {
  const a = txt(lojaApp.get().mesaBruta?.iaArt).trim()
  return a === 'à' || a === 'a' ? a : 'ao'
}

export function iaPergunta(nome = iaNome(), art = iaArt()): string {
  return traduz('Perguntar {{art}} {{nome}}', { art, nome })
}

export type TrechoIa = { ab: string; p: number; s: string; t: string }

export function perguntaIa(q: string, trechos: TrechoIa[]): Promise<string> {
  const { cid, papel, mesaBruta } = lojaApp.get()
  const g = lojaGuia.get().guia
  const sistema = (papel === 'MESTRE' && g?.campanha.sistema) || txt(mesaBruta?.sistema)
  const campanha = g?.campanha.titulo || txt(mesaBruta?.titulo) || campanhaAtual()?.nome || ''
  const corpo = {
    pergunta: q,
    sistema,
    campanha,
    trechos: trechos
      .slice(0, 12)
      .map((x) => ({ livro: nomeDoc(x.ab), pagina: x.p, secao: x.s, texto: corta(x.t, 6000) })),
  }
  return api<{ texto?: string }>('/api/c/' + cid + '/ia', { method: 'POST', body: corpo }).then((r) => txt(r?.texto))
}
