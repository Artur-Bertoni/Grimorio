import { navega } from '../app/navigation'
import { api } from './api'
import { lojaGuia } from './guide'
import { lojaApp } from './state'
import { criaLoja, useLoja } from './store'
import { norm } from './text'

export type DocCatalogo = { id: number; abrev: string; nome: string; url: string; paginas?: number; tamanho?: number; publico?: boolean }

export type FaixaCatalogo = { id: number; nome: string; cat?: string; url: string; tamanho?: number; chave?: string }

export type ImagemCatalogo = { id: number; nome: string; arquivo?: string; url: string; tamanho?: number }

type Catalogo = { faixas?: FaixaCatalogo[]; docs?: DocCatalogo[]; imagens?: ImagemCatalogo[] }

type Estado = {
  cid: number | null
  carregado: boolean
  falhou: boolean
  ok: boolean
  docs: Record<string, DocCatalogo>
  listaDocs: DocCatalogo[]
  faixas: string[]
  listaFaixas: FaixaCatalogo[]
  imagens: ImagemCatalogo[]
}

const VAZIO = { carregado: false, falhou: false, ok: false, docs: {}, listaDocs: [], faixas: [], listaFaixas: [], imagens: [] }

export const SEM_CATEGORIA = 'Sem categoria'

export const lojaBiblioteca = criaLoja<Estado>({ cid: null, ...VAZIO })

let pedido: { cid: number; p: Promise<void> } | null = null

export function arquivoDaImagem(x: ImagemCatalogo): string {
  return x.arquivo || 'img/' + x.nome
}

export function carregaCatalogo(cid: number, deNovo = false): Promise<void> {
  if (pedido?.cid === cid && !deNovo) return pedido.p
  if (lojaBiblioteca.get().cid !== cid) lojaBiblioteca.set({ cid, ...VAZIO })
  const p = api<Catalogo>('/api/c/' + cid + '/midia')
    .then((c) => {
      if (lojaBiblioteca.get().cid !== cid) return
      const listaDocs = c?.docs ?? []
      const docs: Record<string, DocCatalogo> = {}
      for (const d of listaDocs) docs[String(d.abrev || '').toUpperCase()] = d
      const listaFaixas = c?.faixas ?? []
      lojaBiblioteca.set({
        carregado: true, falhou: false, docs, listaDocs, listaFaixas, faixas: listaFaixas.map((f) => f.nome), imagens: c?.imagens ?? [],
        ok: listaFaixas.length > 0 || listaDocs.length > 0,
      })
    })
    .catch(() => { if (lojaBiblioteca.get().cid === cid) lojaBiblioteca.set({ carregado: true, falhou: true, ok: false }) })
  pedido = { cid, p }
  return p
}

export function recarregaCatalogo(): Promise<void> {
  const cid = lojaApp.get().cid
  return cid === null ? Promise.resolve() : carregaCatalogo(cid, true)
}

export function soltaCatalogo(): void {
  pedido = null
  lojaBiblioteca.set({ cid: null, ...VAZIO })
}

export function useBiblioteca<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaBiblioteca, seletor)
}

export function nomeDoc(abrev: string): string {
  const a = abrev.toUpperCase().trim()
  return lojaBiblioteca.get().docs[a]?.nome || abrev
}

export function refDoc(abrev: string, pagina?: number): string {
  const n = nomeDoc(abrev)
  return pagina ? n + ' p.' + pagina : n
}

/* ---------- TRILHA ---------- */

export function chaveFaixa(nome: string): string {
  return norm(nome).replace(/\.mp3$/, '').replaceAll(/[^a-z0-9]+/g, ' ').trim()
}

export function faixaPorNome(nome: string): FaixaCatalogo | undefined {
  const k = chaveFaixa(nome)
  return lojaBiblioteca.get().listaFaixas.find((f) => chaveFaixa(f.nome) === k)
}

export type CategoriaTrilha = { id: string; cor: string }

export function categoriasDaTrilha(): CategoriaTrilha[] {
  const l = lojaGuia.get().guia?.trilhaCategorias
  return Array.isArray(l) ? l.filter((x): x is CategoriaTrilha => !!x && typeof (x as CategoriaTrilha).id === 'string') : []
}

export function corDaCategoria(cat: string): string {
  return categoriasDaTrilha().find((x) => x.id === cat)?.cor || 'var(--fg3)'
}

/* ---------- ABRIR ---------- */

export type OpcoesPdf = { origem?: Element | null; voltar?: () => void }

export function abrirPdf(abrev: string, pagina: number, o: OpcoesPdf = {}): void {
  import('../layers/pdf-reader').then((m) => m.abrePdf(abrev, pagina, o)).catch(() => undefined)
}

export function abrirArquivos(aba = 'livros'): void {
  const cid = lojaApp.get().cid
  if (cid !== null) navega({ tela: 'campanha', cid, view: 'biblioteca', sub: aba, extra: '' })
}
