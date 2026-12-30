import { t } from '@/shared/i18n/i18n'
import { api, ErroApi, mensagemDeErro } from '@/shared/lib/api'
import { uid } from '@/shared/lib/paths'
import { limpaSalvo, marcaErro, marcaSalvando, marcaSalvo } from './saving'
import { criaLoja, gravarLocal, lerLocal, useLoja } from './store'
import { aviso } from '@/shared/layers/layers'
import { perguntaCopia } from '@/shared/layers/unsaved-guide'

const FORMATO_GUIA = 3

export type ItemCartao = { t: string; d: string }

export type SecaoCampanha = {
  id: string
  titulo: string
  tipo: string
  texto: string
  itens: (string | ItemCartao)[]
  [k: string]: unknown
}

export type EntradaIndice = { t: string; p?: number; itens?: EntradaIndice[]; sub?: EntradaIndice[] }

export type LivroIndice = { doc: string; nome: string; grupos: EntradaIndice[] }

export type CampanhaGuia = {
  titulo: string
  sistema: string
  apresentacao: string
  secoes: SecaoCampanha[]
  indiceAS: LivroIndice[]
  indiceTitulo?: string
  semPassos?: boolean
  vocab: Record<string, string>
  referencia: unknown[]
  sinonimos: Record<string, unknown>
  canonicas: Record<string, unknown>
  categoriasBusca: unknown[]
  [k: string]: unknown
}

export type CenaGuia = { id: string; feito?: boolean; blocos: unknown[]; [k: string]: unknown }

export type SessaoGuia = {
  id: string
  numero?: number
  titulo: string
  resumo: string
  status?: string
  cenas: CenaGuia[]
  [k: string]: unknown
}

export type ItemElenco = { id: string; nome: string; [k: string]: unknown }

export type Guia = {
  versao: number
  campanha: CampanhaGuia
  elenco: {
    personagens: ItemElenco[]
    npcs: ItemElenco[]
    locais: ItemElenco[]
    pistas: ItemElenco[]
    [k: string]: unknown
  }
  sessoes: SessaoGuia[]
  trilhaCategorias: unknown[]
  [k: string]: unknown
}

type Estado = { cid: number | null; fase: 'fora' | 'carregando' | 'pronto' | 'erro'; erro: string; guia: Guia | null }

export const lojaGuia = criaLoja<Estado>({ cid: null, fase: 'fora', erro: '', guia: null })

export function useGuia<S>(seletor: (e: Estado) => S): S {
  return useLoja(lojaGuia, seletor)
}

/* ---------- FORMATO ---------- */

export const MSG_FORMATO_ANTIGO = () =>
  t('Esta campanha está num formato antigo e não pode ser aberta. Nada foi perdido.')

type Bruto = Record<string, unknown>

function objeto(x: unknown): Bruto {
  return x && typeof x === 'object' && !Array.isArray(x) ? (x as Bruto) : {}
}

function lista<T = unknown>(x: unknown): T[] {
  return Array.isArray(x) ? (x as T[]) : []
}

function texto(x: unknown): string {
  if (typeof x === 'string') return x
  return typeof x === 'number' || typeof x === 'boolean' ? String(x) : ''
}

function normalizaSessao(bruta: unknown): SessaoGuia {
  const s = objeto(bruta)
  const prep = objeto(s.prep)
  const fixos = objeto(s.eventosFixos)
  return {
    ...s,
    id: texto(s.id) || uid('s'),
    territorios: lista(s.territorios),
    cenas: lista(s.cenas).map((c) => {
      const cena = objeto(c)
      return { ...cena, id: texto(cena.id) || uid('c'), blocos: lista(cena.blocos) }
    }),
    prep: { ...prep, terPronto: lista(prep.terPronto), mecanicas: lista(prep.mecanicas) },
    eventosFixos: { ...fixos, intro: typeof fixos.intro === 'string' ? fixos.intro : '', lista: lista(fixos.lista) },
    npcIds: lista(s.npcIds),
    localIds: lista(s.localIds),
    pistaIds: lista(s.pistaIds),
    plantado: texto(s.plantado),
    resumo: texto(s.resumo),
    titulo: texto(s.titulo),
  }
}

function normalizaSecao(bruta: unknown): SecaoCampanha {
  const s = objeto(bruta)
  return {
    ...s,
    id: texto(s.id) || uid('q'),
    tipo: texto(s.tipo) || 'texto',
    itens: lista(s.itens),
    texto: typeof s.texto === 'string' ? s.texto : '',
    titulo: typeof s.titulo === 'string' ? s.titulo : '',
  }
}

