import { useEffect, useRef, useState } from 'react'
import { Vazio } from '@/shared/ui/empty'
import { Carregando } from '@/shared/ui/loading'
import type { Rolagem } from '@/features/dice/dice'
import { comDesfazer } from '@/shared/state/undo'
import { avisaQueAcordou, esperaAcordar } from '@/shared/state/wakeup'
import { mostraEncerrada } from '@/features/sessions/session-forms'
import { aliviaImersao, avisaComecoLeve } from '@/immersion/engine'
import { confirmar } from '@/shared/layers/confirm'
import { abrirDados, rolaPedido } from '@/features/dice/dice-window'
import {
  avisaPedido,
  avisaTurno,
  efeitoDaRolagem,
  mostraRevelacao,
  mostraSugestaoDeTema,
  telaCritica,
} from '@/immersion/moment-effects'
import { mostraNovidades } from '@/shared/layers/news-notice'
import { abrePrologo } from '@/immersion/prologue'
import { avisoArmazenamento } from '@/features/support/storage-full'
import { perguntaCopia } from '@/shared/layers/unsaved-guide'
import { emite } from '@/immersion/bus'
import { rolaEm3D } from '@/immersion/dice3d'
import { IDS, useManifesto } from '@/immersion/registry'
import { revelaTexto } from '@/immersion/text-reveal'
import { EVENTOS, type DadosEvento, type EventoJogo, type IdTema, type RevelaTexto } from '@/immersion/types'
import { janela, aviso, avisoAcao, avisoRolagem } from '@/shared/layers/layers'
import { tarefaLonga } from '@/shared/layers/task'
import { escolherIntensidade, useIntensidade } from '@/motion/level'
import { som, SONS } from '@/motion/sounds'
import { aplicarTema } from '@/theme/apply'
import { TEMAS } from '@/theme/themes'
import { INTENSIDADES } from '@/features/settings/Motion'

const EXEMPLO: Partial<Record<EventoJogo, DadosEvento>> = {
  'dado:critico': { valor: 20, dado: '1d20', quem: 'Você' },
  'dado:falha': { valor: 1, dado: '1d20', quem: 'Você' },
  'dado:rolou': { valor: 12, dado: '1d20' },
  'sessao:inicio': { numero: 'Sessão 12', titulo: 'A Cripta Esquecida' },
  nivel: { quem: 'Aria', texto: 'Ganhou um novo talento' },
  queda: { quem: 'Borin', texto: 'Tombou defendendo a ponte' },
  mensagem: { texto: 'Alguém bate à porta da estalagem.' },
  revela: { titulo: 'O diário do capitão', texto: 'Evidência' },
  dano: { quanto: 7, fracao: 0.4 },
  cura: { quanto: 5, fracao: 0.8 },
}

