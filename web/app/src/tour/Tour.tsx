import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRota } from '@/shared/navigation/navigation'
import { formatarRota } from '@/shared/navigation/routes'
import { Logo } from '@/shared/ui/Logo'
import { useGuia } from '@/shared/state/guide'
import { lojaApp, useApp } from '@/shared/state/state'
import { useLoja } from '@/shared/state/store'
import { edicaoAberta } from '@/shared/edit/inline'
import { focar, focaveis } from '@/shared/layers/focus'
import { lojaCamadas } from '@/shared/layers/layers'
import { abrePrologo, prologoVisto } from '@/immersion/prologue'
import { som, somLigado } from '@/motion/sounds'
import { abrirGuia, guiaInicial, guiaVisto } from './guides'
import { musicaGrava, musicaQuer } from './music'
import { fecharTour, lojaTour, quadroMostra, type Passo, type TourAberto } from './state'

/* ---------- O CARTAO ---------- */

const NOTA = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 12.5V3.2l7-1.4v9" />
    <circle cx="4.2" cy="12.6" r="1.9" />
    <circle cx="11.2" cy="10.9" r="1.9" />
  </svg>
)

function alvoDe(p: Passo | undefined): HTMLElement | null {
  if (!p?.a) return null
  for (const e of document.querySelectorAll<HTMLElement>(p.a)) {
    const r = e.getBoundingClientRect()
    if (r.width || r.height) return e
  }
  return null
}

function Pontos({ total, atual }: Readonly<{ total: number; atual: number }>) {
  return (
    <div className="tourdots" aria-hidden="true">
      {Array.from({ length: total }, (_, k) => {
        let c: string | undefined
        if (k === atual) c = 'on'
        else if (k < atual) c = 'ja'
        return <i key={'p' + String(k)} className={c} />
      })}
    </div>
  )
}

