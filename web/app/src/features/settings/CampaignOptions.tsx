import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { Campo } from '@/shared/ui/page'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { carregaGuia, lojaGuia, mudaCampanha, useGuia } from '@/shared/state/guide'
import { CarregandoLista } from '@/shared/ui/loading'
import { carregaCatalogo } from '@/shared/state/catalog'
import { resumoPacote, type ResultadoPacote } from '@/features/campaigns/package'
import { marcaErro, marcaSalvando, marcaSalvo } from '@/shared/state/saving'
import {
  campanhaAtual,
  publicaCampanhaNaMesa,
  recarregaCampanha,
  recarregaSessao,
  salvarMesa,
  useApp,
  useVocab,
} from '@/shared/state/state'
import { baixarComProgresso, escolherArquivos, mb, upload } from '@/shared/lib/transfer'
import { escolherImagem } from '@/shared/forms/image-picker'
import { confirmar } from '@/shared/layers/confirm'
import { focar } from '@/shared/layers/focus'
import { aviso } from '@/shared/layers/layers'
import { tarefaLonga } from '@/shared/layers/task'
import { ESTILOS, TEMAS } from '@/theme/themes'
import { Capa } from '@/features/campaigns/CampaignList'
import { ColunaComPrevia } from './column-preview'
import { Divulgacao, PreviaDoDescobrir, rascunhoDe } from './Divulgation'
import { NomeDaIa } from './AiName'
import { OpcoesDaBusca } from './SearchOptions'
import { Vocabulario } from './Vocabulary'

function Identificacao({ cid }: Readonly<{ cid: number }>) {
  const { V } = useVocab()
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))
  const [nome, setNome] = useState(c?.nome ?? '')
  const [sistema, setSistema] = useState(c?.sistema ?? '')
  const [erro, setErro] = useState('')
  const gravado = useRef((c?.nome ?? '') + '\u0000' + (c?.sistema ?? ''))

  function grava(): void {
    const n = nome.trim()
    const s = sistema.trim()
    const agora = n + '\u0000' + s
    if (agora === gravado.current) return
    if (!n) {
      setErro('A ' + V('campanha').toLowerCase() + ' precisa de um nome.')
      requestAnimationFrame(() => focar(document.getElementById('caNome')))
      return
    }
    setErro('')
    marcaSalvando()
    api('/api/campanhas/' + cid, { method: 'PUT', body: { nome: n, sistema: s } })
      .then(() => {
        gravado.current = agora
        if (lojaGuia.get().guia) {
          mudaCampanha((x) => ({ ...x, titulo: n, sistema: s }))
          publicaCampanhaNaMesa()
        }
        marcaSalvo()
        return recarregaSessao()
      })
      .catch((e: unknown) => {
        marcaErro()
        aviso(mensagemDeErro(e), 'erro')
      })
  }

  return (
    <div className="fld" data-monta onBlur={grava}>
      <span className="flb">Identificação</span>
      <div className="campos2">
        <Campo
          id="caNome"
          className="rotulo cresce"
          rotulo="Nome"
          obrig
          valor={nome}
          erro={erro}
          muda={setNome}
          aoEnter={grava}
        />
        <Campo
          id="caSis"
          className="rotulo cresce"
          rotulo="Sistema de regras"
          valor={sistema}
          muda={setSistema}
          aoEnter={grava}
        />
      </div>
      <p className="sm muted">Tudo aqui salva sozinho.</p>
    </div>
  )
}

function CapaDaCampanha({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))

  function grava(rel: string): void {
    api('/api/campanhas/' + cid, { method: 'PUT', body: { capa: rel } })
      .then(() => recarregaSessao())
      .then(() => aviso(rel ? 'Capa salva' : 'Capa tirada', 'ok'))
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
  }

  if (!c) return null
  return (
    <div className="fld" data-monta>
      <span className="flb">Capa</span>
      <div className="capapick">
        <Capa c={c} />
        <div className="addrow">
          <button
            type="button"
            className="btn sec"
            id="caCapaEsc"
            onClick={(e) => {
              escolherImagem(c.capa ?? '', { origem: e.currentTarget })
                .then((rel) => {
                  if (rel !== null) grava(rel)
                })
                .catch(() => undefined)
            }}
          >
            Escolher imagem
          </button>
          {c.capa && (
            <button type="button" className="btn sec" id="caCapaTira" onClick={() => grava('')}>
              Tirar a capa
            </button>
          )}
        </div>
      </div>
      <p className="sm muted">Aparece no cartão da {vmin('campanha')}. Imagem larga (16:9) fica melhor.</p>
    </div>
  )
}

function escolheTema(k: string): void {
  salvarMesa({ tema: k })
  aviso(k ? 'Tema sugerido: ' + (TEMAS[k]?.nome ?? k) : 'Sem tema sugerido', 'ok')
}

function TemaSugerido() {
  const id = useId()
  const tema = useApp((e) => e.mesa?.tema ?? '')

  return (
    <div className="fld" data-monta>
      <span className="flb" id={id}>
        Tema sugerido
      </span>
      <select
        id="caTema"
        className="inp campo-medio"
        aria-labelledby={id}
        value={tema}
        onChange={(e) => escolheTema(e.target.value)}
      >
        <option value="">sem sugestão</option>
        {Object.entries(ESTILOS).map(([est, e]) => {
          const ks = Object.keys(TEMAS).filter((k) => TEMAS[k]?.estilo === est)
          if (!ks.length) return null
          return (
            <optgroup key={est} label={e.nome}>
              {ks.map((k) => (
                <option key={k} value={k}>
                  {TEMAS[k]?.nome}
                </option>
              ))}
            </optgroup>
          )
        })}
      </select>
      <p className="sm muted">Cada pessoa escolhe se usa.</p>
    </div>
  )
}

