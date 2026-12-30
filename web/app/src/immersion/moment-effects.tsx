import { t as traduz } from '@/shared/i18n/i18n'
import { emite } from './bus'
import { murmura } from './murmur'
import { manifestoAgora } from './registry'
import { revelaTexto } from './text-reveal'
import type { PontoDeSaida } from './types'
import { useEffect, useRef, type CSSProperties } from 'react'
import { D20 } from '@/shared/ui/icons'
import type { Rolagem } from '@/features/dice/dice'
import { IMG } from '@/shared/lib/media'
import { lojaApp, useApp, vocabAgora } from '@/shared/state/state'
import { criaLoja, gravarLocal, lerLocal, useLoja } from '@/shared/state/store'
import { nivelAgora } from '@/motion/level'
import { som } from '@/motion/sounds'
import { vibra, VIBRA } from '@/motion/vibration'
import { CartaoTema } from './theme-card'
import { segueMesa, temaAtivo, temaDaCampanha } from '@/theme/apply'
import { gravaPreferencia } from '@/theme/preference'
import { ESTILOS, TEMAS } from '@/theme/themes'
import { lojaTour } from '@/tour/state'
import { aviso } from '@/shared/layers/layers'

type Critico = { id: number; tipo: 'max' | 'min'; de?: PontoDeSaida }
type Revelacao = { id: number; tp: string; nome: string; img: string; desc: string }
type Estado = { critico: Critico | null; pedido: Rolagem | null; revela: Revelacao[]; sugere: string }

const lojaMomentos = criaLoja<Estado>({ critico: null, pedido: null, revela: [], sugere: '' })

let seq = 0
let avisouTurno = 0
let rolarPedido: (r: Rolagem) => void = () => undefined

/* ---------- CRITICO NA TELA TODA ---------- */

export function telaCritica(extremo: number, minha: boolean, de?: PontoDeSaida): void {
  if (!extremo) return
  murmura(extremo > 0 ? 'critico' : 'falha')
  if (minha) vibra(extremo > 0 ? VIBRA.critico : VIBRA.falha)
  const nivel = nivelAgora()
  if (nivel === 'desligado') return
  const id = ++seq
  lojaMomentos.set({ critico: { id, tipo: extremo > 0 ? 'max' : 'min', de } })
  setTimeout(() => {
    if (lojaMomentos.get().critico?.id === id) lojaMomentos.set({ critico: null })
  }, 1500)
  if (!minha || extremo > 0 || nivel !== 'completo') return
  document.body.classList.add('treme')
  setTimeout(() => document.body.classList.remove('treme'), 500)
}

export function efeitoDaRolagem(r: Rolagem, de?: PontoDeSaida | null): void {
  const d = {
    valor: r.valor,
    dado: r.formula,
    quem: r.autor,
    minha: true,
    ...(de ? { x: de.x, y: de.y, doDado: true } : {}),
  }
  if (r.extremo > 0) emite('dado:critico', d)
  else if (r.extremo < 0) emite('dado:falha', d)
  else emite('dado:rolou', d)
  if (r.extremo) telaCritica(r.extremo, true, de ?? undefined)
  else vibra(VIBRA.dado)
}

/* ---------- PEDIDO DE TESTE ---------- */

export function avisaPedido(r: Rolagem, rolar: (r: Rolagem) => void): void {
  rolarPedido = rolar
  lojaMomentos.set({ pedido: r })
  som('pedido')
  vibra(VIBRA.pedido)
  setTimeout(() => {
    if (lojaMomentos.get().pedido?.id === r.id) lojaMomentos.set({ pedido: null })
  }, 90000)
}

function CartaoPedido({ r }: Readonly<{ r: Rolagem }>) {
  const fecha = () => lojaMomentos.set({ pedido: null })
  return (
    <div className="pedido" aria-live="polite">
      <D20 />
      <div>
        <span>{traduz('{{autor}} pede um teste', { autor: r.autor })}</span>
        <b>{r.rotulo || r.formula}</b>
        {r.rotulo && <i>{r.formula}</i>}
      </div>
      <button
        type="button"
        className="btn"
        data-p="rolar"
        onClick={() => {
          fecha()
          rolarPedido(r)
        }}
      >
        {traduz('Rolar')}
      </button>
      <button type="button" className="x" data-p="x" aria-label={traduz('Agora não')} onClick={fecha}>
        ✕
      </button>
    </div>
  )
}

/* ---------- ABERTURA DE CAPITULO ---------- */

