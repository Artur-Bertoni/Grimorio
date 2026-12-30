import { t } from '@/shared/i18n/i18n'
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
import { gruposDeTemas } from '@/theme/seasons'
import { nomeDosFestivos, opcoesDeTema, useSouAdmin } from '@/theme/season-texts'
import { TEMAS } from '@/theme/themes'
import { Capa } from '@/features/campaigns/CampaignList'
import { ColunaComPrevia } from './column-preview'
import { CanalDoDiscord } from './DiscordChannel'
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
      setErro(t('A {{x}} precisa de um nome.', { x: V('campanha').toLowerCase() }))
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
      <span className="flb">{t('Identificação')}</span>
      <div className="campos2">
        <Campo
          id="caNome"
          className="rotulo cresce"
          rotulo={t('Nome')}
          obrig
          valor={nome}
          erro={erro}
          muda={setNome}
          aoEnter={grava}
        />
        <Campo
          id="caSis"
          className="rotulo cresce"
          rotulo={t('Sistema de regras')}
          valor={sistema}
          muda={setSistema}
          aoEnter={grava}
        />
      </div>
      <p className="sm muted">{t('Tudo aqui salva sozinho.')}</p>
    </div>
  )
}

function CapaDaCampanha({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))

  function grava(rel: string): void {
    api('/api/campanhas/' + cid, { method: 'PUT', body: { capa: rel } })
      .then(() => recarregaSessao())
      .then(() => aviso(rel ? t('Capa salva') : t('Capa tirada'), 'ok'))
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
  }

  if (!c) return null
  return (
    <div className="fld" data-monta>
      <span className="flb">{t('Capa')}</span>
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
            {t('Escolher imagem')}
          </button>
          {c.capa && (
            <button type="button" className="btn sec" id="caCapaTira" onClick={() => grava('')}>
              {t('Tirar a capa')}
            </button>
          )}
        </div>
      </div>
      <p className="sm muted">
        {t('Aparece no cartão da {{campanha}}. Imagem larga (16:9) fica melhor.', { campanha: vmin('campanha') })}
      </p>
    </div>
  )
}

function escolheTema(k: string): void {
  salvarMesa({ tema: k })
  aviso(k ? t('Tema sugerido: {{nome}}', { nome: TEMAS[k]?.nome ?? k }) : t('Sem tema sugerido'), 'ok')
}

function TemaSugerido() {
  const id = useId()
  const tema = useApp((e) => e.mesa?.tema ?? '')
  const opcoes = opcoesDeTema(useSouAdmin(), tema)

  return (
    <div className="fld" data-monta>
      <span className="flb" id={id}>
        {t('Tema sugerido')}
      </span>
      <select
        id="caTema"
        className="inp campo-medio"
        aria-labelledby={id}
        value={tema}
        onChange={(e) => escolheTema(e.target.value)}
      >
        <option value="">{t('sem sugestão')}</option>
        {gruposDeTemas(nomeDosFestivos()).map(({ id: grupo, nome, ks }) => (
          <optgroup key={grupo} label={nome}>
            {opcoes
              .filter((x) => ks.includes(x.id))
              .map((x) => (
                <option key={x.id} value={x.id} disabled={x.trancado}>
                  {x.nome}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
      <p className="sm muted">{t('Cada pessoa escolhe se usa.')}</p>
    </div>
  )
}

function Pacote({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const [substituir, setSubstituir] = useState(false)

  function exporta(): void {
    const h = tarefaLonga(t('Exportando o pacote'), t('Preparando o pacote…'))
    baixarComProgresso('/api/c/' + cid + '/pacote', 'campanha-' + cid + '.zip', h)
      .then((n) => h.fim(t('Pacote exportado ({{mb}}).', { mb: mb(n) }), 'ok'))
      .catch((e: unknown) =>
        h.fim(t('A exportação falhou: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }), 'erro'),
      )
  }

  async function importa(): Promise<void> {
    const [f] = await escolherArquivos({ aceita: '.zip', um: true })
    if (!f) return
    const fd = new FormData()
    fd.append('arquivo', f)
    fd.append('substituir', substituir ? 'true' : 'false')
    const h = tarefaLonga(t('Importando o pacote'), f.name)
    try {
      const r = await upload<ResultadoPacote>(
        '/api/c/' + cid + '/pacote',
        fd,
        h.envio(t('Enviando {{name}}', { name: f.name }), t('Pacote enviado. Preparando tudo…')),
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
      h.fim(t('A importação falhou: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }), 'erro')
    }
  }

  return (
    <div className="fld" data-monta>
      <span className="flb">{t('Pacote da {{campanha}}', { campanha: vmin('campanha') })}</span>
      <div className="addrow">
        <button type="button" className="btn sec" id="caExp" onClick={exporta}>
          {t('Exportar pacote')}
        </button>
        <button
          type="button"
          className="btn sec"
          id="caImp"
          onClick={() => {
            importa().catch(() => undefined)
          }}
        >
          {t('Importar pacote')}
        </button>
        <label className="sw">
          <input
            type="checkbox"
            role="switch"
            id="caSub"
            checked={substituir}
            onChange={(e) => setSubstituir(e.target.checked)}
          />
          <span>{t('Substituir guia e mesa ao importar')}</span>
        </label>
      </div>
      <p className="sm muted">
        {t(
          'O pacote leva a {{campanha}} inteira, com livros, trilha e imagens. Sem substituir, a importação traz só os arquivos e as fichas.',
          { campanha: vmin('campanha') },
        )}
      </p>
    </div>
  )
}

function ZonaDeRisco({ cid }: Readonly<{ cid: number }>) {
  const { V, vmin } = useVocab()

  async function apaga(): Promise<void> {
    const sim = await confirmar(t('Tudo da {{campanha}} será apagado para sempre.', { campanha: vmin('campanha') }), {
      titulo: t('Apagar a {{x}} inteira?', { x: V('campanha').toLowerCase() }),
      sim: t('Apagar para sempre'),
      detalhe: t('Se quiser guardar uma cópia, exporte o pacote antes.'),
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
      <span className="flb">{t('Zona de risco')}</span>
      <div className="addrow">
        <button
          type="button"
          className="btn dang"
          id="caDel"
          onClick={() => {
            apaga().catch(() => undefined)
          }}
        >
          {t('Apagar esta {{campanha}}', { campanha: vmin('campanha') })}
        </button>
      </div>
      <p className="sm muted">
        {t('Apaga tudo da {{campanha}}. Não dá para desfazer.', { campanha: vmin('campanha') })}
      </p>
    </div>
  )
}

const PREVIA = () => t('Como aparece no Descobrir')

export function GeralDaCampanha({ cid }: Readonly<{ cid: number }>) {
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))
  return (
    <ColunaComPrevia rotulo={PREVIA()} previa={<PreviaDoDescobrir cid={cid} r={rascunhoDe(c)} />}>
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
    <ColunaComPrevia rotulo={PREVIA()} previa={<PreviaDoDescobrir cid={cid} r={r} />}>
      <Divulgacao cid={cid} r={r} setR={setR} />
      <CanalDoDiscord cid={cid} />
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
  if (fase === 'erro') return <p className="muted sm">{t('Não consegui abrir agora. Tente de novo em instantes.')}</p>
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
