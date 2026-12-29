export const ERRO_HTTP: Record<number, string> = {
  0: 'Sem conexão com o servidor. Confira a internet e tente de novo.',
  400: 'O pedido foi recusado: confira o que foi preenchido.',
  403: 'Você não tem permissão para isso.',
  404: 'Não encontrado. Pode ter sido removido.',
  409: 'Alguém mudou isto ao mesmo tempo. Recarregue para ver a versão atual.',
  413: 'O arquivo é grande demais para enviar.',
  500: 'O servidor falhou ao responder. Tente de novo em instantes.',
  502: 'O servidor está reiniciando. Tente de novo em alguns segundos.',
  503: 'O servidor está reiniciando. Tente de novo em alguns segundos.',
  507: 'O espaço para arquivos acabou.',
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
  if (corpo && typeof corpo === 'object' && 'erro' in corpo) return String((corpo as { erro: unknown }).erro)
  return ''
}

export function codigo(corpo: unknown): string {
  if (corpo && typeof corpo === 'object' && 'codigo' in corpo) return String((corpo as { codigo: unknown }).codigo)
  return ''
}

export function mensagemDeErro(e: unknown): string {
  if (!e) return 'Algo deu errado.'
  if (e instanceof ErroApi) {
    const doCorpo = campoErro(e.corpo)
    if (doCorpo) return doCorpo
    if (ERRO_HTTP[e.status]) return ERRO_HTTP[e.status] as string
    if (e.status >= 500) return ERRO_HTTP[500] as string
  }
  if (e instanceof TypeError) return ERRO_HTTP[0] as string
  if (e instanceof Error) return e.message
  return typeof e === 'string' ? e : 'Algo deu errado.'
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
    location.href = '/login'
    throw new ErroApi('sessão expirada', 401)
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
    const msg = campoErro(corpo) || ERRO_HTTP[r.status] || (r.status >= 500 ? ERRO_HTTP[500] : 'Erro ' + r.status)
    throw new ErroApi(msg as string, r.status, corpo)
  }
  return corpo as T
}
