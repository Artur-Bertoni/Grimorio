import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect } from 'react'
import { api, ouveEscritas } from '@/shared/lib/api'
import { avisoAcao } from '@/shared/layers/layers'
import { respondeNaEntrada, soltaAVez } from '@/shared/layers/notice-queue'
import { lojaApp, useApp } from '@/shared/state/state'
import { useLoja } from '@/shared/state/store'
import { catalogoDeConquistas, nomeDoNivel } from '@/shared/ui/badges'
import { lojaTour } from '@/tour/state'
import { abreConquistas, type MinhasConquistas } from './achievements'

/* ---------- AVISO DE CONQUISTAS ---------- */

type Nova = MinhasConquistas['novas'][number]

const ESPERA_AO_ABRIR = 4000
const NA_TELA = 8000
const ESPERA_DEPOIS = 4000
const INTERVALO = 20000
const conferidas = new Set<number>()
const mostradas = new Set<string>()

export function mensagemDeConquistas(novas: Nova[]): string {
  const primeira = novas[0]
  const info = primeira ? catalogoDeConquistas()[primeira.id] : undefined
  if (novas.length !== 1 || !primeira || !info) return traduz('{{n}} conquistas novas', { n: novas.length })
  if (info.unica) return traduz('Selo novo: {{nome}}', { nome: info.nome })
  if (primeira.nivel > 1)
    return traduz('{{nome}} subiu para {{x}}', { nome: info.nome, x: nomeDoNivel(primeira.nivel).toLowerCase() })
  return traduz('Conquista nova: {{nome}}, {{x}}', { nome: info.nome, x: nomeDoNivel(primeira.nivel).toLowerCase() })
}

function aindaNaoMostradas(r: MinhasConquistas): Nova[] {
  return r.novas.filter((n) => catalogoDeConquistas()[n.id] && !mostradas.has(n.id + ':' + n.nivel))
}

function mostra(novas: Nova[]): void {
  for (const n of novas) mostradas.add(n.id + ':' + n.nivel)
  avisoAcao(mensagemDeConquistas(novas), traduz('Ver conquistas'), () => abreConquistas(null), {
    tipo: 'ok',
    duracao: NA_TELA,
  })
  api('/api/eu/conquistas/avisadas', { method: 'POST' }).catch(() => undefined)
}

/* ---------- DURANTE O USO ---------- */

let espera: ReturnType<typeof setTimeout> | undefined
let ultima = 0

export function pedeConferencia(): void {
  if (espera !== undefined) return
  const quando = Math.max(ESPERA_DEPOIS, ultima + INTERVALO - Date.now())
  espera = setTimeout(confere, quando)
}

function confere(): void {
  espera = undefined
  const uid = lojaApp.get().eu?.id
  if (!uid) return
  if (!conferidas.has(uid) || lojaTour.get().aberto) {
    pedeConferencia()
    return
  }
  ultima = Date.now()
  api<MinhasConquistas>('/api/eu/conquistas')
    .then((r) => {
      const novas = aindaNaoMostradas(r)
      if (novas.length) mostra(novas)
    })
    .catch(() => undefined)
}

const CONTAM: [string, RegExp][] = [
  ['POST', /^\/api\/c\/\d+\/rolagens$/],
  ['POST', /^\/api\/c\/\d+\/mapas$/],
  ['POST', /^\/api\/c\/\d+\/fichas$/],
  ['POST', /^\/api\/amigos\/\d+\/aceitar$/],
  ['POST', /^\/api\/conversas\/\d+$/],
  ['POST', /^\/api\/grupos\/\d+\/mensagens$/],
]

const encerradas = new Map<string, number>()

function encerrouSessao(url: string, corpo: unknown): boolean {
  const cid = /^\/api\/c\/(\d+)\/guia$/.exec(url)?.[1]
  const json = (corpo as { json?: unknown } | undefined)?.json
  if (!cid || typeof json !== 'string') return false
  const n = json.match(/"status":"encerrada"/g)?.length ?? 0
  const antes = encerradas.get(cid)
  encerradas.set(cid, n)
  return antes === undefined ? n > 0 : n > antes
}

function viuGuia(url: string, corpo: unknown): boolean {
  const t = (corpo as { tourVisto?: unknown } | undefined)?.tourVisto
  return url === '/api/perfil' && typeof t === 'string' && t.startsWith('guia-')
}

function escreveu(metodo: string, url: string, corpo: unknown): void {
  const caminho = url.split('?')[0] ?? url
  if (
    CONTAM.some(([m, r]) => m === metodo && r.test(caminho)) ||
    (metodo === 'PUT' && (encerrouSessao(caminho, corpo) || viuGuia(caminho, corpo)))
  )
    pedeConferencia()
}

let ouvindo: (() => void) | null = null

/* ---------- NA ENTRADA ---------- */

function mostraNaEntrada(novas: Nova[]): void {
  mostra(novas)
  setTimeout(() => soltaAVez('conquistas'), NA_TELA)
}

function confereNaEntrada(uid: number): void {
  conferidas.add(uid)
  if (!lojaApp.get().eu?.toursVistos?.length) {
    respondeNaEntrada(uid, 'conquistas', null)
    return
  }
  api<MinhasConquistas>('/api/eu/conquistas')
    .then((r) => {
      const novas = aindaNaoMostradas(r)
      respondeNaEntrada(uid, 'conquistas', novas.length ? () => mostraNaEntrada(novas) : null)
    })
    .catch(() => respondeNaEntrada(uid, 'conquistas', null))
}

export function AvisoDeConquistas() {
  const uid = useApp((e) => e.eu?.id)
  const pronto = useApp((e) => e.fase === 'pronto')
  const guiaAberto = useLoja(lojaTour, (e) => !!e.aberto)

  useEffect(() => {
    if (!uid) return undefined
    ouvindo ??= ouveEscritas(escreveu)
    return () => {
      ouvindo?.()
      ouvindo = null
      if (espera !== undefined) clearTimeout(espera)
      espera = undefined
    }
  }, [uid])

  useEffect(() => {
    if (!uid || !pronto || guiaAberto || conferidas.has(uid)) return undefined
    const t = setTimeout(() => confereNaEntrada(uid), ESPERA_AO_ABRIR)
    return () => clearTimeout(t)
  }, [uid, pronto, guiaAberto])

  return null
}
