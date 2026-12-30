import { doSite } from '@/shared/i18n/site'
import { t as traduz, localeAgora } from '@/shared/i18n/i18n'
import { campoErro, codigo, cookie, ERRO_HTTP, ErroApi, faltouEspaco, renovaCsrf } from './api'
import { norm } from './text'

export type Progresso = (fracao: number) => void

function leJson(t: string): unknown {
  try {
    return JSON.parse(t)
  } catch {
    return null
  }
}

function erroDoEnvio(status: number, corpo: unknown): ErroApi {
  const msg =
    campoErro(corpo) || ERRO_HTTP[status] || (status >= 500 ? ERRO_HTTP[500] : traduz('Erro {{status}}', { status }))
  return new ErroApi(msg as string, status, corpo)
}

function enviaUmaVez(url: string, fd: FormData, prog?: Progresso): Promise<{ status: number; corpo: unknown }> {
  return new Promise((fim, falha) => {
    const x = new XMLHttpRequest()
    x.open('POST', url, true)
    x.withCredentials = true
    const t = cookie('XSRF-TOKEN')
    if (t) x.setRequestHeader('X-XSRF-TOKEN', t)
    x.upload.onprogress = (e) => {
      if (e.lengthComputable && prog) prog(e.loaded / e.total)
    }
    x.onload = () => fim({ status: x.status, corpo: leJson(x.responseText) })
    x.onerror = () => falha(new ErroApi(ERRO_HTTP[0] as string, 0))
    x.ontimeout = () => falha(new ErroApi(traduz('O envio demorou demais.'), 0))
    x.send(fd)
  })
}

export async function upload<T = Record<string, unknown>>(url: string, fd: FormData, prog?: Progresso): Promise<T> {
  let r = await enviaUmaVez(url, fd, prog)
  if (r.status === 403 && codigo(r.corpo) === 'csrf') {
    await renovaCsrf()
    r = await enviaUmaVez(url, fd, prog)
  }
  if (r.status === 401) {
    location.href = doSite('/login')
    throw new ErroApi(traduz('sessão expirada'), 401)
  }
  if (r.status >= 200 && r.status < 300) return (r.corpo ?? {}) as T
  if (r.status === 507) faltouEspaco()
  throw erroDoEnvio(r.status, r.corpo)
}

export function escolherArquivos(o: { pasta?: boolean; aceita?: string; um?: boolean } = {}): Promise<File[]> {
  return new Promise((fim) => {
    const inp = document.createElement('input')
    inp.type = 'file'
    if (o.pasta) inp.webkitdirectory = true
    else if (!o.um) inp.multiple = true
    if (o.aceita) inp.accept = o.aceita
    inp.hidden = true
    document.body.appendChild(inp)
    const acaba = (fs: File[]) => {
      inp.remove()
      fim(fs)
    }
    inp.addEventListener('change', () => acaba([...(inp.files ?? [])]))
    inp.addEventListener('cancel', () => acaba([]))
    inp.click()
  })
}

function decimal(n: number, casas: number): string {
  return n.toLocaleString(localeAgora(), { minimumFractionDigits: casas, maximumFractionDigits: casas })
}

export function mb(n: number): string {
  const x = Number(n) || 0
  if (x < 1024) return x + ' B'
  if (x < 1048576) return decimal(x / 1024, 0) + ' KB'
  if (x < 1073741824) return decimal(x / 1048576, 1) + ' MB'
  return decimal(x / 1073741824, 2) + ' GB'
}

export function abrevDe(nomeArquivo: string): { ab: string; nome: string } {
  const nome = nomeArquivo.replace(/\.pdf$/i, '')
  const ab =
    norm(nome)
      .replaceAll(/[^a-z0-9 ]+/g, ' ')
      .trim()
      .split(/\s+/)
      .map((w) => (/^\d+$/.test(w) ? w : w.charAt(0)))
      .join('')
      .toUpperCase()
      .slice(0, 8) || 'DOC'
  return { ab, nome }
}

type AlcaProgresso = { passo: (texto: string | null, fracao: number | null) => void }

export async function baixarComProgresso(url: string, nome: string, h: AlcaProgresso): Promise<number> {
  const r = await fetch(url, { credentials: 'same-origin' })
  if (!r.ok || !r.body)
    throw new ErroApi(ERRO_HTTP[r.status] ?? traduz('Erro {{status}}', { status: r.status }), r.status)
  const total = Number(r.headers.get('Content-Length') || r.headers.get('X-Tamanho-Estimado') || 0)
  const leitor = r.body.getReader()
  const partes: BlobPart[] = []
  let veio = 0
  for (;;) {
    const p = await leitor.read()
    if (p.done) break
    partes.push(p.value)
    veio += p.value.length
    h.passo(
      traduz('Baixando… {{veio}}{{x}}', {
        veio: mb(veio),
        x: total ? ' ' + traduz('de cerca de {{total}}', { total: mb(total) }) : '',
      }),
      total ? Math.min(0.99, veio / total) : null,
    )
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(partes, { type: r.headers.get('Content-Type') || 'application/zip' }))
  a.download = nome
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  return veio
}
