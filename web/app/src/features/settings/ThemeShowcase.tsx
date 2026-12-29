import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { Rolagem } from '@/features/dice/dice'
import { aviso, avisoRolagem, janela } from '@/shared/layers/layers'
import { LAPIS } from '@/shared/edit/inline'
import { D20, IconeFechar } from '@/shared/ui/icons'
import { emite } from '@/immersion/bus'
import { rolaEm3D, temDado3D } from '@/immersion/dice3d'
import { efeitoDaRolagem } from '@/immersion/moment-effects'
import { useManifesto } from '@/immersion/registry'
import { ESTILOS, TEMAS } from '@/theme/themes'

/* ---------- PRÉVIA DO TEMA EM USO ---------- */

function imagemDoCursor(valor: string | undefined): string | null {
  return valor ? (/url\("([^"]+)"\)/.exec(valor)?.[1] ?? null) : null
}

function rolagemDeExemplo(n: number): Rolagem {
  let extremo = 0
  if (n === 20) extremo = 1
  else if (n === 1) extremo = -1
  return {
    id: -Date.now(),
    autor: 'Você',
    minha: true,
    formula: '1d20',
    detalhe: '[' + n + ']',
    valor: n,
    lados: 20,
    extremo,
    publica: true,
  }
}

function faceDa(extremo: number): string {
  if (extremo > 0) return 'crit'
  return extremo < 0 ? 'falha' : 'caiu'
}

function CorpoJanela() {
  return <p className="m0">Janelas, menus e confirmações abrem assim neste tema.</p>
}

function Dado() {
  const [num, setNum] = useState(20)
  const [face, setFace] = useState('')
  const [giro, setGiro] = useState(0)
  const [ocupado, setOcupado] = useState(false)

  async function rola(): Promise<void> {
    setOcupado(true)
    const n = 1 + Math.floor(Math.random() * 20)
    const r = rolagemDeExemplo(n)
    setFace('rolando')
    setGiro((g) => g + 1)
    const de = temDado3D()
      ? await rolaEm3D(r)
      : await new Promise<null>((pronto) => {
          globalThis.setTimeout(() => pronto(null), 650)
        })
    setNum(n)
    setFace(faceDa(r.extremo))
    setGiro((g) => g + 1)
    avisoRolagem('Você rolou 1d20', String(n))
    efeitoDaRolagem(r, de)
    setOcupado(false)
  }

  return (
    <div className="vitdado">
      <div key={giro} className={'dadoface' + (face ? ' ' + face : '')} aria-hidden="true">
        <D20 className="dd" />
        <b>{num}</b>
      </div>
      <button type="button" className="btn sec m" disabled={ocupado} onClick={() => void rola()}>
        Rolar um d20
      </button>
    </div>
  )
}

function AvisoDeExemplo({ tema }: Readonly<{ tema: string }>) {
  const el = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const t = el.current
    if (!t) return
    const raio = Number.parseFloat(getComputedStyle(t).borderTopRightRadius) || 0
    t.style.setProperty('--trx', Math.min(raio, t.offsetHeight / 2) + 'px')
  }, [tema])
  const tempo = { animationDuration: '6000ms', animationIterationCount: 'infinite' }
  return (
    <div ref={el} className="toast ok vitaviso">
      <i className="tamb" aria-hidden="true">
        <i />
        <i />
        <i />
      </i>
      <span className="tico" aria-hidden="true">
        ✓
      </span>
      <span className="ttx">Tudo salvo.</span>
      <svg className="tcontorno" aria-hidden="true">
        <rect pathLength={100} style={tempo} />
      </svg>
      <span className="tarefaponta tponta" style={tempo} aria-hidden="true" />
    </div>
  )
}

function useTopoQueCabe(el: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const v = el.current
    if (!v) return
    const ajusta = () => {
      const s = getComputedStyle(document.documentElement)
      const topo = (Number.parseFloat(s.getPropertyValue('--hh')) || 56) + 16
      v.style.setProperty('--vit-topo', Math.min(topo, innerHeight - v.offsetHeight - 16) + 'px')
    }
    ajusta()
    const ro = new ResizeObserver(ajusta)
    ro.observe(v)
    addEventListener('resize', ajusta)
    return () => {
      ro.disconnect()
      removeEventListener('resize', ajusta)
    }
  }, [el])
}