function Pacote({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const [substituir, setSubstituir] = useState(false)

  function exporta(): void {
    const h = tarefaLonga('Exportando o pacote', 'Preparando o pacote…')
    baixarComProgresso('/api/c/' + cid + '/pacote', 'campanha-' + cid + '.zip', h)
      .then((n) => h.fim('Pacote exportado (' + mb(n) + ').', 'ok'))
      .catch((e: unknown) => h.fim('A exportação falhou: ' + mensagemDeErro(e), 'erro'))
  }

  async function importa(): Promise<void> {
    const [f] = await escolherArquivos({ aceita: '.zip', um: true })
    if (!f) return
    const fd = new FormData()
    fd.append('arquivo', f)
    fd.append('substituir', substituir ? 'true' : 'false')
    const h = tarefaLonga('Importando o pacote', f.name)
    try {
      const r = await upload<ResultadoPacote>(
        '/api/c/' + cid + '/pacote',
        fd,
        h.envio('Enviando ' + f.name, 'Pacote enviado. Preparando tudo…'),
      )
      carregaCatalogo(cid, true).catch(() => undefined)
      h.fim(
        resumoPacote(r) + '.',
        'ok',
        null,
        r?.guia
          ? () => {
              recarregaCampanha().catch(() => undefined)
            }
          : undefined,
      )
    } catch (e) {
      h.fim('A importação falhou: ' + mensagemDeErro(e), 'erro')
    }
  }

  return (
    <div className="fld" data-monta>
      <span className="flb">Pacote da {vmin('campanha')}</span>
      <div className="addrow">
        <button type="button" className="btn sec" id="caExp" onClick={exporta}>
          Exportar pacote
        </button>
        <button
          type="button"
          className="btn sec"
          id="caImp"
          onClick={() => {
            importa().catch(() => undefined)
          }}
        >
          Importar pacote
        </button>
        <label className="sw">
          <input
            type="checkbox"
            role="switch"
            id="caSub"
            checked={substituir}
            onChange={(e) => setSubstituir(e.target.checked)}
          />
          <span>Substituir guia e mesa ao importar</span>
        </label>
      </div>
      <p className="sm muted">
        O pacote leva a {vmin('campanha')} inteira, com livros, trilha e imagens. Sem substituir, a importação traz só
        os arquivos e as fichas.
      </p>
    </div>
  )
}

function ZonaDeRisco({ cid }: Readonly<{ cid: number }>) {
  const { V, vmin } = useVocab()

  async function apaga(): Promise<void> {
    const sim = await confirmar('Tudo da ' + vmin('campanha') + ' será apagado para sempre.', {
      titulo: 'Apagar a ' + V('campanha').toLowerCase() + ' inteira?',
      sim: 'Apagar para sempre',
      detalhe: 'Se quiser guardar uma cópia, exporte o pacote antes.',
      perigo: true,
    })
    if (!sim) return
    try {
      await api('/api/campanhas/' + cid, { method: 'DELETE' })
      navega({ tela: 'campanhas' })
      recarregaSessao().catch(() => undefined)
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  return (
    <div className="fld" data-monta>
      <span className="flb">Zona de risco</span>
      <div className="addrow">
        <button
          type="button"
          className="btn dang"
          id="caDel"
          onClick={() => {
            apaga().catch(() => undefined)
          }}
        >
          Apagar esta {vmin('campanha')}
        </button>
      </div>
      <p className="sm muted">Apaga tudo da {vmin('campanha')}. Não dá para desfazer.</p>
    </div>
  )
}

const PREVIA = 'Como aparece no Descobrir'

export function GeralDaCampanha({ cid }: Readonly<{ cid: number }>) {
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))
  return (
    <ColunaComPrevia rotulo={PREVIA} previa={<PreviaDoDescobrir cid={cid} r={rascunhoDe(c)} />}>
      <Identificacao cid={cid} />
      <CapaDaCampanha cid={cid} />
      <TemaSugerido />
    </ColunaComPrevia>
  )
}

export function DivulgacaoDaCampanha({ cid }: Readonly<{ cid: number }>) {
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))
  const [r, setR] = useState(() => rascunhoDe(c))
  return (
    <ColunaComPrevia rotulo={PREVIA} previa={<PreviaDoDescobrir cid={cid} r={r} />}>
      <Divulgacao cid={cid} r={r} setR={setR} />
    </ColunaComPrevia>
  )
}

function ComOGuia({
  cid,
  carrega = true,
  children,
}: Readonly<{ cid: number; carrega?: boolean; children: ReactNode }>) {
  const fase = useGuia((e) => (e.cid === cid ? e.fase : 'fora'))
  useEffect(() => {
    const c = campanhaAtual()
    if (carrega && c && fase === 'fora') carregaGuia(cid, c).catch(() => undefined)
  }, [cid, fase, carrega])
  if (fase === 'pronto') return children
  if (fase === 'erro') return <p className="muted sm">Não consegui abrir agora. Tente de novo em instantes.</p>
  return <CarregandoLista />
}

export function AvancadoDaCampanha({ cid }: Readonly<{ cid: number }>) {
  const iaLigada = useApp((e) => !!e.eu?.iaConfigurada)
  return (
    <>
      <ComOGuia cid={cid}>
        <Vocabulario />
      </ComOGuia>
      <div className="ajpilha">
        <ComOGuia cid={cid} carrega={false}>
          <OpcoesDaBusca />
        </ComOGuia>
        {iaLigada && <NomeDaIa />}
        <Pacote cid={cid} />
      </div>
      <ZonaDeRisco cid={cid} />
    </>
  )
}
