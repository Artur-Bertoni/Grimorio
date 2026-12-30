import { criaLoja, useLoja } from '@/shared/state/store'
import { intensidadeAgora } from '@/motion/level'
import { vesteCursor } from './cursor'
import { MANIFESTO_PADRAO } from './default'
import { aoMudarImersao, cursorLigado } from './prefs'
import type { Ambiente, IdTema, Intensidade, Manifesto, Movimento } from './types'

type Modulo = { default: Manifesto }
type ModuloAmbiente = { default: Ambiente }

const TEMAS: Record<IdTema, () => Promise<Modulo>> = {
  floresta: () => import('./themes/forest/index'),
  pergaminho: () => import('./themes/parchment/index'),
  taverna: () => import('./themes/tavern/index'),
  sangue: () => import('./themes/blood/index'),
  abismo: () => import('./themes/abyss/index'),
  veu: () => import('./themes/veil/index'),
  luar: () => import('./themes/moonlight/index'),
  noir: () => import('./themes/noir/index'),
  dossie: () => import('./themes/dossier/index'),
  cinza: () => import('./themes/steel/index'),
  neon: () => import('./themes/neon/index'),
  alien: () => import('./themes/alien/index'),
  dragao: () => import('./themes/dragon/index'),
  ouro: () => import('./themes/gold/index'),
  maldicao: () => import('./themes/curse/index'),
  vapor: () => import('./themes/steampunk/index'),
  pirata: () => import('./themes/pirate/index'),
  hacker: () => import('./themes/hacker/index'),
  esqueleto: () => import('./themes/skeleton/index'),
  natal: () => import('./themes/christmas/index'),
  halloween: () => import('./themes/halloween/index'),
  anonovo: () => import('./themes/new-year/index'),
  pascoa: () => import('./themes/easter/index'),
}

const AMBIENTES: Record<IdTema, () => Promise<ModuloAmbiente>> = {
  floresta: () => import('./themes/forest/ambient'),
  pergaminho: () => import('./themes/parchment/ambient'),
  taverna: () => import('./themes/tavern/ambient'),
  sangue: () => import('./themes/blood/ambient'),
  abismo: () => import('./themes/abyss/ambient'),
  veu: () => import('./themes/veil/ambient'),
  luar: () => import('./themes/moonlight/ambient'),
  noir: () => import('./themes/noir/ambient'),
  dossie: () => import('./themes/dossier/ambient'),
  cinza: () => import('./themes/steel/ambient'),
  neon: () => import('./themes/neon/ambient'),
  alien: () => import('./themes/alien/ambient'),
  dragao: () => import('./themes/dragon/ambient'),
  ouro: () => import('./themes/gold/ambient'),
  maldicao: () => import('./themes/curse/ambient'),
  vapor: () => import('./themes/steampunk/ambient'),
  pirata: () => import('./themes/pirate/ambient'),
  hacker: () => import('./themes/hacker/ambient'),
  esqueleto: () => import('./themes/skeleton/ambient'),
  natal: () => import('./themes/christmas/ambient'),
  halloween: () => import('./themes/halloween/ambient'),
  anonovo: () => import('./themes/new-year/ambient'),
  pascoa: () => import('./themes/easter/ambient'),
}

export const IDS = Object.keys(TEMAS) as IdTema[]

export function ehTema(id: string): id is IdTema {
  return id in TEMAS
}

const carregados = new Map<IdTema, Manifesto>()
const pedidos = new Map<IdTema, Promise<Manifesto>>()

function completa(m: Manifesto): Manifesto {
  return {
    ...MANIFESTO_PADRAO,
    ...m,
    movimento: { ...MANIFESTO_PADRAO.movimento, ...m.movimento },
    eventos: { ...MANIFESTO_PADRAO.eventos, ...m.eventos },
    get rotulos() {
      return { ...MANIFESTO_PADRAO.rotulos, ...m.rotulos }
    },
    mapa: { ...MANIFESTO_PADRAO.mapa, ...m.mapa },
    get dicas() {
      return m.dicas.length ? m.dicas : MANIFESTO_PADRAO.dicas
    },
    get vazio() {
      return m.vazio.length ? m.vazio : MANIFESTO_PADRAO.vazio
    },
  }
}

export function carregaTema(id: IdTema): Promise<Manifesto> {
  const pronto = carregados.get(id)
  if (pronto) return Promise.resolve(pronto)
  let p = pedidos.get(id)
  if (!p) {
    p = TEMAS[id]().then((mod) => {
      const m = completa(mod.default)
      carregados.set(id, m)
      return m
    })
    p.catch(() => pedidos.delete(id))
    pedidos.set(id, p)
  }
  return p
}

export function carregaAmbiente(id: IdTema): Promise<Ambiente> {
  const m = carregados.get(id)
  if (m) return Promise.resolve(m.ambiente)
  return AMBIENTES[id]().then((x) => x.default)
}

export function temaCarregado(id: string): Manifesto | null {
  return ehTema(id) ? (carregados.get(id) ?? null) : null
}

/* ---------- O TEMA ATIVO ---------- */

export const lojaManifesto = criaLoja<{ id: string; m: Manifesto }>({ id: '', m: MANIFESTO_PADRAO })

export function manifestoAgora(): Manifesto {
  return lojaManifesto.get().m
}

export function useManifesto(): Manifesto {
  return useLoja(lojaManifesto, (e) => e.m)
}

const ESCALA: Record<Intensidade, number> = { epico: 1.25, equilibrado: 1, minimo: 0.5, desligado: 0 }

export function movimentoAgora(i: Intensidade = intensidadeAgora()): Movimento {
  const m = manifestoAgora().movimento
  const k = ESCALA[i]
  if (k === 1) return m
  return {
    ...m,
    micro: Math.min(m.micro, i === 'epico' ? m.micro : 0.12) * (k ? 1 : 0),
    base: i === 'minimo' ? Math.min(m.base, 0.16) : m.base * k,
    painel: i === 'minimo' ? Math.min(m.painel, 0.16) : m.painel * k,
    cinema: m.cinema * k,
  }
}

const bezier = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`

function aplicaTokens(): void {
  const r = document.documentElement.style
  const m = movimentoAgora()
  r.setProperty('--mo-entra', bezier(m.entra))
  r.setProperty('--ease', bezier(m.entra))
  r.setProperty('--mo-sai', bezier(m.sai))
  r.setProperty('--mo-enfase', bezier(m.enfase))
  r.setProperty('--mo-micro', Math.round(m.micro * 1000) + 'ms')
  r.setProperty('--mo-base', Math.round(m.base * 1000) + 'ms')
  r.setProperty('--mo-painel', Math.round(m.painel * 1000) + 'ms')
  r.setProperty('--mo-cinema', Math.round(m.cinema * 1000) + 'ms')
  vesteCursor(manifestoAgora().cursor, cursorLigado())
}

let ultimo = ''

export function ativaTema(id: string): void {
  if (!ehTema(id) || id === ultimo) return
  ultimo = id
  const pronto = carregados.get(id)
  if (pronto) {
    lojaManifesto.set({ id, m: pronto })
    aplicaTokens()
    return
  }
  carregaTema(id)
    .then((m) => {
      if (ultimo !== id) return
      lojaManifesto.set({ id, m })
      aplicaTokens()
    })
    .catch(() => undefined)
}

export function preCarrega(id: string): void {
  if (ehTema(id)) carregaTema(id).catch(() => undefined)
}

let ligado = false

export function iniciaRegistro(): void {
  if (ligado) return
  ligado = true
  aoMudarImersao(aplicaTokens)
}
