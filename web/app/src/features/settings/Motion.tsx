import { juntaLista } from '@/shared/lib/text'
import { t } from '@/shared/i18n/i18n'
import { useRef, useState, type CSSProperties } from 'react'
import { montar } from '@/shared/ui/stage'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { emite } from '@/immersion/bus'
import { murmura } from '@/immersion/murmur'
import { mudaPref, ROTULOS, usePrefs, type Chave } from '@/immersion/prefs'
import type { Intensidade } from '@/immersion/types'
import { escolherIntensidade, useIntensidade } from '@/motion/level'
import { som, somLigado } from '@/motion/sounds'
import { vibra, VIBRA } from '@/motion/vibration'
import { recomendaIntensidade, type Recomendacao } from '@/motion/recommend'
import { PreviaDoNivel } from './level-preview'
import { escolhePausaEmSegundoPlano, pausaEmSegundoPlano } from '@/motion/background'

export const INTENSIDADES: { id: Intensidade; rotulo: string; texto: string }[] = [
  {
    id: 'epico',
    get rotulo() {
      return t('Épico')
    },
    get texto() {
      return t('O mundo inteiro se mexe: ambiente denso, cenas completas e tremor.')
    },
  },
  {
    id: 'equilibrado',
    get rotulo() {
      return t('Equilibrado')
    },
    get texto() {
      return t('Ambiente vivo, transições do tema e cenas curtas.')
    },
  },
  {
    id: 'minimo',
    get rotulo() {
      return t('Mínimo')
    },
    get texto() {
      return t('Só esmaece, rápido e limpo. Sem ambiente.')
    },
  },
  {
    id: 'desligado',
    get rotulo() {
      return t('Desligado')
    },
    get texto() {
      return t('Nada se move.')
    },
  },
]

const CHAVES: Chave[] = ['particulas', 'cursor', 'tremor', 'flashes', 'cinemas', 'dados', 'murmurio']

function volumeGuardado(): number {
  const v = Number.parseFloat(lerLocal('grim_somvol'))
  return Math.round((Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5) * 100)
}

export function Movimento() {
  const atual = useIntensidade()
  const prefs = usePrefs()
  const [somOn, setSomOn] = useState(somLigado)
  const [volume, setVolume] = useState(volumeGuardado)
  const demo = useRef<HTMLDivElement>(null)
  const [vez, setVez] = useState(0)
  const [pausaFundo, setPausaFundo] = useState(pausaEmSegundoPlano)
  const [rec, setRec] = useState<Recomendacao | null>(null)
  const [medindo, setMedindo] = useState(false)

  async function recomenda(): Promise<void> {
    setMedindo(true)
    try {
      const r = await recomendaIntensidade()
      setRec(r)
      escolhe(r.nivel)
    } finally {
      setMedindo(false)
    }
  }

  function escolhe(i: Intensidade | null): void {
    escolherIntensidade(i)
    const alvo = demo.current
    if (alvo) requestAnimationFrame(() => montar(alvo, { tipo: 'lado', sinal: 1 }))
    setVez((v) => v + 1)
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
        <span className="flb">{t('Intensidade')}</span>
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
        <PreviaDoNivel refDemo={demo} vez={vez} />
        <div className="addrow mt-2">
          <button
            type="button"
            className="btn sec m"
            id="nvRecomenda"
            disabled={medindo}
            onClick={() => void recomenda()}
          >
            {medindo ? t('Medindo o aparelho…') : t('Recomendado para este aparelho')}
          </button>
          <button type="button" className="btn fant m" onClick={() => setVez((v) => v + 1)}>
            {t('Ver de novo')}
          </button>
        </div>
        {rec && (
          <p className="sm muted" id="nvPorque" role="status">
            {t('Escolhi {{rotulo}}: {{x}}.', {
              rotulo: INTENSIDADES.find((x) => x.id === rec.nivel)?.rotulo ?? '',
              x: juntaLista(rec.motivos),
            })}
          </p>
        )}
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Efeitos')}</span>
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
            onClick={() => {
              emite('dado:critico', { valor: 20, dado: 'd20', minha: true })
              murmura('critico')
            }}
          >
            {t('Ver um crítico')}
          </button>
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Sons do mundo')}</span>
        <div className="fchips m0">
          <button type="button" className="fchip" aria-pressed={!somOn} onClick={() => ligaSom(false)}>
            {t('Desligados')}
          </button>
          <button type="button" className="fchip" aria-pressed={somOn} onClick={() => ligaSom(true)}>
            {t('Ligados')}
          </button>
        </div>
        <div className="volrow mt-2">
          <span>{t('Volume')}</span>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            aria-label={t('Volume dos sons')}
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
        <p className="sm muted">
          {t('Cada tema tem os seus. A trilha sonora tem volume próprio. Vale para este aparelho.')}
        </p>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Em segundo plano')}</span>
        <label className="imxlinha">
          <span>{t('Pausar sons, música e animações quando o Grimório não estiver na frente')}</span>
          <span className="sw">
            <input
              type="checkbox"
              role="switch"
              id="imxPausa"
              checked={pausaFundo}
              onChange={(e) => {
                setPausaFundo(e.target.checked)
                escolhePausaEmSegundoPlano(e.target.checked)
              }}
            />
          </span>
        </label>
        <p className="sm muted">
          {t('Libera o computador enquanto você usa outra janela. Tudo volta quando você voltar.')}
        </p>
      </div>
    </>
  )
}