function normaliza(bruto: Bruto): Guia {
  const c = objeto(bruto.campanha)
  const elenco = objeto(bruto.elenco)
  return {
    ...bruto,
    versao: FORMATO_GUIA,
    campanha: {
      ...c,
      titulo: typeof c.titulo === 'string' ? c.titulo : '',
      sistema: typeof c.sistema === 'string' ? c.sistema : '',
      apresentacao: typeof c.apresentacao === 'string' ? c.apresentacao : '',
      secoes: lista(c.secoes).map(normalizaSecao),
      indiceAS: lista<LivroIndice>(c.indiceAS),
      referencia: lista(c.referencia),
      sinonimos: objeto(c.sinonimos),
      canonicas: objeto(c.canonicas),
      categoriasBusca: lista(c.categoriasBusca),
      vocab: objeto(c.vocab) as Record<string, string>,
    },
    elenco: {
      ...elenco,
      personagens: lista<ItemElenco>(elenco.personagens).map((p) => ({ ...p, fichas: lista(p.fichas) })),
      npcs: lista<ItemElenco>(elenco.npcs),
      locais: lista<ItemElenco>(elenco.locais),
      pistas: lista<ItemElenco>(elenco.pistas),
    },
    sessoes: lista(bruto.sessoes).map(normalizaSessao),
    trilhaCategorias: lista(bruto.trilhaCategorias),
  }
}

function aceita(json: string | undefined, base: { nome: string; sistema?: string | null }): Guia | string {
  let v: unknown
  try {
    v = JSON.parse(json || '{}')
  } catch {
    return t('A campanha veio incompleta')
  }
  const b = objeto(v)
  if (b.campanha && (Number(b.versao) || 0) < FORMATO_GUIA) return MSG_FORMATO_ANTIGO()
  if (b.campanha) return normaliza(b)
  return normaliza({ campanha: { titulo: base.nome, sistema: base.sistema ?? '' } })
}

/* ---------- COPIA NO APARELHO ---------- */

const MARCA_COPIA = '{"copia":1,'

type Copia = { copia: 1; base: number; em: number; guia: Bruto }

function chaveCopia(cid: number): string {
  return 'grim_gm_' + cid
}

function guardaCopia(cid: number, guia: Guia, base: number): void {
  gravarLocal(chaveCopia(cid), JSON.stringify({ copia: 1, base, em: Date.now(), guia }))
}

function temCopia(cid: number): boolean {
  return lerLocal(chaveCopia(cid)).startsWith(MARCA_COPIA)
}

function leCopia(cid: number): Copia | null {
  const bruto = lerLocal(chaveCopia(cid))
  if (!bruto) return null
  try {
    const c = objeto(bruto.startsWith(MARCA_COPIA) ? JSON.parse(bruto) : null)
    const g = objeto(c.guia)
    if (g.campanha && (Number(g.versao) || 0) >= FORMATO_GUIA) {
      return { copia: 1, base: Number(c.base), em: Number(c.em) || Date.now(), guia: g }
    }
  } catch {
    gravarLocal(chaveCopia(cid), '')
    return null
  }
  gravarLocal(chaveCopia(cid), '')
  return null
}

function apagaCopia(cid: number): void {
  gravarLocal(chaveCopia(cid), '')
}

function rebaseCopia(cid: number, base: number): void {
  const c = leCopia(cid)
  if (c) gravarLocal(chaveCopia(cid), JSON.stringify({ ...c, base }))
}

function limpaCopiasAntigas(): void {
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i)
      if (k?.startsWith('grim_gm_') && !(localStorage.getItem(k) ?? '').startsWith(MARCA_COPIA))
        localStorage.removeItem(k)
    }
  } catch {
    return
  }
}

/* ---------- LEITURA ---------- */

const versoes = new Map<number, number>()
const naoSalvas = new Map<number, number>()
let carga = 0
let fila: Promise<void> = Promise.resolve()

async function decideCopia(cid: number, servidor: { versao: number; json: string }): Promise<Guia | null> {
  const copia = leCopia(cid)
  if (!copia) return null
  if (JSON.stringify(copia.guia) === servidor.json) {
    apagaCopia(cid)
    return null
  }
  const escolha = await perguntaCopia(copia.em, copia.base !== servidor.versao)
  if (escolha === 'descarta') apagaCopia(cid)
  return escolha === 'recupera' ? normaliza(copia.guia) : null
}

