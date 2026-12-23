import { useRef, useState, type CSSProperties } from 'react'
import { montar } from '@/shared/ui/stage'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { emite } from '@/immersion/bus'
import { mudaPref, ROTULOS, usePrefs, type Chave } from '@/immersion/prefs'
import type { Intensidade } from '@/immersion/types'
import { escolherIntensidade, intensidadeEscolhida, useIntensidade } from '@/motion/level'
import { som, somLigado } from '@/motion/sounds'
import { vibra, VIBRA } from '@/motion/vibration'

export const INTENSIDADES: { id: Intensidade; rotulo: string; texto: string }[] = [
  { id: 'epico', rotulo: 'Épico', texto: 'O mundo inteiro se mexe: ambiente denso, cenas completas e tremor.' },
  { id: 'equilibrado', rotulo: 'Equilibrado', texto: 'Ambiente vivo, transições do tema e cenas curtas.' },
  { id: 'minimo', rotulo: 'Mínimo', texto: 'Só esmaece, rápido e limpo. Sem ambiente.' },
  { id: 'desligado', rotulo: 'Desligado', texto: 'Nada se move.' },
]

const CHAVES: Chave[] = ['particulas', 'cursor', 'tremor', 'flashes', 'cinemas', 'dados']

function volumeGuardado(): number {
  const v = Number.parseFloat(lerLocal('grim_somvol'))
  return Math.round((Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5) * 100)
}

export function Movimento() {
  const atual = useIntensidade()
  const prefs = usePrefs()
  const [escolhido, setEscolhido] = useState(intensidadeEscolhida)
  const [somOn, setSomOn] = useState(somLigado)
  const [volume, setVolume] = useState(volumeGuardado)
  const demo = useRef<HTMLDivElement>(null)

  function escolhe(i: Intensidade | null): void {
    escolherIntensidade(i)
    setEscolhido(intensidadeEscolhida())
    const alvo = demo.current
    if (alvo) requestAnimationFrame(() => montar(alvo, { tipo: 'lado', sinal: 1 }))
    vibra(VIBRA.toque)
  }

  function ligaSom(on: boolean): void {
    gravarLocal('grim_som', on ? '1' : '0')
    setSomOn(on)
    if (on) som('max')
  }

  const texto = INTENSIDADES.find((x) => x.id === atual)?.texto

  return (
    <>
      <div className="fld" data-monta>
        <span className="flb">Intensidade</span>
        <div className="fchips m0">
          {INTENSIDADES.map((x) => (
            <button
              key={x.id}
              type="button"
              className="fchip"
              data-nivel={x.id}
              aria-pressed={atual === x.id}
              onClick={() => escolhe(x.id)}
            >
              {x.rotulo}
            </button>
          ))}
        </div>
        <p className="sm muted">{texto}</p>
        <div className="nivel-demo" ref={demo} aria-hidden="true">
          <i data-monta />
          <i data-monta />
          <i data-monta />
        </div>
        {escolhido !== null && (
          <div className="addrow mt-2">
            <button type="button" className="btn fant m" onClick={() => escolhe(null)}>
              Recomendado
            </button>
          </div>
        )}
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Efeitos</span>
        <div className="imxlista">
          {CHAVES.map((k) => (
            <label key={k} className="imxlinha">
              <span>{ROTULOS[k]}</span>
              <span className="sw">
                <input
                  type="checkbox"
                  role="switch"
                  data-imx={k}
                  checked={prefs[k]}
                  onChange={(e) => mudaPref(k, e.target.checked)}
                />
              </span>
            </label>
          ))}
        </div>
        <div className="addrow mt-2">
          <button
            type="button"
            className="btn sec m"
            data-prova="critico"
            onClick={() => emite('dado:critico', { valor: 20, dado: 'd20', minha: true })}
          >
            Ver um crítico
          </button>
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Sons do mundo</span>
        <div className="fchips m0">
          <button type="button" className="fchip" aria-pressed={!somOn} onClick={() => ligaSom(false)}>
            Desligados
          </button>
          <button type="button" className="fchip" aria-pressed={somOn} onClick={() => ligaSom(true)}>
            Ligados
          </button>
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
            onChange={(e) => {
              const v = Number(e.target.value)
              setVolume(v)
              gravarLocal('grim_somvol', String(v / 100))
            }}
            onPointerUp={() => som('cai')}
            onKeyUp={() => som('cai')}
          />
        </div>
        <p className="sm muted">Cada tema tem os seus. A trilha sonora tem volume próprio. Vale para este aparelho.</p>
      </div>
    </>
  )
}
