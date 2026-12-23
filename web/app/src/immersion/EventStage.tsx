import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import type { PontoDeSaida } from './types'
import { emCampoDeTexto } from '@/shared/layers/focus'
import { manifestoAgora } from './registry'
import { rodaCena, tiraCena, tiraFaixa, usePalco, type CenaViva, type FaixaViva } from './reactions'
import { revelaTexto } from './text-reveal'

const SAI_DO_DADO = 'cubic-bezier(.2,.9,.25,1.12)'

function saiDoDado(el: HTMLElement | null, de: PontoDeSaida | undefined, centro: boolean): void {
  if (!el || !de) return
  if (centro) {
    const dx = Math.round(de.x - innerWidth / 2) + 'px'
    const dy = Math.round(de.y - innerHeight / 2) + 'px'
    el.animate(
      [
        { translate: dx + ' ' + dy, scale: 0.08 },
        { translate: '0 0', scale: 1 },
      ],
      {
        duration: 620,
        easing: SAI_DO_DADO,
      },
    )
    return
  }
  el.style.transformOrigin = Math.round(de.x) + 'px ' + Math.round(de.y) + 'px'
  el.animate(
    [
      { scale: 0.04, opacity: 0 },
      { scale: 1, opacity: 1 },
    ],
    { duration: 560, easing: SAI_DO_DADO },
  )
}

function Faixa({ f }: Readonly<{ f: FaixaViva }>) {
  const tit = useRef<HTMLElement>(null)
  const raiz = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = tit.current
    if (el && !f.classe?.includes('breve')) void revelaTexto(el, manifestoAgora().revela, f.solene ? 1600 : 800)
    saiDoDado(raiz.current, f.de, true)
  }, [f])
  const classes = ['evfaixa', f.classe ?? '', f.solene ? 'solene' : '', f.de ? 'dodado' : ''].filter(Boolean).join(' ')
  return (
    <div
      ref={raiz}
      className={classes}
      data-evento={f.evento}
      style={{ '--evms': (f.ms ?? 2000) + 'ms' } as CSSProperties}
    >
      <div className="evcorpo">
        {f.sub ? <span className="evsub">{f.sub}</span> : null}
        <b className="evtit" ref={tit}>
          {f.titulo}
        </b>
        <i className="evorn" />
      </div>
      <button type="button" className="evx" tabIndex={-1} aria-hidden="true" onClick={() => tiraFaixa(f.id)} />
    </div>
  )
}

let pulaCena: (() => void) | null = null

function pular(): void {
  try {
    pulaCena?.()
  } finally {
    pulaCena = null
    tiraCena()
  }
}

function Cena({ c }: Readonly<{ c: CenaViva }>) {
  const palco = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = palco.current
    if (!el) return
    saiDoDado(el, c.de, false)
    const cena = rodaCena(el, c)
    if (!cena) {
      tiraCena()
      return
    }
    pulaCena = cena.pula
    let vivo = true
    const limite = setTimeout(() => {
      if (vivo) tiraCena()
    }, 9000)
    cena.fim
      .catch(() => undefined)
      .finally(() => {
        if (vivo) tiraCena()
      })
    return () => {
      vivo = false
      pulaCena = null
      clearTimeout(limite)
    }
  }, [c])

  return (
    <div // NOSONAR
      ref={palco}
      className="evcena"
      data-evento={c.evento}
      onClick={pular}
    />
  )
}

export function PalcoDeEventos() {
  const { faixas, cena } = usePalco((e) => e)

  useEffect(() => {
    if (!faixas.length && !cena) return
    const tecla = (e: KeyboardEvent) => {
      const espaco = e.key === ' ' && !emCampoDeTexto(e.target) && !(e.target instanceof HTMLButtonElement)
      if (e.key !== 'Escape' && !espaco) return
      if (cena) {
        e.preventDefault()
        e.stopPropagation()
        pular()
        return
      }
      const ultima = faixas.at(-1)
      if (ultima && e.key === 'Escape' && !document.querySelector('#layer .ov')) tiraFaixa(ultima.id)
      if (ultima && espaco) {
        e.preventDefault()
        tiraFaixa(ultima.id)
      }
    }
    document.addEventListener('keydown', tecla, true)
    return () => document.removeEventListener('keydown', tecla, true)
  }, [faixas, cena])

  return (
    <div className="palco" aria-hidden="true">
      {faixas.map((f) => (
        <Faixa key={f.id} f={f} />
      ))}
      {cena && <Cena key={cena.id} c={cena} />}
    </div>
  )
}
