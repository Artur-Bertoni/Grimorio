import { doSite } from '@/shared/i18n/site'
import { t as traduz, traduzDaApi } from '@/shared/i18n/i18n'
export const ERRO_HTTP: Record<number, string> = {
  get 0() {
    return traduz('Sem conexão com o servidor. Confira a internet e tente de novo.')
  },
  get 400() {
    return traduz('O pedido foi recusado: confira o que foi preenchido.')
  },
  get 403() {
    return traduz('Você não tem permissão para isso.')
  },
  get 404() {
    return traduz('Não encontrado. Pode ter sido removido.')
  },
  get 409() {
    return traduz('Alguém mudou isto ao mesmo tempo. Recarregue para ver a versão atual.')
  },
  get 413() {
    return traduz('O arquivo é grande demais para enviar.')
  },
  get 500() {
    return traduz('O servidor falhou ao responder. Tente de novo em instantes.')
  },
  get 502() {
    return traduz('O servidor está reiniciando. Tente de novo em alguns segundos.')
  },
  get 503() {
    return traduz('O servidor está reiniciando. Tente de novo em alguns segundos.')
  },
  get 507() {
    return traduz('O espaço para arquivos acabou.')
  },
}

let quandoCheio: () => void = () => undefined

export function aoFaltarEspaco(fn: () => void): void {
  quandoCheio = fn
}

export function faltouEspaco(): void {
  quandoCheio()
}

export class ErroApi extends Error {
  readonly status: number
  readonly corpo: unknown
  constructor(mensagem: string, status: number, corpo: unknown = null) {
    super(mensagem)
    this.status = status
    this.corpo = corpo
  }
}

type Opcoes = { method?: string; body?: unknown; headers?: Record<string, string> }

export function cookie(nome: string): string {
  const m = new RegExp('(^|; )' + nome + '=([^;]*)').exec(document.cookie)
  return m?.[2] ? decodeURIComponent(m[2]) : ''
}

export function campoErro(corpo: unknown): string {
  if (corpo && typeof corpo === 'object' && 'erro' in corpo)
    return traduzDaApi(String((corpo as { erro: unknown }).erro))
  return ''
}

export function codigo(corpo: unknown): string {
  if (corpo && typeof corpo === 'object' && 'codigo' in corpo) return String((corpo as { codigo: unknown }).codigo)
  return ''
}

export function mensagemDeErro(e: unknown): string {
  if (!e) return traduz('Algo deu errado.')
  if (e instanceof ErroApi) {
    const doCorpo = campoErro(e.corpo)
    if (doCorpo) return doCorpo
    if (ERRO_HTTP[e.status]) return ERRO_HTTP[e.status] as string
    if (e.status >= 500) return ERRO_HTTP[500] as string
  }
  if (e instanceof TypeError) return ERRO_HTTP[0] as string
  if (e instanceof Error) return e.message
  return typeof e === 'string' ? e : traduz('Algo deu errado.')
}

export async function renovaCsrf(): Promise<void> {
  try {
    await fetch('/api/ping', { credentials: 'same-origin', cache: 'no-store' })
  } catch {
    return
  }
}

type Escrita = (metodo: string, url: string, corpo: unknown) => void
const aoEscrever: Escrita[] = []

export function ouveEscritas(fn: Escrita): () => void {
  aoEscrever.push(fn)
  return () => {
    const i = aoEscrever.indexOf(fn)
    if (i >= 0) aoEscrever.splice(i, 1)
  }
}

function avisaEscrita(metodo: string, url: string, corpo: unknown): void {
  for (const fn of aoEscrever) {
    try {
      fn(metodo, url, corpo)
    } catch {
      /* quem ouve não derruba o pedido */
    }
  }
}

export async function api<T>(url: string, opcoes: Opcoes = {}): Promise<T> {
  const r = await pedido<T>(url, opcoes, false)
  const metodo = (opcoes.method ?? 'GET').toUpperCase()
  if (metodo !== 'GET' && metodo !== 'HEAD') avisaEscrita(metodo, url, opcoes.body)
  return r
}

function montaPedido(opcoes: Opcoes, metodo: string): { headers: Record<string, string>; body?: BodyInit } {
  const headers: Record<string, string> = { ...opcoes.headers }
  let body: BodyInit | undefined
  if (opcoes.body instanceof FormData) body = opcoes.body
  else if (opcoes.body !== undefined) {
    headers['Content-Type'] = 'application/json;charset=UTF-8'
    body = JSON.stringify(opcoes.body)
  }
  if (metodo !== 'GET' && metodo !== 'HEAD') {
    const t = cookie('XSRF-TOKEN')
    if (t) headers['X-XSRF-TOKEN'] = t
  }
  return { headers, body }
}

async function pedido<T>(url: string, opcoes: Opcoes, repetido: boolean): Promise<T> {
  const metodo = (opcoes.method ?? 'GET').toUpperCase()
  const { headers, body } = montaPedido(opcoes, metodo)
  let r: Response
  try {
    r = await fetch(url, { method: metodo, headers, body, credentials: 'same-origin' })
  } catch {
    throw new ErroApi(ERRO_HTTP[0] as string, 0)
  }
  if (r.status === 401) {
    const corpo: unknown = await r.json().catch(() => null)
    location.href = codigo(corpo) === 'conta-bloqueada' ? doSite('/login?bloqueio=1') : doSite('/login')
    throw new ErroApi(traduz('sessão expirada'), 401)
  }
  if (r.status === 204) return null as T
  const tipo = r.headers.get('content-type') ?? ''
  const corpo: unknown = tipo.includes('json') ? await r.json() : await r.text()
  if (r.status === 403 && codigo(corpo) === 'csrf' && !repetido && metodo !== 'GET') {
    await renovaCsrf()
    return pedido<T>(url, opcoes, true)
  }
  if (!r.ok) {
    if (r.status === 507) faltouEspaco()
    const msg =
      campoErro(corpo) ||
      ERRO_HTTP[r.status] ||
      (r.status >= 500 ? ERRO_HTTP[500] : traduz('Erro {{status}}', { status: r.status }))
    throw new ErroApi(msg as string, r.status, corpo)
  }
  return corpo as T
}
