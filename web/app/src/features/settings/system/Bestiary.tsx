import { t as traduz } from '@/shared/i18n/i18n'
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
import { mostraAgenda } from '@/features/schedule/ScheduleNotice'
import { mostraNovidades } from '@/shared/layers/news-notice'
import { chamaPassagem } from '@/immersion/kit/passage'
import { abrePrologo } from '@/immersion/prologue'
import { avisoArmazenamento } from '@/features/support/storage-full'
import { perguntaCopia } from '@/shared/layers/unsaved-guide'
import { emite } from '@/immersion/bus'
import { murmura } from '@/immersion/murmur'
import { MOMENTOS_DO_MURMURIO, type MomentoDoMurmurio } from '@/immersion/murmur-plan'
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
import { lojaApp } from '@/shared/state/state'
import { abrePerfil } from '@/features/social/profile-window'
import { mostraInstalar } from '@/features/install/InstallNotice'
import { abreInstalar } from '@/features/install/install-window'
import { abrePainelSocial } from '@/features/social/social-panel'
import { mostraPendencia } from '@/features/social/PendingNotice'

const EXEMPLO: Partial<Record<EventoJogo, DadosEvento>> = {
  'dado:critico': {
    valor: 20,
    dado: '1d20',
    get quem() {
      return traduz('Você')
    },
  },
  'dado:falha': {
    valor: 1,
    dado: '1d20',
    get quem() {
      return traduz('Você')
    },
  },
  'dado:rolou': { valor: 12, dado: '1d20' },
  'sessao:inicio': {
    get numero() {
      return traduz('Sessão 12')
    },
    get titulo() {
      return traduz('A Cripta Esquecida')
    },
  },
  nivel: {
    quem: 'Aria',
    get texto() {
      return traduz('Ganhou um novo talento')
    },
  },
  queda: {
    get quem() {
      return traduz('Borin')
    },
    get texto() {
      return traduz('Tombou defendendo a ponte')
    },
  },
  mensagem: {
    get texto() {
      return traduz('Alguém bate à porta da estalagem.')
    },
  },
  revela: {
    get titulo() {
      return traduz('O diário do capitão')
    },
    get texto() {
      return traduz('Evidência')
    },
  },
  dano: { quanto: 7, fracao: 0.4 },
  cura: { quanto: 5, fracao: 0.8 },
}

const ROTULO: Record<EventoJogo, string> = {
  get 'dado:rolou'() {
    return traduz('Rolagem')
  },
  get 'dado:critico'() {
    return traduz('Crítico')
  },
  get 'dado:falha'() {
    return traduz('Falha crítica')
  },
  get 'sessao:inicio'() {
    return traduz('Início de sessão')
  },
  get 'combate:inicio'() {
    return traduz('Início de combate')
  },
  get 'combate:fim'() {
    return traduz('Fim de combate')
  },
  get dano() {
    return traduz('Dano')
  },
  get cura() {
    return traduz('Cura')
  },
  get buff() {
    return traduz('Bônus')
  },
  get debuff() {
    return traduz('Condição')
  },
  get nivel() {
    return traduz('Subiu de nível')
  },
  get queda() {
    return traduz('Queda')
  },
  get descanso() {
    return traduz('Descanso')
  },
  get mensagem() {
    return traduz('Mensagem')
  },
  get revela() {
    return traduz('Revelação')
  },
  get ping() {
    return traduz('Ping')
  },
  get turno() {
    return traduz('Turno')
  },
  get salvou() {
    return traduz('Salvou')
  },
  get erro() {
    return traduz('Erro')
  },
}

const ROTULO_DO_MURMURIO: Record<MomentoDoMurmurio, string> = {
  get critico() {
    return traduz('Crítico')
  },
  get falha() {
    return traduz('Falha crítica')
  },
  get sessao() {
    return traduz('Início de sessão')
  },
  get combate() {
    return traduz('Combate')
  },
  get 'fim-combate'() {
    return traduz('Fim do combate')
  },
  get descanso() {
    return traduz('Descanso')
  },
  get nivel() {
    return traduz('Subiu de nível')
  },
  get queda() {
    return traduz('Queda')
  },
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
            {modo === m.revela ? ' · ' + traduz('deste tema') : ''}
          </span>
          <b
            ref={(el) => {
              refs.current[modo] = el
            }}
          >
            {traduz('As runas despertam')}
          </b>
        </button>
      ))}
    </div>
  )
}

function tarefaDeMostra(): void {
  const t = tarefaLonga(traduz('Tarefa longa'), traduz('Arrumando a estante…'))
  let pc = 0
  const passo = () => {
    pc += 10
    if (pc >= 100) {
      t.fim(traduz('Tudo pronto.'))
      return
    }
    t.passo(traduz('Arrumando a estante…'), pc / 100)
    globalThis.setTimeout(passo, 450)
  }
  globalThis.setTimeout(passo, 450)
}