export function abreCapitulo(cid: number, s: { id: string; numero?: unknown; titulo: string }): void {
  if (nivelAgora() === 'desligado') return
  const k = 'grim_cap_' + cid + '_' + s.id
  const hoje = new Date().toDateString()
  if (lerLocal(k) === hoje) return
  gravarLocal(k, hoje)
  const numero = typeof s.numero === 'number' || typeof s.numero === 'string' ? String(s.numero) : ''
  emite('sessao:inicio', { numero: vocabAgora().Vm('sessao') + ' ' + numero, titulo: s.titulo, minha: true })
}

/* ---------- TURNO ---------- */

export function avisaTurno(rodada: number): void {
  const agora = Date.now()
  if (agora - avisouTurno < 4000) return
  avisouTurno = agora
  const { Vm, vmin } = vocabAgora()
  aviso(
    rodada > 0
      ? traduz('{{turno}} {{rodada}} começou', { turno: Vm('turno'), rodada })
      : traduz('Novo {{turno}} começou', { turno: vmin('turno') }),
    'ok',
  )
  emite('turno', { valor: rodada })
}

/* ---------- REVELACAO PARA OS JOGADORES ---------- */

type ItemMesa = { id?: string; nome?: string; titulo?: string; img?: string; desc?: string }

const GRUPOS_REVELADOS = [
  ['ev', 'evidencia'],
  ['npcs', 'npc'],
  ['locais', 'local'],
] as const

function lista(m: Record<string, unknown>, k: string): ItemMesa[] {
  const v = m[k]
  return Array.isArray(v) ? (v as ItemMesa[]) : []
}

function idsDaMesa(m: Record<string, unknown>): Set<string> {
  const ids = new Set<string>()
  GRUPOS_REVELADOS.forEach(([k]) => lista(m, k).forEach((x) => ids.add(k + ':' + (x.id ?? x.nome ?? ''))))
  return ids
}

function revelados(m: Record<string, unknown>, antes: Set<string>): Revelacao[] {
  const { V } = vocabAgora()
  const fila: Revelacao[] = []
  GRUPOS_REVELADOS.forEach(([k, voc]) =>
    lista(m, k).forEach((x) => {
      if (antes.has(k + ':' + (x.id ?? x.nome ?? ''))) return
      fila.push({
        id: ++seq,
        tp: V(voc),
        nome: x.nome ?? x.titulo ?? '',
        img: x.img ?? '',
        desc: String(x.desc ?? '').slice(0, 260),
      })
    }),
  )
  return fila.slice(0, 6)
}

function proximaCarta(): void {
  lojaMomentos.set((e) => ({ revela: e.revela.slice(1) }))
}

function CartaRevelacao({ x }: Readonly<{ x: Revelacao }>) {
  const { vmin } = vocabAgora()
  const nome = useRef<HTMLElement>(null)
  useEffect(() => {
    emite('revela', { titulo: x.nome, texto: x.tp })
    if (nome.current) void revelaTexto(nome.current, manifestoAgora().revela, 900)
    const t = setTimeout(proximaCarta, 5500)
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') proximaCarta()
    }
    document.addEventListener('keydown', tecla)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', tecla)
    }
  }, [])
  return (
    <div // NOSONAR
      className="revela"
      aria-live="polite"
      onClick={proximaCarta}
    >
      <div className="rvcarta">
        <div className="rvverso">
          <D20 />
        </div>
        <div className="rvfrente">
          {x.img ? (
            <img src={IMG(x.img)} alt="" />
          ) : (
            <div className="rvsem">
              <D20 />
            </div>
          )}
          <span>{traduz('{{tp}} · agora na {{mesa}}', { tp: x.tp, mesa: vmin('mesa') })}</span>
          <b ref={nome}>{x.nome}</b>
          {x.desc && <p>{x.desc}</p>}
        </div>
      </div>
    </div>
  )
}

/* ---------- TEMA SUGERIDO PELO MESTRE ---------- */

function sugereTema(cid: number, tema: string): void {
  if (!TEMAS[tema]) return
  const k = 'grim_tema_visto_c' + cid
  const visto = lerLocal(k)
  gravarLocal(k, tema)
  if (visto === tema || segueMesa() || temaDaCampanha(cid)) return
  lojaMomentos.set({ sugere: tema })
}

