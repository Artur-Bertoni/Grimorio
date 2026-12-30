import { editaNumero, numeroNoComeco } from '@/shared/i18n/format'
import { t as traduz } from '@/shared/i18n/i18n'
import { api } from '@/shared/lib/api'
import { corta } from '@/shared/lib/text'
import type { PedidoRolagem } from '@/features/dice/dice'
import { IMG } from '@/shared/lib/media'
import { moverNaLista } from '@/shared/lib/paths'
import { marcaErro, marcaSalvando, marcaSalvo } from '@/shared/state/saving'
import { soltaAoSairDaCampanha } from '@/shared/state/state'
import { criaLoja, useLoja } from '@/shared/state/store'

export type FichaResumo = {
  id: number
  nome: string
  dono?: string
  donoId?: number
  jogador?: boolean
  minha?: boolean
  json?: string
  tokenImg?: string
  [k: string]: unknown
}

export type TipoCampoFicha = 'texto' | 'num' | 'barra' | 'area' | 'check' | 'cond' | 'inv'

export type CampoFicha = { sec: string; rot: string; tipo: TipoCampoFicha; val: string; max: string }

export type Variante = { id: string; nome: string; img: string }

export type ConteudoFicha = {
  campos: CampoFicha[]
  img?: string
  tokens?: Variante[]
  token?: string
  visao?: number
  [k: string]: unknown
}

type CampoModelo = { sec: string; rot: string; tipo: TipoCampoFicha }

type Estado = { cid: number | null; carregado: boolean; lista: FichaResumo[] }

export const FICHA_TIPOS = (): [TipoCampoFicha, string][] => [
  ['texto', traduz('Texto curto')],
  ['num', traduz('Número ou dados (clicar rola)')],
  ['barra', traduz('Barra (atual / máximo)')],
  ['area', traduz('Texto longo')],
  ['check', traduz('Caixa de marcar')],
  ['cond', traduz('Condições (marcadores)')],
  ['inv', traduz('Inventário (um item por linha)')],
]

export const FICHA_PADRAO: CampoModelo[] = [
  {
    get sec() {
      return traduz('Identidade')
    },
    get rot() {
      return traduz('Conceito')
    },
    tipo: 'texto',
  },
  {
    get sec() {
      return traduz('Identidade')
    },
    get rot() {
      return traduz('Jogador')
    },
    tipo: 'texto',
  },
  {
    get sec() {
      return traduz('Recursos')
    },
    get rot() {
      return traduz('Vida')
    },
    tipo: 'barra',
  },
  {
    get sec() {
      return traduz('Recursos')
    },
    get rot() {
      return traduz('Energia')
    },
    tipo: 'barra',
  },
  {
    get sec() {
      return traduz('Atributos')
    },
    get rot() {
      return traduz('Atributo')
    },
    tipo: 'num',
  },
  {
    get sec() {
      return traduz('Perícias')
    },
    get rot() {
      return traduz('Perícia')
    },
    tipo: 'num',
  },
  {
    get sec() {
      return traduz('Equipamento')
    },
    get rot() {
      return traduz('Itens')
    },
    tipo: 'area',
  },
  {
    get sec() {
      return traduz('Anotações')
    },
    get rot() {
      return traduz('Notas')
    },
    tipo: 'area',
  },
]

const ROLAGEM = /^\d{0,2}d\d{1,4}([+-]\d{0,2}d?\d{1,4})*$/i

const lojaFichas = criaLoja<Estado>({ cid: null, carregado: false, lista: [] })

export function useFichas<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaFichas, seletor)
}

/* ---------- MODELO DA MESA ---------- */

export function modeloDaMesa(m: Record<string, unknown> | null): CampoModelo[] {
  const v = m?.fichaModelo
  return Array.isArray(v) && v.length ? (v as CampoModelo[]) : FICHA_PADRAO
}

export function camposDoModelo(m: Record<string, unknown> | null): CampoFicha[] {
  return modeloDaMesa(m).map((x) => ({ ...campoLimpo(x), rot: corta(String(x.rot ?? ''), 80) }))
}

export function formulaDaMesa(m: Record<string, unknown> | null): string {
  const v = m?.fichaFormula
  return typeof v === 'string' ? v : '1d20+{v}'
}

/* ---------- CONTEUDO ---------- */

export function campoLimpo(x: Partial<CampoFicha> | null | undefined): CampoFicha {
  const t = String(x?.tipo ?? 'texto') as TipoCampoFicha
  return {
    sec: corta(String(x?.sec ?? '').trim(), 60),
    rot: corta(String(x?.rot ?? '').trim(), 80),
    tipo: FICHA_TIPOS().some(([k]) => k === t) ? t : 'texto',
    val: corta(String(x?.val ?? ''), 4000),
    max: corta(String(x?.max ?? ''), t === 'cond' ? 1000 : 12),
  }
}

const cache = new Map<string, ConteudoFicha>()

