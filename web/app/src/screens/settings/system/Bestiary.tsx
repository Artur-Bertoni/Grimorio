import { useEffect, useRef, useState } from 'react'
import { Vazio } from '../../../components/empty'
import { Carregando } from '../../../components/loading'
import { emite } from '../../../immersion/bus'
import { IDS, useManifesto } from '../../../immersion/registry'
import { revelaTexto } from '../../../immersion/text-reveal'
import { EVENTOS, type DadosEvento, type EventoJogo, type IdTema, type RevelaTexto } from '../../../immersion/types'
import { janela, aviso } from '../../../layers/layers'
import { tarefaLonga } from '../../../layers/task'
import { escolherIntensidade, useIntensidade } from '../../../motion/level'
import { som, SONS } from '../../../motion/sounds'
import { aplicarTema } from '../../../theme/apply'
import { TEMAS } from '../../../theme/themes'
import { INTENSIDADES } from '../Motion'

const EXEMPLO: Partial<Record<EventoJogo, DadosEvento>> = {
  'dado:critico': { valor: 20, dado: '1d20', quem: 'Você' },
  'dado:falha': { valor: 1, dado: '1d20', quem: 'Você' },
  'dado:rolou': { valor: 12, dado: '1d20' },
  'sessao:inicio': { numero: 'Sessão 12', titulo: 'A Cripta Esquecida' },
  'nivel': { quem: 'Aria', texto: 'Ganhou um novo talento' },
  'queda': { quem: 'Borin', texto: 'Tombou defendendo a ponte' },
  'mensagem': { texto: 'Alguém bate à porta da estalagem.' },
  'revela': { titulo: 'O diário do capitão', texto: 'Evidência' },
  'dano': { quanto: 7, fracao: 0.4 },
  'cura': { quanto: 5, fracao: 0.8 },
}

const ROTULO: Record<EventoJogo, string> = {
  'dado:rolou': 'Rolagem', 'dado:critico': 'Crítico', 'dado:falha': 'Falha crítica', 'sessao:inicio': 'Início de sessão',
  'combate:inicio': 'Início de combate', 'combate:fim': 'Fim de combate', 'dano': 'Dano', 'cura': 'Cura', 'buff': 'Bônus',
  'debuff': 'Condição', 'nivel': 'Subiu de nível', 'queda': 'Queda', 'descanso': 'Descanso', 'mensagem': 'Mensagem',
  'revela': 'Revelação', 'ping': 'Ping', 'turno': 'Turno', 'salvou': 'Salvou', 'erro': 'Erro',
}

const MODOS: RevelaTexto[] = ['tinta', 'maquina', 'decodifica', 'nevoa', 'embaralha', 'entalhe', 'escorre', 'emerge']

function dispara(e: EventoJogo, b: HTMLElement): void {
  const r = b.getBoundingClientRect()
  const local = e === 'dano' || e === 'cura' || e === 'buff' || e === 'debuff'
  emite(e, { ...EXEMPLO[e], minha: true, ...(local ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : {}) })
}

function Revelacoes() {
  const m = useManifesto()
  const refs = useRef<Record<string, HTMLElement | null>>({})
  return (
    <div className="bstgrade">
      {MODOS.map((modo) => (
        <button key={modo} type="button" className="bstcard" data-rv={modo} onClick={() => { const el = refs.current[modo]; if (el) void revelaTexto(el, modo) }}>
          <span className="bstrot">{modo}{modo === m.revela ? ' · deste tema' : ''}</span>
          <b ref={(el) => { refs.current[modo] = el }}>As runas despertam</b>
        </button>
      ))}
    </div>
  )
}

function tarefaDeMostra(): void {
  const t = tarefaLonga('Tarefa longa', 'Arrumando a estante…')
  let pc = 0
  const passo = () => {
    pc += 10
    if (pc >= 100) {
      t.fim('Tudo pronto.')
      return
    }
    t.passo('Arrumando a estante…', pc / 100)
    globalThis.setTimeout(passo, 450)
  }
  globalThis.setTimeout(passo, 450)
}

function CorpoJanela() {
  return <p>Assim se abre uma janela neste mundo.</p>
}

function CorpoDocumento() {
  return <p>Um documento se abre como objeto do mundo.</p>
}

export function Bestiario() {
  const intensidade = useIntensidade()
  const m = useManifesto()
  const [tema, setTema] = useState(document.documentElement.dataset.tema ?? '')
  const [carrega, setCarrega] = useState(false)

  useEffect(() => {
    const original = document.documentElement.dataset.tema ?? ''
    return () => { if (document.documentElement.dataset.tema !== original) aplicarTema(original, false) }
  }, [])

  function veste(id: IdTema): void {
    aplicarTema(id, false)
    setTema(id)
  }

  return (
    <div className="bestiario">
      <div className="fld" data-monta>
        <span className="flb">Tema</span>
        <div className="fchips m0">
          {IDS.map((id) => <button key={id} type="button" className="fchip" data-bst-tema={id} aria-pressed={tema === id} onClick={() => veste(id)}>{TEMAS[id]?.nome ?? id}</button>)}
        </div>
        <p className="sm muted">Matéria: {m.materia} · texto: {m.revela} · o tema volta ao sair daqui.</p>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Intensidade</span>
        <div className="fchips m0">
          {INTENSIDADES.map((x) => <button key={x.id} type="button" className="fchip" data-bst-int={x.id} aria-pressed={intensidade === x.id} onClick={() => escolherIntensidade(x.id)}>{x.rotulo}</button>)}
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Eventos</span>
        <div className="bstgrade">
          {EVENTOS.map((e) => <button key={e} type="button" className="btn sec m" data-bst-ev={e} onClick={(ev) => dispara(e, ev.currentTarget)}>{ROTULO[e]}</button>)}
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Janelas e avisos</span>
        <div className="bstgrade">
          <button type="button" className="btn sec m" data-bst="janela" onClick={(e) => janela('Janela do tema', CorpoJanela, { origem: e.currentTarget })}>Janela</button>
          <button type="button" className="btn sec m" data-bst="documento" onClick={(e) => janela('Documento', CorpoDocumento, { origem: e.currentTarget, classe: 'pgsheet', larga: true })}>Documento</button>
          <button type="button" className="btn sec m" data-bst="aviso" onClick={() => aviso('Tudo certo por aqui.', 'ok')}>Aviso</button>
          <button type="button" className="btn sec m" data-bst="erro" onClick={() => aviso('Algo deu errado.', 'erro')}>Aviso de erro</button>
          <button type="button" className="btn sec m" data-bst="tarefa" onClick={tarefaDeMostra}>Tarefa longa</button>
          <button type="button" className="btn sec m" data-bst="carrega" aria-pressed={carrega} onClick={() => setCarrega((c) => !c)}>Carregando</button>
        </div>
        {carrega && <Carregando className="bstcarrega" />}
        <Vazio chave="bestiario">Nada aqui ainda. Assim fica um lugar vazio.</Vazio>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Texto que se revela</span>
        <Revelacoes />
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Sons</span>
        <div className="bstgrade">
          {SONS.map((s) => <button key={s} type="button" className="fchip" data-bst-som={s} onClick={() => som(s)}>{s}</button>)}
        </div>
      </div>
    </div>
  )
}