const ROTULO: Record<EventoJogo, string> = {
  'dado:rolou': 'Rolagem',
  'dado:critico': 'Crítico',
  'dado:falha': 'Falha crítica',
  'sessao:inicio': 'Início de sessão',
  'combate:inicio': 'Início de combate',
  'combate:fim': 'Fim de combate',
  dano: 'Dano',
  cura: 'Cura',
  buff: 'Bônus',
  debuff: 'Condição',
  nivel: 'Subiu de nível',
  queda: 'Queda',
  descanso: 'Descanso',
  mensagem: 'Mensagem',
  revela: 'Revelação',
  ping: 'Ping',
  turno: 'Turno',
  salvou: 'Salvou',
  erro: 'Erro',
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
        <button
          key={modo}
          type="button"
          className="bstcard"
          data-rv={modo}
          onClick={() => {
            const el = refs.current[modo]
            if (el) void revelaTexto(el, modo)
          }}
        >
          <span className="bstrot">
            {modo}
            {modo === m.revela ? ' · deste tema' : ''}
          </span>
          <b
            ref={(el) => {
              refs.current[modo] = el
            }}
          >
            As runas despertam
          </b>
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

/* ---------- GATILHOS ---------- */

type Gatilho = { id: string; rot: string; faz: (b: HTMLElement) => void }

function rolagemDeMostra(extremo: number, pedido = false): Rolagem {
  return {
    id: -Date.now(),
    autor: pedido ? 'Mestre' : 'Você',
    minha: !pedido,
    formula: '1d20+3',
    valor: extremo > 0 ? 23 : 4,
    lados: 20,
    extremo,
    rotulo: pedido ? 'Percepção' : '',
    publica: true,
    pedido,
  }
}

function criticoNoDado(extremo: number): void {
  const r = { ...rolagemDeMostra(extremo), detalhe: extremo > 0 ? '[20]' : '[1]' }
  void rolaEm3D(r).then((de) => efeitoDaRolagem(r, de))
}

function outroTema(): string {
  const atual = document.documentElement.dataset.tema ?? ''
  return IDS.find((id) => id !== atual) ?? atual
}

function acordaDeMostra(): void {
  void esperaAcordar(
    () =>
      new Promise<void>((pronto) => {
        globalThis.setTimeout(pronto, 4500)
      }),
  )
}

const GATILHOS: { rot: string; itens: Gatilho[] }[] = [
  {
    rot: 'Abertura',
    itens: [
      { id: 'acordando', rot: 'Grimório acordando', faz: acordaDeMostra },
      { id: 'prontinho', rot: 'Prontinho', faz: avisaQueAcordou },
      { id: 'novidades', rot: 'Aviso de novidades', faz: mostraNovidades },
      {
        id: 'prologo',
        rot: 'Escolha seu mundo',
        faz: () => {
          void abrePrologo()
        },
      },
    ],
  },
  {
    rot: 'Avisos',
    itens: [
      { id: 'aviso', rot: 'Aviso', faz: () => aviso('Tudo certo por aqui.', 'ok') },
      { id: 'erro', rot: 'Aviso de erro', faz: () => aviso('Algo deu errado.', 'erro') },
      { id: 'atencao', rot: 'Aviso de atenção', faz: () => aviso('Cuidado com o próximo passo.', 'aviso') },
      {
        id: 'acao',
        rot: 'Aviso com botão',
        faz: () => avisoAcao('Uma coisa aconteceu.', 'Ver', () => aviso('Você clicou.', 'ok')),
      },
      { id: 'desfazer', rot: 'Desfazer', faz: () => comDesfazer('Removido', () => undefined) },
      { id: 'rolagem', rot: 'Rolagem no canto', faz: () => avisoRolagem('Você rolou 1d20+3', '17') },
      { id: 'turno', rot: 'Novo turno', faz: () => avisaTurno(3) },
      {
        id: 'longo',
        rot: 'Aviso longo',
        faz: () =>
          aviso(
            'Este aviso tem bastante texto para mostrar como ele quebra a linha e fica mais tempo na tela antes de sumir.',
            'ok',
          ),
      },
      { id: 'offline', rot: 'Sem internet', faz: () => dispatchEvent(new Event('offline')) },
      { id: 'online', rot: 'Conexão de volta', faz: () => dispatchEvent(new Event('online')) },
      { id: 'falha', rot: 'Falha na tela', faz: () => dispatchEvent(new ErrorEvent('error', { message: 'mostra' })) },
      { id: 'leve', rot: 'Imersão mais leve', faz: aliviaImersao },
      { id: 'minimo', rot: 'Começou no Mínimo', faz: avisaComecoLeve },
    ],
  },
  {
    rot: 'Mesa',
    itens: [
      { id: 'pedido', rot: 'Pedido de teste', faz: () => avisaPedido(rolagemDeMostra(0, true), rolaPedido) },
      { id: 'critico', rot: 'Crítico', faz: () => efeitoDaRolagem(rolagemDeMostra(1)) },
      { id: 'desastre', rot: 'Falha crítica', faz: () => efeitoDaRolagem(rolagemDeMostra(-1)) },
      { id: 'critico-outro', rot: 'Crítico de outra pessoa', faz: () => telaCritica(1, false) },
      { id: 'critico-3d', rot: 'Crítico no dado em 3D', faz: () => criticoNoDado(1) },
      { id: 'desastre-3d', rot: 'Falha crítica no dado em 3D', faz: () => criticoNoDado(-1) },
      {
        id: 'revelacao',
        rot: 'Carta de revelação',
        faz: () =>
          mostraRevelacao({
            tp: 'Evidência',
            nome: 'O diário do capitão',
            img: '',
            desc: 'As últimas páginas falam de uma luz no fundo do porto.',
          }),
      },
      { id: 'tema', rot: 'Tema sugerido', faz: () => mostraSugestaoDeTema(outroTema()) },
      { id: 'dados', rot: 'Janela dos dados', faz: (b) => abrirDados({ origem: b }) },
    ],
  },
  {
    rot: 'Janelas',
    itens: [
      { id: 'janela', rot: 'Janela', faz: (b) => janela('Janela do tema', CorpoJanela, { origem: b }) },
      {
        id: 'documento',
        rot: 'Documento',
        faz: (b) => janela('Documento', CorpoDocumento, { origem: b, classe: 'pgsheet', larga: true }),
      },
      {
        id: 'confirma',
        rot: 'Confirmação',
        faz: () => {
          void confirmar('Isto não tem volta. Seguir mesmo assim?', { titulo: 'Confirmar', sim: 'Seguir' })
        },
      },
      { id: 'tarefa', rot: 'Tarefa longa', faz: tarefaDeMostra },
      {
        id: 'copia',
        rot: 'Mudanças não salvas',
        faz: () => {
          void perguntaCopia(Date.now() - 300000, true)
        },
      },
      { id: 'cheio', rot: 'Espaço cheio', faz: avisoArmazenamento },
      { id: 'encerrada', rot: 'Sessão encerrada', faz: () => mostraEncerrada(true) },
    ],
  },
]

function Gatilhos() {
  return (
    <>
      {GATILHOS.map((g) => (
        <div key={g.rot} className="fld mt-4" data-monta>
          <span className="flb">{g.rot}</span>
          <div className="bstgrade">
            {g.itens.map((x) => (
              <button
                key={x.id}
                type="button"
                className="btn sec m"
                data-bst={x.id}
                onClick={(e) => x.faz(e.currentTarget)}
              >
                {x.rot}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  )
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
    return () => {
      if (document.documentElement.dataset.tema !== original) aplicarTema(original, false)
    }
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
          {IDS.map((id) => (
            <button
              key={id}
              type="button"
              className="fchip"
              data-bst-tema={id}
              aria-pressed={tema === id}
              onClick={() => veste(id)}
            >
              {TEMAS[id]?.nome ?? id}
            </button>
          ))}
        </div>
        <p className="sm muted">
          Matéria: {m.materia} · texto: {m.revela} · o tema volta ao sair daqui.
        </p>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Intensidade</span>
        <div className="fchips m0">
          {INTENSIDADES.map((x) => (
            <button
              key={x.id}
              type="button"
              className="fchip"
              data-bst-int={x.id}
              aria-pressed={intensidade === x.id}
              onClick={() => escolherIntensidade(x.id)}
            >
              {x.rotulo}
            </button>
          ))}
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Eventos</span>
        <div className="bstgrade">
          {EVENTOS.map((e) => (
            <button
              key={e}
              type="button"
              className="btn sec m"
              data-bst-ev={e}
              onClick={(ev) => dispara(e, ev.currentTarget)}
            >
              {ROTULO[e]}
            </button>
          ))}
        </div>
      </div>
      <Gatilhos />
      <div className="fld mt-4" data-monta>
        <span className="flb">Estados da tela</span>
        <div className="bstgrade">
          <button
            type="button"
            className="btn sec m"
            data-bst="carrega"
            aria-pressed={carrega}
            onClick={() => setCarrega((c) => !c)}
          >
            Carregando
          </button>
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
          {SONS.map((s) => (
            <button key={s} type="button" className="fchip" data-bst-som={s} onClick={() => som(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