export function conteudoDe(f: Pick<FichaResumo, 'json'>): ConteudoFicha {
  const json = f.json || '{}'
  const pronto = cache.get(json)
  if (pronto) return pronto
  let c: ConteudoFicha = { campos: [] }
  try {
    const lido = JSON.parse(json) as Partial<ConteudoFicha> | null
    if (lido && typeof lido === 'object')
      c = {
        ...lido,
        campos: Array.isArray(lido.campos)
          ? lido.campos.map((x) => ({ ...campoLimpo(x), rot: corta(String(x?.rot ?? ''), 80) }))
          : [],
      }
  } catch {
    c = { campos: [] }
  }
  if (cache.size > 200) cache.clear()
  cache.set(json, c)
  return c
}

function valorRola(v: unknown): boolean {
  const t = typeof v === 'string' || typeof v === 'number' ? String(v) : ''
  return ROLAGEM.test(t.replaceAll(/\s+/g, ''))
}

export function variantesDe(c: ConteudoFicha): Variante[] {
  if (Array.isArray(c.tokens)) return c.tokens.filter((v) => v?.img)
  return c.token ? [{ id: 't', nome: '', img: c.token }] : []
}

export function iconeDe(f: FichaResumo, c: ConteudoFicha = conteudoDe(f)): string {
  const p = c.img || variantesDe(c)[0]?.img
  if (p) return IMG(p, 'mini')
  return f.tokenImg ? IMG(f.tokenImg, 'mini') : ''
}

export type ItemDaSecao = { x: CampoFicha; i: number; k: number; pc: number; rola: boolean }
export type SecaoFicha = { nome: string; si: number; resto: ItemDaSecao[]; nums: ItemDaSecao[] }

export function nomeDaSecao(x: CampoFicha): string {
  return x.sec || traduz('Geral')
}

export function secoesDe(c: ConteudoFicha): SecaoFicha[] {
  const secs: SecaoFicha[] = []
  const porNome = new Map<string, SecaoFicha>()
  c.campos.forEach((x, i) => {
    const nome = nomeDaSecao(x)
    let s = porNome.get(nome)
    if (!s) {
      s = { nome, si: secs.length, resto: [], nums: [] }
      porNome.set(nome, s)
      secs.push(s)
    }
    const g = x.tipo === 'num' ? s.nums : s.resto
    const mx = numeroNoComeco(x.max) || 0
    const v = numeroNoComeco(x.val) || 0
    g.push({
      x,
      i,
      k: g.length,
      pc: mx > 0 ? Math.max(0, Math.min(100, (v / mx) * 100)) : 0,
      rola: x.tipo === 'num' && valorRola(x.val),
    })
  })
  return secs
}

export function secaoNova(c: ConteudoFicha): string {
  const nomes = new Set(secoesDe(c).map((s) => s.nome))
  const nome = (i: number) => (i > 1 ? traduz('Nova seção {{i}}', { i }) : traduz('Nova seção'))
  let i = 1
  while (nomes.has(nome(i))) i += 1
  return nome(i)
}

export function moveSecao(c: ConteudoFicha, de: number, para: number): CampoFicha[] {
  const blocos = secoesDe(c).map((s) => c.campos.filter((x) => nomeDaSecao(x) === s.nome))
  return moverNaLista(blocos, de, para).flat()
}

export function moveCampo(c: ConteudoFicha, si: number, grupo: 'n' | 'r', de: number, para: number): CampoFicha[] {
  const s = secoesDe(c)[si]
  if (!s) return c.campos
  const idx = (grupo === 'n' ? s.nums : s.resto).map((o) => o.i)
  const movidos = moverNaLista(
    idx.map((i) => c.campos[i] as CampoFicha),
    de,
    para,
  )
  const nova = [...c.campos]
  idx.forEach((i, k) => {
    nova[i] = movidos[k] as CampoFicha
  })
  return nova
}

export function passoDaBarra(x: CampoFicha, passo: number): string {
  const mx = numeroNoComeco(x.max)
  let v = Math.max(0, (numeroNoComeco(x.val) || 0) + passo)
  if (Number.isFinite(mx) && mx > 0 && v > mx) v = mx
  return editaNumero(v)
}

export function rolagemDoCampo(x: CampoFicha, nome: string, formula: string): PedidoRolagem | null {
  const rotulo = x.rot + ' · ' + nome
  if (valorRola(x.val)) return { formula: x.val.replaceAll(/\s+/g, ''), rotulo }
  if (!formula) return null
  const n = Number.parseInt(x.val.replaceAll(/[^\d+-]/g, ''), 10) || 0
  return { formula: formula.replaceAll('{v}', (n < 0 ? '-' : '') + Math.abs(n)).replaceAll('+-', '-'), rotulo }
}

/* ---------- LISTA ---------- */

let pedido: { cid: number; p: Promise<FichaResumo[]> } | null = null