export async function carregaGuia(cid: number, base: { nome: string; sistema?: string | null }): Promise<void> {
  carga += 1
  const minha = carga
  lojaGuia.set({ cid, fase: 'carregando', erro: '', guia: null })
  try {
    await fila.catch(() => undefined)
    naoSalvas.delete(cid)
    const r = await api<{ versao: number; json: string }>('/api/c/' + cid + '/guia')
    if (carga !== minha) return
    versoes.set(cid, r.versao)
    const g = aceita(r.json, base)
    if (typeof g === 'string') {
      lojaGuia.set({ fase: 'erro', erro: g })
      return
    }
    const recuperada = await decideCopia(cid, r)
    if (carga !== minha) return
    lojaGuia.set({ fase: 'pronto', guia: recuperada ?? g })
    if (!recuperada) return
    agenda()
    aviso(t('Mudanças recuperadas.'), 'ok')
  } catch (e) {
    if (carga === minha)
      lojaGuia.set({
        fase: 'erro',
        erro: t('Não consegui ler o guia: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }),
      })
  }
}

/* ---------- GRAVACAO ---------- */

type Envio = { cid: number; json: string; geracao: number }

let espera: ReturnType<typeof setTimeout> | undefined
let geracao = 0

async function envia(e: Envio, repetir: boolean): Promise<void> {
  try {
    const r = await api<{ versao: number }>('/api/c/' + e.cid + '/guia', {
      method: 'PUT',
      body: { json: e.json, versao: versoes.get(e.cid) ?? -1 },
    })
    versoes.set(e.cid, r.versao)
    if (naoSalvas.get(e.cid) !== e.geracao) {
      rebaseCopia(e.cid, r.versao)
      return
    }
    naoSalvas.delete(e.cid)
    apagaCopia(e.cid)
    if (lojaGuia.get().cid === e.cid) marcaSalvo()
  } catch (err) {
    const corpo = err instanceof ErroApi ? objeto(err.corpo) : {}
    if (err instanceof ErroApi && err.status === 409 && repetir && typeof corpo.versao === 'number') {
      versoes.set(e.cid, corpo.versao)
      await envia(e, false)
      return
    }
    if (lojaGuia.get().cid === e.cid) marcaErro()
    aviso(
      temCopia(e.cid)
        ? t('Não consegui salvar. Suas mudanças estão guardadas neste aparelho.')
        : t('Não consegui salvar. Deixe esta página aberta e tente de novo em instantes.'),
      'erro',
    )
  }
}

function gravaJa(): Promise<void> {
  clearTimeout(espera)
  const { cid, guia } = lojaGuia.get()
  const minha = cid === null ? undefined : naoSalvas.get(cid)
  if (cid === null || !guia || minha === undefined) return fila
  const envio: Envio = { cid, json: JSON.stringify(guia), geracao: minha }
  fila = fila.then(() => envia(envio, true))
  return fila
}

function agenda(): void {
  const { cid, guia } = lojaGuia.get()
  if (cid === null || !guia) return
  geracao += 1
  naoSalvas.set(cid, geracao)
  guardaCopia(cid, guia, versoes.get(cid) ?? -1)
  marcaSalvando()
  clearTimeout(espera)
  espera = setTimeout(() => {
    gravaJa().catch(() => undefined)
  }, 700)
}

export function mudaGuia(fn: (g: Guia) => Guia): void {
  const { guia, fase } = lojaGuia.get()
  if (!guia || fase !== 'pronto') return
  const novo = fn(guia)
  if (novo === guia) return
  lojaGuia.set({ guia: novo })
  agenda()
}

export function mudaCampanha(fn: (c: CampanhaGuia) => CampanhaGuia): void {
  mudaGuia((g) => {
    const c = fn(g.campanha)
    return c === g.campanha ? g : { ...g, campanha: c }
  })
}

export function soltaGuia(): void {
  gravaJa().catch(() => undefined)
  carga += 1
  lojaGuia.set({ cid: null, fase: 'fora', erro: '', guia: null })
  limpaSalvo()
}

export function restauraGuia(cid: number | null, guia: Guia): boolean {
  if (lojaGuia.get().cid !== cid) return false
  lojaGuia.set({ guia })
  agenda()
  return true
}

limpaCopiasAntigas()
addEventListener('beforeunload', (e) => {
  if (naoSalvas.size) e.preventDefault()
})
addEventListener('online', () => {
  gravaJa().catch(() => undefined)
})