function Cartao({ t }: Readonly<{ t: TourAberto }>) {
  const [i, setI] = useState(0)
  const [musica, setMusica] = useState(musicaQuer)
  const raiz = useRef<HTMLDivElement>(null)
  const foco = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const vai = useRef<HTMLButtonElement>(null)
  const passo = t.passos[i]
  const ultimo = i === t.passos.length - 1

  function posiciona(): void {
    const d = raiz.current
    const f = foco.current
    const c = card.current
    if (!d || !f || !c) return
    const e = alvoDe(t.passos[i])
    if (!e) {
      d.classList.add('centro')
      return
    }
    d.classList.remove('centro')
    const r = e.getBoundingClientRect()
    const W = innerWidth
    const H = innerHeight
    const m = 6
    const fx = Math.max(4, r.left - m)
    const fy = Math.max(4, r.top - m)
    const fw = Math.min(W - fx - 4, r.width + 2 * m)
    const fh = Math.min(H - fy - 4, r.height + 2 * m)
    Object.assign(f.style, { left: fx + 'px', top: fy + 'px', width: fw + 'px', height: fh + 'px' })
    const cw = c.offsetWidth
    const ch = c.offsetHeight
    const g = 14
    let top = Math.max(8, H - ch - 8)
    if (fy + fh + g + ch <= H - 8) top = fy + fh + g
    else if (fy - g - ch >= 8) top = fy - g - ch
    c.style.left = Math.min(Math.max(8, fx + fw / 2 - cw / 2), W - cw - 8) + 'px'
    c.style.top = top + 'px'
  }
  const posicionaRef = useRef(posiciona)
  posicionaRef.current = posiciona

  useLayoutEffect(() => {
    const d = raiz.current
    const c = card.current
    if (!d || !c || !passo) return
    d.dataset.falta = '…'
    c.classList.remove('entra')
    c.getBoundingClientRect()
    c.classList.add('entra')
    try {
      passo.ir?.()
    } catch {
      d.dataset.falta = ''
    }
    som('abre')
    focar(vai.current)
    let vivo = true
    const t0 = performance.now()
    const limite = passo.ir ? 1600 : 200
    const procura = () => {
      if (!vivo) return
      const e = alvoDe(passo)
      if (!e && passo.a && performance.now() - t0 < limite) {
        requestAnimationFrame(procura)
        return
      }
      if (e && !quadroMostra(e)) {
        const r = e.getBoundingClientRect()
        if (r.top < 60 || r.bottom > innerHeight - 20) e.scrollIntoView({ block: 'center' })
      }
      posicionaRef.current()
      d.dataset.falta = passo.a && !e && !passo.opc ? passo.a : ''
    }
    const espera = globalThis.setTimeout(() => requestAnimationFrame(procura), passo.ir ? 160 : 20)
    return () => {
      vivo = false
      clearTimeout(espera)
    }
  }, [passo])

  useEffect(() => {
    const rz = () => posicionaRef.current()
    addEventListener('resize', rz)
    addEventListener('scroll', rz, true)
    return () => {
      removeEventListener('resize', rz)
      removeEventListener('scroll', rz, true)
    }
  }, [])

  function anda(n: number): void {
    if (n < 0 && i > 0) setI(i - 1)
    else if (n > 0) {
      if (ultimo) fecharTour()
      else setI(i + 1)
    }
  }
  const andaRef = useRef(anda)
  andaRef.current = anda

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const c = card.current
      if (!c) return
      if (e.key === 'Tab') {
        const fs = focaveis(c)
        const p = fs.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && p <= 0) {
          e.preventDefault()
          focar(fs.at(-1))
        } else if (!e.shiftKey && p === fs.length - 1) {
          e.preventDefault()
          focar(fs[0])
        }
        return
      }
      if (e.key === 'Enter' || e.key === ' ') return
      e.stopPropagation()
      if (e.key === 'Escape') {
        e.preventDefault()
        fecharTour()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        andaRef.current(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        andaRef.current(-1)
      }
    }
    document.addEventListener('keydown', k, true)
    return () => document.removeEventListener('keydown', k, true)
  }, [])

  function trocaMusica(): void {
    const on = !musicaQuer()
    musicaGrava(on)
    setMusica(on)
  }

  if (!passo) return null
  return (
    <div // NOSONAR
      ref={raiz}
      className="tour centro"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tourTit"
      aria-describedby="tourTx"
    >
      <div ref={foco} className="tourfoco" />
      <div ref={card} className={'tourcard' + (passo.logo ? ' comlogo' : '')}>
        <div className="tourlogo">
          <Logo />
        </div>
        <div className="tourtop">
          <span className="tourn" aria-live="polite">
            {traduz('{{nome}} · {{n}} de {{total}}', { nome: t.nome, n: i + 1, total: t.passos.length })}
          </span>
          <span className="tourtopd">
            <button
              type="button"
              className={'ibtn ico tourmus' + (musica ? ' on' : '')}
              data-t="musica"
              aria-pressed={musica}
              title={traduz('Música de fundo')}
              aria-label={traduz('Música de fundo')}
              hidden={!somLigado()}
              onClick={trocaMusica}
            >
              {NOTA}
            </button>
            <button type="button" className="tbtn" data-t="pula" onClick={() => fecharTour()}>
              {traduz('Pular o tour')}
            </button>
          </span>
        </div>
        <h2 className="tourtit" id="tourTit">
          {passo.t}
        </h2>
        <p id="tourTx">{passo.x}</p>
        <Pontos total={t.passos.length} atual={i} />
        <div className="tourft">
          <button type="button" className="btn sec m" data-t="volta" disabled={i === 0} onClick={() => anda(-1)}>
            {traduz('‹ Voltar')}
          </button>
          <button ref={vai} type="button" className="btn m" data-t="vai" onClick={() => anda(1)}>
            {ultimo ? traduz('Concluir') : traduz('Próximo ›')}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- ABRIR SOZINHO ---------- */

function useGuiaInicialSozinho(): void {
  const rota = useRota()
  const papel = useApp((e) => e.papel)
  const cid = useApp((e) => e.cid)
  const eu = useApp((e) => e.eu?.id ?? null)
  const pronto = useGuia((e) => e.cid === cid && !!e.guia)
  const chave = formatarRota(rota)

  useEffect(() => {
    if (cid === null || !papel || eu === null || (papel === 'MESTRE' && !pronto)) return
    const t = globalThis.setTimeout(() => {
      const st = lojaTour.get()
      if (st.atual || Date.now() < st.pausaAte || lojaCamadas.get().lista.length || edicaoAberta()) return
      const ini = guiaInicial(papel)
      if (!prologoVisto()) {
        void abrePrologo().then(() => {
          if (!guiaVisto(ini) && lojaApp.get().cid === cid) void abrirGuia(ini)
        })
        return
      }
      if (!guiaVisto(ini)) void abrirGuia(ini)
    }, 700)
    return () => clearTimeout(t)
  }, [chave, papel, cid, eu, pronto])
}

function usePrologoNaLista(): void {
  const rota = useRota()
  const eu = useApp((e) => e.eu?.id ?? null)
  const fase = useApp((e) => e.fase)
  useEffect(() => {
    if (rota.tela !== 'campanhas' || eu === null || fase !== 'pronto') return
    const t = globalThis.setTimeout(() => {
      if (prologoVisto() || lojaTour.get().atual || lojaCamadas.get().lista.length) return
      void abrePrologo()
    }, 900)
    return () => clearTimeout(t)
  }, [rota.tela, eu, fase])
}

export function Guias() {
  useGuiaInicialSozinho()
  usePrologoNaLista()
  const t = useLoja(lojaTour, (e) => e.atual)
  if (!t) return null
  return createPortal(<Cartao key={t.seq} t={t} />, document.body)
}