export function carregaFichas(cid: number, deNovo = false): Promise<FichaResumo[]> {
  if (pedido?.cid === cid && !deNovo) return pedido.p
  if (lojaFichas.get().cid !== cid) lojaFichas.set({ cid, carregado: false, lista: [] })
  const p = api<FichaResumo[]>('/api/c/' + cid + '/fichas')
    .then((l) => {
      const lista = Array.isArray(l) ? l : []
      if (lojaFichas.get().cid === cid) lojaFichas.set({ carregado: true, lista })
      return lista
    })
    .catch(() => {
      if (lojaFichas.get().cid === cid) lojaFichas.set({ carregado: true })
      pedido = null
      return [] as FichaResumo[]
    })
  pedido = { cid, p }
  return p
}

function soltaFichas(): void {
  pedido = null
  esperas.forEach((t) => clearTimeout(t))
  esperas.clear()
  lojaFichas.set({ cid: null, carregado: false, lista: [] })
}

soltaAoSairDaCampanha(soltaFichas)

export function fichasDaCampanha(cid: number | null): FichaResumo[] {
  const e = lojaFichas.get()
  return e.cid === cid ? e.lista : []
}

export function fichaDaLista(id: number): FichaResumo | undefined {
  return lojaFichas.get().lista.find((f) => f.id === id)
}

function trocaNaLista(id: number, parte: Partial<FichaResumo>): void {
  lojaFichas.set((e) => ({ lista: e.lista.map((f) => (f.id === id ? { ...f, ...parte } : f)) }))
}

/* ---------- GRAVAR ---------- */

const esperas = new Map<number, ReturnType<typeof setTimeout>>()

async function envia(id: number): Promise<void> {
  esperas.delete(id)
  const { cid } = lojaFichas.get()
  const f = fichaDaLista(id)
  if (cid === null || !f) return
  marcaSalvando()
  try {
    await api('/api/c/' + cid + '/fichas/' + id, { method: 'PUT', body: { nome: f.nome, json: f.json ?? '{}' } })
    marcaSalvo()
  } catch {
    marcaErro()
  }
}

export function mudaFicha(id: number, parte: { nome?: string; c?: ConteudoFicha }): void {
  const p: Partial<FichaResumo> = {}
  if (parte.nome !== undefined) p.nome = parte.nome
  if (parte.c) p.json = JSON.stringify(parte.c)
  trocaNaLista(id, p)
  clearTimeout(esperas.get(id))
  esperas.set(
    id,
    setTimeout(() => {
      void envia(id)
    }, 600),
  )
}

export function gravaPendente(id: number): Promise<void> {
  const t = esperas.get(id)
  if (!t) return Promise.resolve()
  clearTimeout(t)
  return envia(id)
}

export async function criaFicha(
  cid: number,
  nome: string,
  campos: CampoFicha[],
  jogador: boolean,
): Promise<FichaResumo> {
  const f = await api<FichaResumo>('/api/c/' + cid + '/fichas', {
    method: 'POST',
    body: { nome, json: JSON.stringify({ campos }) },
  })
  const nova = { ...f, jogador }
  if (lojaFichas.get().cid === cid) lojaFichas.set((e) => ({ lista: [...e.lista, nova] }))
  return nova
}

export async function apagaFicha(cid: number, id: number): Promise<void> {
  await api('/api/c/' + cid + '/fichas/' + id, { method: 'DELETE' })
  clearTimeout(esperas.get(id))
  esperas.delete(id)
  if (lojaFichas.get().cid === cid) lojaFichas.set((e) => ({ lista: e.lista.filter((f) => f.id !== id) }))
}

export async function trocaDono(cid: number, id: number, usuario: number): Promise<FichaResumo> {
  const r = await api<FichaResumo>('/api/c/' + cid + '/fichas/' + id + '/dono', { method: 'PUT', body: { usuario } })
  trocaNaLista(id, { dono: r.dono, donoId: r.donoId, jogador: !!r.jogador, minha: !!r.minha })
  return r
}

export function lembraImagemDoToken(id: number, img: string): void {
  if (fichaDaLista(id)?.tokenImg !== img) trocaNaLista(id, { tokenImg: img })
}

/* ---------- CONDICOES E INVENTARIO ---------- */

export function linhas(v: string): string[] {
  return v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
}

export function alternaCondicao(x: CampoFicha, nome: string): string {
  const ativas = linhas(x.val)
  return (ativas.includes(nome) ? ativas.filter((a) => a !== nome) : [...ativas, nome]).join('\n')
}

type ItemInventario = { nome: string; qtd: string }

export function itensDoInventario(v: string): ItemInventario[] {
  return linhas(v).map((l) => {
    const m = /[x×]\s*(\d+)$/i.exec(l)
    return m ? { nome: l.slice(0, m.index).trimEnd(), qtd: m[1] ?? '' } : { nome: l, qtd: '' }
  })
}
