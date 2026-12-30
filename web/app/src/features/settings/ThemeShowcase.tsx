import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { Rolagem } from '@/features/dice/dice'
import { aviso, avisoRolagem, janela } from '@/shared/layers/layers'
import { LAPIS } from '@/shared/edit/inline'
import { D20, IconeFechar } from '@/shared/ui/icons'
import { ContornoDoAviso } from '@/shared/ui/toast-outline'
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
    autor: traduz('Você'),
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
  return <p className="m0">{traduz('Janelas, menus e confirmações abrem assim neste tema.')}</p>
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
    avisoRolagem(traduz('Você rolou 1d20'), String(n))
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
        {traduz('Rolar um d20')}
      </button>
    </div>
  )
}

function AvisoDeExemplo() {
  return (
    <div className="toast ok vitaviso">
      <i className="tamb" aria-hidden="true">
        <i />
        <i />
        <i />
      </i>
      <span className="tico" aria-hidden="true">
        ✓
      </span>
      <span className="ttx">{traduz('Tudo salvo.')}</span>
      <ContornoDoAviso duracao={6000} repete />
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
    [traduz('Seta'), imagemDoCursor(m.cursor?.base)],
    [traduz('Mão'), imagemDoCursor(m.cursor?.ponteiro)],
    [traduz('Texto'), imagemDoCursor(m.cursor?.texto)],
  ]

  return (
    <aside ref={raiz} className="vitrine" aria-labelledby="vitTit">
      <div className="vitcab">
        <div>
          <p className="eyebrow m0">{traduz('Prévia')}</p>
          <h3 className="vittit" id="vitTit">
            {t?.nome ?? traduz('Tema')}
          </h3>
          {estilo && <p className="sm muted m0">{traduz('Estilo {{nome}}', { nome: estilo.nome })}</p>}
        </div>
        <div className="vitcursores" aria-label={traduz('Cursores do tema')} role="img">
          {cursores.map(([rot, src]) => (
            <figure key={rot} className="m0" title={rot}>
              {src ? <img src={src} alt="" width={32} height={32} /> : <span className="vitsem" />}
              <figcaption className="sm muted">{rot}</figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="caixa vitbloco">
        <span className="flb">{traduz('Um bloco')}</span>
        <p className="m0">{traduz('Passe o mouse para ver o efeito.')}</p>
        <div className="vitchips">
          <span className="chip">{traduz('Etiqueta')}</span>
          <span className="chip">{traduz('Outra')}</span>
        </div>
        <label className="fld m0">
          <span className="flb">{traduz('Campo')}</span>
          <input type="text" className="inp" defaultValue={traduz('Texto de exemplo')} />
        </label>
        <label className="sw">
          <input type="checkbox" role="switch" checked={ligado} onChange={(e) => setLigado(e.target.checked)} />
          <span>{traduz('Interruptor')}</span>
        </label>
        <div className="vitlinha">
          <label className="sw">
            <input type="checkbox" checked={marcado} onChange={(e) => setMarcado(e.target.checked)} />
            <span>{traduz('Caixa de marcar')}</span>
          </label>
          <button
            type="button"
            className="edb ico"
            title={traduz('Editar no lugar')}
            aria-label={traduz('Editar no lugar')}
            onClick={() => aviso(traduz('Assim abre a edição no lugar.'), 'ok')}
          >
            {LAPIS}
          </button>
          <button
            type="button"
            className="x"
            title={traduz('Fechar')}
            aria-label={traduz('Fechar')}
            onClick={() => aviso(traduz('Assim responde o fechar.'), 'ok')}
          >
            <IconeFechar />
          </button>
        </div>
        <div className="vitbtns">
          <button
            type="button"
            className="btn m"
            onClick={() => aviso(traduz('Assim responde o botão principal.'), 'ok')}
          >
            {traduz('Principal')}
          </button>
          <button
            type="button"
            className="btn sec m"
            onClick={(e) => janela(traduz('Janela do tema'), CorpoJanela, { origem: e.currentTarget })}
          >
            {traduz('Abrir janela')}
          </button>
          <button type="button" className="btn dang m" onClick={() => aviso(traduz('Assim aparece um erro.'), 'erro')}>
            {traduz('Perigo')}
          </button>
        </div>
      </div>

      <div className="vitpeca">
        <span className="flb">{traduz('Dado')}</span>
        <Dado />
      </div>

      <div className="vitpeca">
        <span className="flb">{traduz('Aviso e andamento')}</span>
        <AvisoDeExemplo />
        <div className="tarefatrilho" style={{ '--pc': 64 } as CSSProperties}>
          <progress
            className="tarefabar"
            max={100}
            value={64}
            aria-label={traduz('Andamento de exemplo')}
            tabIndex={-1}
          />
          <span className="tarefaponta" aria-hidden="true" />
        </div>
        <div className="volrow">
          <input
            type="range"
            aria-label={traduz('Volume de exemplo')}
            defaultValue={60}
            style={{ '--pct': '60%' } as CSSProperties}
            onInput={(e) => e.currentTarget.style.setProperty('--pct', e.currentTarget.value + '%')}
          />
        </div>
        <div className="vitbtns">
          <button type="button" className="btn sec m" onClick={() => aviso(traduz('Tudo certo por aqui.'), 'ok')}>
            {traduz('Mostrar aviso')}
          </button>
          <button
            type="button"
            className="btn sec m"
            onClick={() => emite('mensagem', { texto: traduz('Alguém bate à porta.'), minha: true })}
          >
            {traduz('Mensagem')}
          </button>
        </div>
      </div>
    </aside>
  )
}