/* ---------- GATILHOS ---------- */

type Gatilho = { id: string; rot: string; faz: (b: HTMLElement) => void }

function rolagemDeMostra(extremo: number, pedido = false): Rolagem {
  return {
    id: -Date.now(),
    autor: pedido ? traduz('Mestre') : traduz('Você'),
    minha: !pedido,
    formula: '1d20+3',
    valor: extremo > 0 ? 23 : 4,
    lados: 20,
    extremo,
    rotulo: pedido ? traduz('Percepção') : '',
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

type Grupo = { rot: string; desc: string; itens: Gatilho[] }

const TELA_CHEIA: Grupo = {
  get rot() {
    return traduz('Tela cheia')
  },
  get desc() {
    return traduz(
      'Sobreposições soltas (immersion/moment-effects): cobrem a tela, se removem sozinhas e não seguram o clique. Crítico e falha vão para todos; o tremor só para quem rolou.',
    )
  },
  itens: [
    {
      id: 'critico',
      get rot() {
        return traduz('Crítico')
      },
      faz: () => efeitoDaRolagem(rolagemDeMostra(1)),
    },
    {
      id: 'desastre',
      get rot() {
        return traduz('Falha crítica')
      },
      faz: () => efeitoDaRolagem(rolagemDeMostra(-1)),
    },
    {
      id: 'critico-outro',
      get rot() {
        return traduz('Crítico de outra pessoa')
      },
      faz: () => telaCritica(1, false),
    },
    {
      id: 'critico-3d',
      get rot() {
        return traduz('Crítico no dado em 3D')
      },
      faz: () => criticoNoDado(1),
    },
    {
      id: 'desastre-3d',
      get rot() {
        return traduz('Falha no dado em 3D')
      },
      faz: () => criticoNoDado(-1),
    },
    {
      id: 'revelacao',
      get rot() {
        return traduz('Carta de revelação')
      },
      faz: () =>
        mostraRevelacao({
          tp: traduz('Evidência'),
          nome: traduz('O diário do capitão'),
          img: '',
          desc: traduz('As últimas páginas falam de uma luz no fundo do porto.'),
        }),
    },
    {
      id: 'acordando',
      get rot() {
        return traduz('Grimório acordando')
      },
      faz: acordaDeMostra,
    },
    {
      id: 'prologo',
      get rot() {
        return traduz('Escolha seu mundo')
      },
      faz: () => {
        void abrePrologo()
      },
    },
  ],
}

const AVISOS: Grupo = {
  get rot() {
    return traduz('Avisos')
  },
  get desc() {
    return traduz(
      'Toasts de aviso() e avisoAcao(), empilhados no canto de cima, com o traço do tempo; e os cartões fixos no canto (novidades, pedidos, instalar), que só saem no X ou na ação.',
    )
  },
  itens: [
    {
      id: 'aviso',
      get rot() {
        return traduz('Sucesso')
      },
      faz: () => aviso(traduz('Tudo certo por aqui.'), 'ok'),
    },
    {
      id: 'erro',
      get rot() {
        return traduz('Erro')
      },
      faz: () => aviso(traduz('Algo deu errado.'), 'erro'),
    },
    {
      id: 'atencao',
      get rot() {
        return traduz('Atenção')
      },
      faz: () => aviso(traduz('Cuidado com o próximo passo.'), 'aviso'),
    },
    {
      id: 'acao',
      get rot() {
        return traduz('Com botão')
      },
      faz: () => avisoAcao(traduz('Uma coisa aconteceu.'), traduz('Ver'), () => aviso(traduz('Você clicou.'), 'ok')),
    },
    {
      id: 'desfazer',
      get rot() {
        return traduz('Desfazer')
      },
      faz: () => comDesfazer(traduz('Removido'), () => undefined),
    },
    {
      id: 'longo',
      get rot() {
        return traduz('Texto longo')
      },
      faz: () =>
        aviso(
          traduz(
            'Este aviso tem bastante texto para mostrar como ele quebra a linha e fica mais tempo na tela antes de sumir.',
          ),
          'ok',
        ),
    },
    {
      id: 'rolagem',
      get rot() {
        return traduz('Rolagem no canto')
      },
      faz: () => avisoRolagem(traduz('Você rolou 1d20+3'), '17'),
    },
    {
      id: 'turno',
      get rot() {
        return traduz('Novo turno')
      },
      faz: () => avisaTurno(3),
    },
    {
      id: 'pedido',
      get rot() {
        return traduz('Pedido de teste')
      },
      faz: () => avisaPedido(rolagemDeMostra(0, true), rolaPedido),
    },
    {
      id: 'tema',
      get rot() {
        return traduz('Tema sugerido')
      },
      faz: () => mostraSugestaoDeTema(outroTema()),
    },
    {
      id: 'prontinho',
      get rot() {
        return traduz('Prontinho')
      },
      faz: avisaQueAcordou,
    },
    {
      id: 'offline',
      get rot() {
        return traduz('Sem internet')
      },
      faz: () => dispatchEvent(new Event('offline')),
    },
    {
      id: 'online',
      get rot() {
        return traduz('Conexão de volta')
      },
      faz: () => dispatchEvent(new Event('online')),
    },
    {
      id: 'falha',
      get rot() {
        return traduz('Falha na tela')
      },
      faz: () => dispatchEvent(new ErrorEvent('error', { message: 'mostra', filename: location.origin + '/' })),
    },
    {
      id: 'leve',
      get rot() {
        return traduz('Imersão mais leve')
      },
      faz: aliviaImersao,
    },
    {
      id: 'minimo',
      get rot() {
        return traduz('Começou no Mínimo')
      },
      faz: avisaComecoLeve,
    },
    {
      id: 'novidades',
      get rot() {
        return traduz('Cartão de novidades')
      },
      faz: mostraNovidades,
    },
    {
      id: 'agenda',
      get rot() {
        return traduz('A sessão está chegando')
      },
      faz: mostraAgenda,
    },
    {
      id: 'entrada',
      get rot() {
        return traduz('Pedido de entrada')
      },
      faz: () => mostraPendencia('pedido'),
    },
    {
      id: 'amizade',
      get rot() {
        return traduz('Pedido de amizade')
      },
      faz: () => mostraPendencia('amizade'),
    },
    {
      id: 'aceito',
      get rot() {
        return traduz('Pedido aceito')
      },
      faz: () => mostraPendencia('decidido'),
    },
    {
      id: 'instalar',
      get rot() {
        return traduz('Instalar o app')
      },
      faz: mostraInstalar,
    },
  ],
}

const JANELAS: Grupo = {
  get rot() {
    return traduz('Janelas')
  },
  get desc() {
    return traduz(
      'Diálogos de janela() e confirmar(): nascem do botão que os abriu (origem), prendem o foco e deixam o fundo inerte. No celular viram folha de baixo; a barra lateral entra pela direita.',
    )
  },
  itens: [
    {
      id: 'janela',
      get rot() {
        return traduz('Janela')
      },
      faz: (b) => janela(traduz('Janela do tema'), CorpoJanela, { origem: b }),
    },
    {
      id: 'documento',
      get rot() {
        return traduz('Documento')
      },
      faz: (b) => janela(traduz('Documento'), CorpoDocumento, { origem: b, classe: 'pgsheet', larga: true }),
    },
    {
      id: 'confirma',
      get rot() {
        return traduz('Confirmação')
      },
      faz: () => {
        void confirmar(traduz('Isto não tem volta. Seguir mesmo assim?'), {
          titulo: traduz('Confirmar'),
          sim: traduz('Seguir'),
        })
      },
    },
    {
      id: 'tarefa',
      get rot() {
        return traduz('Tarefa longa')
      },
      faz: tarefaDeMostra,
    },
    {
      id: 'copia',
      get rot() {
        return traduz('Mudanças não salvas')
      },
      faz: () => {
        void perguntaCopia(Date.now() - 300000, true)
      },
    },
    {
      id: 'cheio',
      get rot() {
        return traduz('Espaço cheio')
      },
      faz: avisoArmazenamento,
    },
    {
      id: 'encerrada',
      get rot() {
        return traduz('Sessão encerrada')
      },
      faz: () => mostraEncerrada(true),
    },
    {
      id: 'dados',
      get rot() {
        return traduz('Janela dos dados')
      },
      faz: (b) => abrirDados({ origem: b }),
    },
    {
      id: 'perfil',
      get rot() {
        return traduz('Perfil')
      },
      faz: (b) => {
        const eu = lojaApp.get().eu
        if (eu) abrePerfil(eu.id, b)
      },
    },
    {
      id: 'amigos',
      get rot() {
        return traduz('Barra de amigos')
      },
      faz: (b) => abrePainelSocial(b),
    },
    {
      id: 'como-instalar',
      get rot() {
        return traduz('Como instalar')
      },
      faz: (b) => abreInstalar(b),
    },
  ],
}

function GrupoDeGatilhos({ g }: Readonly<{ g: Grupo }>) {
  const id = 'bst-' + g.rot
  return (
    <section className="fld" aria-labelledby={id} data-monta>
      <h3 className="flb" id={id}>
        {g.rot}
      </h3>
      <p className="sm muted bstdesc">{g.desc}</p>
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
    </section>
  )
}

function CorpoJanela() {
  return <p>{traduz('Assim se abre uma janela neste mundo.')}</p>
}

function CorpoDocumento() {
  return <p>{traduz('Um documento se abre como objeto do mundo.')}</p>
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
      <section className="fld" aria-labelledby="bstCtx" data-monta>
        <h3 className="flb" id="bstCtx">
          {traduz('Contexto')}
        </h3>
        <p className="sm muted bstdesc">
          {traduz(
            'Tudo abaixo roda no tema e no nível escolhidos aqui. Manifesto: matéria {{materia}}, texto {{revela}}. O tema volta ao sair.',
            { materia: m.materia, revela: m.revela },
          )}
        </p>
        <fieldset className="fchips m0">
          <legend className="sr-only">{traduz('Tema')}</legend>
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
        </fieldset>
        <fieldset className="fchips m0">
          <legend className="sr-only">{traduz('Nível de imersão')}</legend>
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
        </fieldset>
      </section>
      <section className="fld" aria-labelledby="bstEv" data-monta>
        <h3 className="flb" id="bstEv">
          {traduz('Eventos do jogo')}
        </h3>
        <p className="sm muted bstdesc">
          {traduz(
            'emite(evento) no barramento (immersion/bus); as reações (clarão, tremor, faixa, cinema) saem do manifesto e do nível. Cinema só no Épico; clarão no máximo 3 por segundo.',
          )}
        </p>
        <div className="bstgrade">
          {EVENTOS.map((e) => (
            <button
              key={e}
              type="button"
              className="btn sec m"
              data-bst-ev={e}
              title={e}
              onClick={(ev) => dispara(e, ev.currentTarget)}
            >
              {ROTULO[e]}
            </button>
          ))}
        </div>
      </section>
      <section className="fld" aria-labelledby="bstPas" data-monta>
        <h3 className="flb" id="bstPas">
          {traduz('O que passa pelo fundo')}
        </h3>
        <p className="sm muted bstdesc">
          {traduz(
            'De tempos em tempos (immersion/kit/passage), só no Épico e no Equilibrado. O som só toca com a trilha do mundo.',
          )}
        </p>
        <div className="bstgrade">
          {[0, 1, 2].map((n) => (
            <button
              key={n}
              type="button"
              className="btn sec m"
              data-bst={'passa' + n}
              onClick={() => chamaPassagem({ qual: n })}
            >
              {traduz('Passagem {{n}}', { n: n + 1 })}
            </button>
          ))}
        </div>
      </section>
      <GrupoDeGatilhos g={TELA_CHEIA} />
      <GrupoDeGatilhos g={AVISOS} />
      <GrupoDeGatilhos g={JANELAS} />
      <section className="fld" aria-labelledby="bstEst" data-monta>
        <h3 className="flb" id="bstEst">
          {traduz('Estados e texto')}
        </h3>
        <p className="sm muted bstdesc">
          {traduz(
            'Carregando (Carregando, CarregandoLista), lista vazia (Vazio, com as frases do tema) e os modos de revelaTexto(), o texto que aparece aos poucos.',
          )}
        </p>
        <div className="bstgrade">
          <button
            type="button"
            className="btn sec m"
            data-bst="carrega"
            aria-pressed={carrega}
            onClick={() => setCarrega((c) => !c)}
          >
            {traduz('Carregando')}
          </button>
        </div>
        {carrega && <Carregando className="bstcarrega" />}
        <Vazio chave="bestiario">{traduz('Nada aqui ainda. Assim fica um lugar vazio.')}</Vazio>
        <Revelacoes />
      </section>
      <section className="fld" aria-labelledby="bstSom" data-monta>
        <h3 className="flb" id="bstSom">
          {traduz('Sons')}
        </h3>
        <p className="sm muted bstdesc">
          {traduz(
            'som(nome): sintetizados com WebAudio, sem arquivo, no timbre do estilo do tema. Seguem o som ligado.',
          )}
        </p>
        <div className="bstgrade">
          {SONS.map((x) => (
            <button key={x} type="button" className="fchip" data-bst-som={x} onClick={() => som(x)}>
              {x}
            </button>
          ))}
        </div>
      </section>
      <section className="fld" aria-labelledby="bstMurmurio" data-monta>
        <h3 className="flb" id="bstMurmurio">
          {traduz('Murmúrio')}
        </h3>
        <p className="sm muted bstdesc">
          {traduz(
            'murmura(momento) (immersion/murmur): a voz sem palavras do tema, por formantes e eco, no crítico, na falha crítica e nos Momentos do mestre (menos a mensagem). Segue o som ligado; aqui toca mesmo com o murmúrio desligado em Imersão.',
          )}
        </p>
        <div className="bstgrade">
          {MOMENTOS_DO_MURMURIO.map((x) => (
            <button
              key={x}
              type="button"
              className="btn sec m"
              data-bst-murmurio={x}
              onClick={() => murmura(x, { forca: true })}
            >
              {ROTULO_DO_MURMURIO[x]}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
