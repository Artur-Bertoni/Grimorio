import { api } from '@/shared/lib/api'
import { num, type Elemento, type Mapa } from './map-geometry'
import {
  MP,
  agendaRecarga,
  aplicaEstado,
  carregaLista,
  cid,
  deslizaMudados,
  desenha,
  el,
  gm,
  guarda,
  levaCameras,
  lojaMapa,
  marcaAtivo,
  podaSel,
  recarrega,
  repinta,
  rota,
  sincroniza,
  trocaNaLista,
  zeraTudo,
  type RespostaEstado,
} from './map-state'
import { avisaTurno } from '@/immersion/moment-effects'
import { som } from '@/motion/sounds'

const POLL_MS = 3000

type Evento = Record<string, unknown> & { tipo?: string }

/* ---------- TEMPO REAL ---------- */

let fonte: EventSource | null = null
let fonteT = 0
let poll = 0
let voltas = 0

function eventoDoMapa(d: Evento): boolean {
  return Number(d.mapa) === MP.id
}

function avancaSeq(d: Evento): void {
  MP.seq = Math.max(MP.seq, num(d.seq, 0))
}

function somDaPorta(antes: Elemento, depois: Elemento): void {
  const porta = depois.tipo === 'PAREDE' && depois.dados.kind === 'porta'
  if (porta && !!antes.dados.aberta !== !!depois.dados.aberta && Date.now() - MP.portaSom > 1500) som('porta')
}

const EVENTOS: Record<string, (d: Evento) => void> = {
  ola: () => {
    void sincroniza()
  },
  ativo: (d) => {
    marcaAtivo(d.ativo)
  },
  lista: () => {
    if (gm()) void sincroniza()
  },
  mapa: (d) => {
    const m = d.mapa as Mapa | undefined
    trocaNaLista(m)
    if (m?.id !== MP.id) return
    if (!gm()) {
      agendaRecarga()
      return
    }
    MP.mapa = m
    avancaSeq(d)
    repinta()
  },
  vista: (d) => {
    if (eventoDoMapa(d)) agendaRecarga()
  },
  elemento: (d) => {
    if (!eventoDoMapa(d)) return
    avancaSeq(d)
    const novo = d.el as Elemento
    if (MP.arrastando?.includes(novo.id)) return
    const antes = el(novo.id)
    if (antes) {
      deslizaMudados([antes], [novo], d.via)
      somDaPorta(antes, novo)
    }
    guarda(novo)
    repinta()
  },
  ping: (d) => {
    if (!eventoDoMapa(d)) return
    MP.pings.push({
      x: num(d.x, 0),
      y: num(d.y, 0),
      quem: !d.meu && typeof d.quem === 'string' ? d.quem : '',
      t: Date.now(),
    })
    som('ping')
    desenha()
  },
  leva: (d) => {
    if (gm() || (MP.id !== null && !eventoDoMapa(d))) return
    levaCameras({ x: num(d.x, 0), y: num(d.y, 0), z: num(d.z, 1) }, num(d.mapa, 0))
  },
  ordem: (d) => {
    if (!eventoDoMapa(d)) return
    avancaSeq(d)
    void recarrega()
  },
  turno: (d) => {
    if (d.novo) avisaTurno(num(d.rodada, 0))
    if (d.mapa != null && eventoDoMapa(d) && (d.novo || num(d.seq, 0) > MP.seq)) recarregaTurno()
  },
  some: (d) => {
    if (!eventoDoMapa(d)) return
    avancaSeq(d)
    MP.els = MP.els.filter((e) => e.id !== Number(d.id))
    podaSel()
    repinta()
  },
}

function evento(d: Evento): void {
  const f = EVENTOS[String(d.tipo)]
  if (f) f(d)
}

function recarregaTurno(): void {
  if (!MP.id) return
  if (MP.arrastando) {
    setTimeout(recarregaTurno, 400)
    return
  }
  void recarrega()
}

function pergunta(): void {
  if (document.hidden || MP.cid !== cid()) return
  if (!MP.id) {
    carregaLista()
      .then(() => {
        if (MP.lista.length) void sincroniza()
      })
      .catch(() => undefined)
    return
  }
  const id = MP.id
  api<RespostaEstado>(rota('/' + id + '?desde=' + MP.seq))
    .then((r) => {
      if (id !== MP.id || MP.arrastando) return
      aplicaEstado(r)
    })
    .catch((e: unknown) => {
      if ((e as { status?: number })?.status === 404) {
        MP.id = null
        void sincroniza()
      }
    })
}

function caiParaPolling(): void {
  fonte?.close()
  fonte = null
  clearTimeout(fonteT)
  if (!poll) poll = window.setInterval(pergunta, POLL_MS)
  lojaMapa.set({ modo: 'polling' })
}

function desliga(): void {
  fonte?.close()
  fonte = null
  clearTimeout(fonteT)
  if (poll) clearInterval(poll)
  poll = 0
  lojaMapa.set({ modo: '' })
}

let usos = 0

export function usaConexao(c: number): () => void {
  usos += 1
  liga(c)
  let solto = false
  return () => {
    if (solto) return
    solto = true
    usos -= 1
    if (usos === 0) desliga()
  }
}

function liga(c: number): void {
  if (MP.cid !== c) {
    desliga()
    zeraTudo()
    MP.cid = c
  }
  if (fonte || poll) return
  if (typeof EventSource === 'undefined') {
    caiParaPolling()
    if (!MP.carregado) void sincroniza()
    return
  }
  const es = new EventSource(rota('/eventos'))
  let ouviu = false
  fonte = es
  voltas = 0
  fonteT = window.setTimeout(() => {
    if (!ouviu && fonte === es) caiParaPolling()
  }, 8000)
  es.addEventListener('mapa', (ev) => {
    ouviu = true
    voltas = 0
    if (lojaMapa.get().modo !== 'sse') lojaMapa.set({ modo: 'sse' })
    let d: Evento | null
    try {
      d = JSON.parse((ev as MessageEvent<string>).data) as Evento
    } catch {
      d = null
    }
    if (d) evento(d)
  })
  es.onerror = () => {
    if (fonte !== es) return
    voltas += 1
    if (es.readyState === EventSource.CLOSED || voltas >= 4) caiParaPolling()
  }
}