export function VitrineDoTema({ tema }: Readonly<{ tema: string }>) {
  const m = useManifesto()
  const raiz = useRef<HTMLElement>(null)
  useTopoQueCabe(raiz)
  const [ligado, setLigado] = useState(true)
  const [marcado, setMarcado] = useState(true)
  const t = TEMAS[tema]
  const estilo = t ? ESTILOS[t.estilo] : undefined
  const cursores: [string, string | null][] = [
    ['Seta', imagemDoCursor(m.cursor?.base)],
    ['Mão', imagemDoCursor(m.cursor?.ponteiro)],
    ['Texto', imagemDoCursor(m.cursor?.texto)],
  ]

  return (
    <aside ref={raiz} className="vitrine" aria-labelledby="vitTit">
      <div className="vitcab">
        <div>
          <p className="eyebrow m0">Prévia</p>
          <h3 className="vittit" id="vitTit">
            {t?.nome ?? 'Tema'}
          </h3>
          {estilo && <p className="sm muted m0">Estilo {estilo.nome}</p>}
        </div>
        <div className="vitcursores" aria-label="Cursores do tema" role="img">
          {cursores.map(([rot, src]) => (
            <figure key={rot} className="m0" title={rot}>
              {src ? <img src={src} alt="" width={32} height={32} /> : <span className="vitsem" />}
              <figcaption className="sm muted">{rot}</figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="caixa vitbloco">
        <span className="flb">Um bloco</span>
        <p className="m0">Passe o mouse para ver o efeito.</p>
        <div className="vitchips">
          <span className="chip">Etiqueta</span>
          <span className="chip">Outra</span>
        </div>
        <label className="fld m0">
          <span className="flb">Campo</span>
          <input type="text" className="inp" defaultValue="Texto de exemplo" />
        </label>
        <label className="sw">
          <input type="checkbox" role="switch" checked={ligado} onChange={(e) => setLigado(e.target.checked)} />
          <span>Interruptor</span>
        </label>
        <div className="vitlinha">
          <label className="sw">
            <input type="checkbox" checked={marcado} onChange={(e) => setMarcado(e.target.checked)} />
            <span>Caixa de marcar</span>
          </label>
          <button
            type="button"
            className="edb ico"
            title="Editar no lugar"
            aria-label="Editar no lugar"
            onClick={() => aviso('Assim abre a edição no lugar.', 'ok')}
          >
            {LAPIS}
          </button>
          <button
            type="button"
            className="x"
            title="Fechar"
            aria-label="Fechar"
            onClick={() => aviso('Assim responde o fechar.', 'ok')}
          >
            <IconeFechar />
          </button>
        </div>
        <div className="vitbtns">
          <button type="button" className="btn m" onClick={() => aviso('Assim responde o botão principal.', 'ok')}>
            Principal
          </button>
          <button
            type="button"
            className="btn sec m"
            onClick={(e) => janela('Janela do tema', CorpoJanela, { origem: e.currentTarget })}
          >
            Abrir janela
          </button>
          <button type="button" className="btn dang m" onClick={() => aviso('Assim aparece um erro.', 'erro')}>
            Perigo
          </button>
        </div>
      </div>

      <div className="vitpeca">
        <span className="flb">Dado</span>
        <Dado />
      </div>

      <div className="vitpeca">
        <span className="flb">Aviso e andamento</span>
        <AvisoDeExemplo tema={tema} />
        <div className="tarefatrilho" style={{ '--pc': 64 } as CSSProperties}>
          <progress className="tarefabar" max={100} value={64} aria-label="Andamento de exemplo" tabIndex={-1} />
          <span className="tarefaponta" aria-hidden="true" />
        </div>
        <div className="volrow">
          <input
            type="range"
            aria-label="Volume de exemplo"
            defaultValue={60}
            style={{ '--pct': '60%' } as CSSProperties}
            onInput={(e) => e.currentTarget.style.setProperty('--pct', e.currentTarget.value + '%')}
          />
        </div>
        <div className="vitbtns">
          <button type="button" className="btn sec m" onClick={() => aviso('Tudo certo por aqui.', 'ok')}>
            Mostrar aviso
          </button>
          <button
            type="button"
            className="btn sec m"
            onClick={() => emite('mensagem', { texto: 'Alguém bate à porta.', minha: true })}
          >
            Mensagem
          </button>
        </div>
      </div>
    </aside>
  )
}
