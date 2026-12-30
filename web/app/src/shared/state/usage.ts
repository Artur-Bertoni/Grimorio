import { api } from '@/shared/lib/api'
import { gravarLocal, lerLocal } from './store'

const CHAVE = 'grim_uso'
const ROBO = /bot|crawl|spider|slurp|headless|lighthouse|preview/i

export function diaDoUso(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora)
}

function primeiraDoDia(dia: string): boolean {
  try {
    const r = JSON.parse(lerLocal(CHAVE) || '{}') as { d?: string }
    return r.d !== dia
  } catch {
    return true
  }
}

export function aberturaDeVerdade(): boolean {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  return document.visibilityState === 'visible' && (!nav || nav.type === 'navigate')
}

export function contaUso(evento: string): void {
  if (lerLocal('grim_metricas') === '0' || navigator.webdriver || ROBO.test(navigator.userAgent)) return
  const dia = diaDoUso()
  const novo = primeiraDoDia(dia)
  if (novo) gravarLocal(CHAVE, JSON.stringify({ d: dia }))
  const semConta = location.pathname === '/campanhas'
  if (semConta && evento !== 'tela:campanhas') return
  api(semConta ? '/api/publico/visita' : '/api/metrica', {
    method: 'POST',
    body: semConta ? { pagina: 'campanhas', novo } : { evento, novo },
  }).catch(() => undefined)
}
