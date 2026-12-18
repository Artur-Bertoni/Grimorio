import { api } from './api'
import { gravarLocal, lerLocal } from './store'

const CHAVE = 'grim_uso'
const ROBO = /bot|crawl|spider|slurp|headless|lighthouse|preview/i

type Registro = { d: string; e: string[] }

export function diaDoUso(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora)
}

function registro(dia: string): Registro {
  try {
    const r = JSON.parse(lerLocal(CHAVE) || '{}') as Partial<Registro>
    if (r.d === dia && Array.isArray(r.e)) return { d: dia, e: r.e.filter((x) => typeof x === 'string') }
  } catch {
    return { d: dia, e: [] }
  }
  return { d: dia, e: [] }
}

export function contaUso(evento: string): void {
  if (lerLocal('grim_metricas') === '0' || navigator.webdriver || ROBO.test(navigator.userAgent)) return
  const r = registro(diaDoUso())
  if (r.e.includes(evento)) return
  const novo = r.e.length === 0
  gravarLocal(CHAVE, JSON.stringify({ d: r.d, e: [...r.e, evento] }))
  api('/api/metrica', { method: 'POST', body: { evento, novo } }).catch(() => undefined)
}
