import { api } from '../core/api'
import { criaLoja, lerLocal, useLoja } from '../core/store'
import { fechaTopo } from '../layers/layers'
import { fecharTour, tourAberto } from '../tour/state'
import { formatarRota, lerRota, nomeDaTela, type Rota } from './routes'

type Estado = { rota: Rota; alvoY: number | null; n: number }

type Marca = { k: string }

const CHAVE_ROLAGEM = 'grim_rolagem'
const INICIAL: Rota = { tela: 'campanhas' }

function novaChave(): string {
  return Math.random().toString(36).slice(2, 10)
}

function chaveAtual(): string {
  const s = history.state as Marca | null
  if (s?.k) return s.k
  const k = novaChave()
  history.replaceState({ ...(history.state as object | null), k }, '', location.href)
  return k
}

function lerRolagens(): Record<string, number> {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(CHAVE_ROLAGEM) ?? '{}')
    return v && typeof v === 'object' ? (v as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function guardaRolagem(): void {
  const mapa = lerRolagens()
  mapa[chaveAtual()] = Math.round(scrollY)
  const chaves = Object.keys(mapa)
  if (chaves.length > 80) chaves.slice(0, -80).forEach((k) => delete mapa[k])
  try {
    sessionStorage.setItem(CHAVE_ROLAGEM, JSON.stringify(mapa))
  } catch {
    return
  }
}

function rolagemGuardada(): number {
  return lerRolagens()[chaveAtual()] ?? 0
}

export const lojaNav = criaLoja<Estado>({ rota: INICIAL, alvoY: null, n: 0 })

export function useRota(): Rota {
  return useLoja(lojaNav, (e) => e.rota)
}

export function useNav(): Estado {
  return useLoja(lojaNav, (e) => e)
}

let ultimaTela = ''

function contaTela(r: Rota): void {
  const nome = nomeDaTela(r)
  if (nome === ultimaTela) return
  ultimaTela = nome
  if (lerLocal('grim_metricas') === '0') return
  api('/api/metrica', { method: 'POST', body: { evento: 'tela:' + nome } }).catch(() => undefined)
}

type Opcoes = { substitui?: boolean; manterRolagem?: boolean }

export function navega(rota: Rota, o: Opcoes = {}): void {
  const href = formatarRota(rota)
  if (href === location.hash && !o.substitui) return
  guardaRolagem()
  if (o.substitui) history.replaceState({ k: chaveAtual() }, '', href)
  else history.pushState({ k: novaChave() }, '', href)
  const e = lojaNav.get()
  lojaNav.set({ rota, alvoY: o.manterRolagem || o.substitui ? null : 0, n: e.n + 1 })
  contaTela(rota)
}

function aoVoltar(): void {
  const atual = formatarRota(lojaNav.get().rota)
  if (tourAberto()) {
    history.pushState({ k: novaChave() }, '', atual)
    fecharTour()
    return
  }
  if (fechaTopo()) {
    history.pushState({ k: novaChave() }, '', atual)
    return
  }
  const rota = lerRota(location.hash) ?? INICIAL
  if (formatarRota(rota) === atual) return
  lojaNav.set({ rota, alvoY: rolagemGuardada(), n: lojaNav.get().n + 1 })
  contaTela(rota)
}

export function iniciaNavegacao(partida: Rota | null): void {
  history.scrollRestoration = 'manual'
  const rota = partida ?? lerRota(location.hash) ?? INICIAL
  history.replaceState({ k: chaveAtual() }, '', formatarRota(rota))
  lojaNav.set({ rota, alvoY: rolagemGuardada(), n: 1 })
  contaTela(rota)
  addEventListener('popstate', aoVoltar)
  addEventListener('pagehide', guardaRolagem)
}