function SugereTema({ tema }: Readonly<{ tema: string }>) {
  const cid = useApp((e) => e.cid)
  const { vmin } = vocabAgora()
  const igual = temaAtivo(cid, tema) === tema
  const t = TEMAS[tema]
  const fecha = () => lojaMomentos.set({ sugere: '' })
  const guia = useLoja(lojaTour, (e) => !!e.atual)

  useEffect(() => {
    if (guia) return
    const id = setTimeout(
      () => {
        if (lojaMomentos.get().sugere === tema) lojaMomentos.set({ sugere: '' })
      },
      igual ? 9000 : 30000,
    )
    return () => clearTimeout(id)
  }, [tema, igual, guia])

  function usa(): void {
    if (cid !== null) gravaPreferencia('grim_tema_c' + cid, tema)
    fecha()
    aviso(
      traduz('Tema do {{mestre}} aplicado nesta {{campanha}}', { mestre: vmin('mestre'), campanha: vmin('campanha') }),
      'ok',
    )
  }

  if (!t || guia) return null
  return (
    <div className="sugtema" aria-live="polite">
      <div className="sugprev">
        <CartaoTema k={tema} ativo={false} estatico etiquetas={{ escolhido: false, sugerido: false, seu: false }} />
      </div>
      <div className="sugtxt">
        <span>{traduz('Tema sugerido pelo {{mestre}}', { mestre: vmin('mestre') })}</span>
        <b>
          {t.nome} · {ESTILOS[t.estilo]?.nome ?? ''}
        </b>
        {igual ? (
          <>
            <p>{traduz('Dá para trocar em Configurações › Aparência.')}</p>
            <div className="addrow">
              <button type="button" className="btn" data-s="ok" onClick={fecha}>
                {traduz('Entendi')}
              </button>
            </div>
          </>
        ) : (
          <>
            <p>
              {traduz('Você está com outro tema. Quer usar o sugerido nesta {{campanha}}?', {
                campanha: vmin('campanha'),
              })}
            </p>
            <div className="addrow">
              <button type="button" className="btn" data-s="usar" onClick={usa}>
                {traduz('Usar nesta {{campanha}}', { campanha: vmin('campanha') })}
              </button>
              <button type="button" className="btn sec" data-s="ok" onClick={fecha}>
                {traduz('Manter o meu')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- O QUE MUDA NA MESA ---------- */

type Retrato = { cid: number; ids: Set<string>; vez: string; rodada: number }

function retrato(cid: number, m: Record<string, unknown>): Retrato {
  const ini = m.ini && typeof m.ini === 'object' ? (m.ini as { vez?: unknown; rodada?: unknown }) : null
  const rodada = Number(ini?.rodada) || 0
  return { cid, ids: idsDaMesa(m), vez: ini ? (Number(ini.vez) || 0) + '/' + rodada : '', rodada }
}

function useObservaMesa(): void {
  const cid = useApp((e) => e.cid)
  const mesa = useApp((e) => e.mesaBruta)
  const antes = useRef<Retrato | null>(null)

  useEffect(() => {
    if (cid === null || !mesa) {
      antes.current = null
      return
    }
    const agora = retrato(cid, mesa)
    const a = antes.current
    antes.current = agora
    if (lojaApp.get().papel !== 'JOGADOR') return
    if (typeof mesa.tema === 'string' && mesa.tema) sugereTema(cid, mesa.tema)
    if (a?.cid !== cid) return
    const fila = revelados(mesa, a.ids)
    if (fila.length) lojaMomentos.set((e) => ({ revela: [...e.revela, ...fila] }))
    if (agora.vez && agora.vez !== a.vez) som('vez')
    if (agora.rodada && a.rodada && agora.rodada !== a.rodada) avisaTurno(agora.rodada)
  }, [cid, mesa])

  useEffect(() => {
    lojaMomentos.set({ pedido: null, revela: [], sugere: '' })
  }, [cid])
}

/* ---------- MOSTRAS ---------- */

export function mostraRevelacao(r: Omit<Revelacao, 'id'>): void {
  lojaMomentos.set((e) => ({ revela: [...e.revela, { ...r, id: ++seq }] }))
}

export function mostraSugestaoDeTema(tema: string): void {
  if (TEMAS[tema]) lojaMomentos.set({ sugere: tema })
}

export function Momentos() {
  useObservaMesa()
  const { critico, pedido, revela, sugere } = useLoja(lojaMomentos, (e) => e)
  const carta = revela[0]
  return (
    <>
      {critico && (
        <div
          key={critico.id}
          className={'critfx ' + critico.tipo + (critico.de ? ' dodado' : '')}
          aria-hidden="true"
          style={
            critico.de
              ? ({ '--cx': Math.round(critico.de.x) + 'px', '--cy': Math.round(critico.de.y) + 'px' } as CSSProperties)
              : undefined
          }
        >
          <i />
          <i />
        </div>
      )}
      {pedido && <CartaoPedido key={pedido.id} r={pedido} />}
      {carta && <CartaRevelacao key={carta.id} x={carta} />}
      {sugere && <SugereTema key={sugere} tema={sugere} />}
    </>
  )
}
