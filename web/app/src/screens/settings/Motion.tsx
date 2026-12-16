import { useRef, useState, type CSSProperties } from 'react'
import { montar } from '../../app/stage'
import { gravarLocal, lerLocal } from '../../core/store'
import { escolherNivel, nivelEscolhido, useNivel, type Nivel } from '../../motion/level'
import { som, somLigado } from '../../motion/sounds'
import { vibra, VIBRA } from '../../motion/vibration'

const NIVEIS: { id: Nivel; rotulo: string; texto: string }[] = [
  { id: 'completo', rotulo: 'Completo', texto: 'Telas e blocos entram pelos lados e se montam.' },
  { id: 'suave', rotulo: 'Suave', texto: 'Só esmaece, sem deslocar nada.' },
  { id: 'desligado', rotulo: 'Desligado', texto: 'Nada se move.' },
]

function volumeGuardado(): number {
  const v = Number.parseFloat(lerLocal('grim_somvol'))
  return Math.round((Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5) * 100)
}

export function Movimento() {
  const nivel = useNivel()
  const [escolhido, setEscolhido] = useState(nivelEscolhido)
  const [somOn, setSomOn] = useState(somLigado)
  const [volume, setVolume] = useState(volumeGuardado)
  const demo = useRef<HTMLDivElement>(null)

  function escolhe(n: Nivel | null): void {
    escolherNivel(n)
    setEscolhido(nivelEscolhido())
    const alvo = demo.current
    if (alvo) requestAnimationFrame(() => montar(alvo, { tipo: 'lado', sinal: 1 }))
    vibra(VIBRA.toque)
  }

  function ligaSom(on: boolean): void {
    gravarLocal('grim_som', on ? '1' : '0')
    setSomOn(on)
    if (on) som('max')
  }

  const atual = NIVEIS.find((x) => x.id === nivel)

  return (
    <>
      <div className="fld" data-monta>
        <span className="flb">Movimento</span>
        <div className="fchips m0">
          {NIVEIS.map((x) => (
            <button key={x.id} type="button" className="fchip" data-nivel={x.id} aria-pressed={nivel === x.id} onClick={() => escolhe(x.id)}>{x.rotulo}</button>
          ))}
        </div>
        <p className="sm muted">
          {atual?.texto} {escolhido === null}
        </p>
        <div className="nivel-demo" ref={demo} aria-hidden="true">
          <i data-monta /><i data-monta /><i data-monta />
        </div>
        {escolhido !== null && (
          <div className="addrow mt-2">
            <button type="button" className="btn fant m" onClick={() => escolhe(null)}>Recomendado</button>
          </div>
        )}
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Sons</span>
        <div className="fchips m0">
          <button type="button" className="fchip" aria-pressed={!somOn} onClick={() => ligaSom(false)}>Desligados</button>
          <button type="button" className="fchip" aria-pressed={somOn} onClick={() => ligaSom(true)}>Ligados</button>
        </div>
        <div className="volrow mt-2">
          <span>Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            aria-label="Volume dos sons"
            style={{ '--pct': volume + '%' } as CSSProperties}
            onChange={(e) => { const v = Number(e.target.value); setVolume(v); gravarLocal('grim_somvol', String(v / 100)) }}
            onPointerUp={() => som('cai')}
            onKeyUp={() => som('cai')}
          />
        </div>
        <p className="sm muted">Dados, páginas, janelas e revelações. Vale para este aparelho.</p>
      </div>
    </>
  )
}
