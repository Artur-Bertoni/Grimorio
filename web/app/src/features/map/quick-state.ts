import { t as traduz } from '@/shared/i18n/i18n'
import type { Guia, SessaoGuia } from '@/shared/state/guide'
import { uid } from '@/shared/lib/paths'
import { iniDe, mudaIni, primeiroDaVez, type Ini } from '@/features/sessions/session-state'
import { arred, num, type Elemento, type MarcaToken } from './map-geometry'
import { CORES } from './map-options'
import { camadaDe, el, lado, MP, mudou } from './map-state'
import { criaElemento, mudaElemento } from './map-actions'

/* ---------- EFEITOS ---------- */

export const EFEITOS_PADRAO: MarcaToken[] = [
  {
    get t() {
      return traduz('Caído')
    },
    c: 'neutro',
  },
  {
    get t() {
      return traduz('Atordoado')
    },
    c: 'aviso',
  },
  {
    get t() {
      return traduz('Envenenado')
    },
    c: 'ok',
  },
  {
    get t() {
      return traduz('Preso')
    },
    c: 'neutro',
  },
  {
    get t() {
      return traduz('Amedrontado')
    },
    c: 'aviso',
  },
  {
    get t() {
      return traduz('Inconsciente')
    },
    c: 'sangue',
  },
  {
    get t() {
      return traduz('Invisível')
    },
    c: 'neutro',
  },
  {
    get t() {
      return traduz('Protegido')
    },
    c: 'ouro',
  },
]

export function efeitosDe(bruto: unknown): MarcaToken[] {
  if (!Array.isArray(bruto)) return EFEITOS_PADRAO
  const vistos = new Set<string>()
  const out: MarcaToken[] = []
  for (const x of bruto as Partial<MarcaToken>[]) {
    const t = String(x?.t ?? '').trim()
    if (!t || vistos.has(t)) continue
    vistos.add(t)
    out.push({ t, c: CORES().some(([c]) => c === x.c) ? String(x.c) : 'aviso' })
  }
  return out
}

export function alternaMarca(marcas: readonly MarcaToken[], m: MarcaToken): MarcaToken[] {
  return marcas.some((x) => x.t === m.t) ? marcas.filter((x) => x.t !== m.t) : [...marcas, m]
}

/* ---------- VIDA ---------- */

const pendentes = new Map<number, { vida: number; espera: number }>()

export function vidaAgora(e: Elemento): number {
  return pendentes.get(e.id)?.vida ?? num(e.dados.vida, 0)
}

export function somaVida(e: Elemento, n: number): void {
  const mid = MP.id
  const vida = Math.min(num(e.dados.vidaMax, 0), Math.max(0, vidaAgora(e) + n))
  const antes = pendentes.get(e.id)
  if (antes) clearTimeout(antes.espera)
  const p = { vida, espera: 0 }
  p.espera = window.setTimeout(() => {
    const vivo = mid === MP.id ? el(e.id) : null
    const fim = (): void => {
      if (pendentes.get(e.id) === p) pendentes.delete(e.id)
      mudou()
    }
    if (vivo) mudaElemento(vivo, { dados: { vida } }).then(fim, fim)
    else fim()
  }, 400)
  pendentes.set(e.id, p)
  mudou()
}

/* ---------- COPIA E INICIATIVA ---------- */

export function duplica(e: Elemento): void {
  const passo = lado()
  const { usado: _u, ...dados } = e.dados
  const lugar = dados.pts
    ? { pts: dados.pts.map((p) => [arred(p[0] + passo), arred(p[1] + passo)]) }
    : { x: arred(num(dados.x, 0) + passo * Math.max(1, num(dados.tam, 1))), y: num(dados.y, 0) }
  criaElemento({
    tipo: e.tipo,
    camada: camadaDe(e),
    dono: e.dono ?? 0,
    visivel: e.visivel !== false,
    dados: { ...dados, ...lugar },
  }).catch(() => undefined)
}

export function sessaoDoMapa(g: Guia | null): SessaoGuia | null {
  if (!g) return null
  return (
    g.sessoes.find((s) => iniDe(s).lista.length > 0) ??
    g.sessoes.find((s) => s.status !== 'encerrada') ??
    g.sessoes.at(-1) ??
    null
  )
}

export function naIniciativa(g: Guia | null, e: Elemento): boolean {
  return iniDe(sessaoDoMapa(g)).lista.some((x) => x.tokenId === String(e.id))
}

export function poeNaIniciativa(g: Guia | null, e: Elemento, nome: string): boolean {
  const s = sessaoDoMapa(g)
  if (!s || naIniciativa(g, e)) return false
  const eid = String((e.dados as { elencoId?: string | number }).elencoId ?? '')
  mudaIni(s.id, (ini) => {
    const velha = eid ? ini.lista.find((x) => !x.tokenId && String(x.elencoId ?? '') === eid) : undefined
    const nova = { id: uid('i'), nome, v: '', tokenId: String(e.id), elencoId: eid, oc: e.visivel === false }
    const lista = velha
      ? ini.lista.map((x) => (x === velha ? { ...x, tokenId: String(e.id) } : x))
      : [...ini.lista, nova]
    const com: Ini = { ...ini, lista }
    return com.vez ? com : { ...com, vez: primeiroDaVez(com) }
  })
  return true
}
