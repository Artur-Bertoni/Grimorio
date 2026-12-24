import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Abre, Cabeca, Campo } from '@/shared/ui/page'
import { Paginas } from '@/shared/ui/pagination'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { IMG } from '@/shared/lib/media'
import { resumoPacote, type ResultadoPacote } from './package'
import { lojaApp, recarregaSessao, useApp, useVocab, type Campanha } from '@/shared/state/state'
import { inicial } from '@/shared/lib/text'
import { escolherArquivos, upload } from '@/shared/lib/transfer'
import { tarefaLonga } from '@/shared/layers/task'
import { VOCAB_PADRAO } from '@/shared/lib/vocab'
import { navega, useRota } from '@/shared/navigation/navigation'
import { SubNav, useDirecaoSub } from '@/shared/ui/subnav'
import { Descobrir } from './Discover'
import { Troca } from '@/shared/ui/stage'
import type { Direcao, Rota } from '@/shared/navigation/routes'
import { aviso } from '@/shared/layers/layers'
import { som } from '@/motion/sounds'

const POR_PAGINA = 12
const ESQUELETOS = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6']
let paginaGuardada = 0

function capaUrl(c: Campanha): string {
  return c.capa ? IMG(c.capa, 'mini', c.id) : ''
}

function linhaDaSessao(txt: string | null | undefined): string {
  let s: { n?: number; rotulo?: string; tipo?: string; titulo?: string } | null
  try {
    s = txt ? JSON.parse(txt) : null
  } catch {
    s = null
  }
  if (!s?.n) return ''
  const rot = s.rotulo || VOCAB_PADRAO.sessao
  return (s.tipo === 'proxima' ? 'Próxima: ' : 'Última: ') + rot + ' ' + s.n + (s.titulo ? ' · ' + s.titulo : '')
}

function chaveDoTexto(t: string): string {
  const v = t.trim()
  const m = /[?&]convite=([^&\s]+)/.exec(v)
  if (m?.[1]) return decodeURIComponent(m[1])
  const fim = /\/([A-Za-z0-9]{10,})\s*$/.exec(v)
  return fim?.[1] ?? v
}

export function rotaDeEntrada(c: Pick<Campanha, 'id' | 'papel'>): Rota {
  return c.papel === 'MESTRE'
    ? { tela: 'campanha', cid: c.id, view: 'home', sub: '', extra: '' }
    : { tela: 'campanha', cid: c.id, view: 'mesa', sub: 'resumos', extra: '' }
}

export function Capa({ c }: Readonly<{ c: Campanha }>) {
  const url = capaUrl(c)
  return (
    <span className={'ccimg' + (url ? '' : ' sem')}>
      {url ? (
        <img src={url} alt="" loading="lazy" />
      ) : (
        <span className="ccini" aria-hidden="true">
          {inicial(c.nome)}
        </span>
      )}
    </span>
  )
}

function Cartao({ c }: Readonly<{ c: Campanha }>) {
  const mestre = c.papel === 'MESTRE'
  const sessao = linhaDaSessao(c.sessao)
  return (
    <button
      type="button"
      className={'ccard' + (c.arquivada ? ' arq' : '')}
      data-monta
      data-entrar={c.id}
      onClick={() => navega(rotaDeEntrada(c))}
    >
      <Capa c={c} />
      <span className="ccb">
        <span className="sr-only">Abrir </span>
        <b>{c.nome}</b>
        <span className="ccsis">{c.sistema || 'sem sistema definido'}</span>
        {sessao && <span className="ccses">{sessao}</span>}
        <span className="ccft">
          <span className={'chip' + (mestre ? ' g' : '')}>{mestre ? 'você mestra' : 'você joga'}</span>
          {c.arquivada && <span className="chip">arquivada</span>}
        </span>
      </span>
    </button>
  )
}

type Modelo = { id: string; nome: string; sistema?: string; descricao?: string; temCapa?: boolean }

let modelosGuardados: Promise<Modelo[]> | null = null

function carregaModelos(): Promise<Modelo[]> {
  modelosGuardados ??= api<Modelo[]>('/api/modelos')
    .then((l) => (Array.isArray(l) ? l : []))
    .catch(() => {
      modelosGuardados = null
      return []
    })
  return modelosGuardados
}

function useModelos(): Modelo[] {
  const [lista, setLista] = useState<Modelo[]>([])
  useEffect(() => {
    let vale = true
    carregaModelos()
      .then((l) => {
        if (vale) setLista(l)
      })
      .catch(() => undefined)
    return () => {
      vale = false
    }
  }, [])
  return lista
}

type PropsOrigem = {
  valor: string
  escolhido: string
  escolhe: (v: string) => void
  titulo: string
  desc?: string
  sistema?: string
  chip?: string
  img?: ReactNode
}

function Origem({ valor, escolhido, escolhe, titulo, desc, sistema, chip, img }: Readonly<PropsOrigem>) {
  return (
    <label className="origem">
      <input type="radio" name="ncOrigem" value={valor} checked={escolhido === valor} onChange={() => escolhe(valor)} />
      <span className="origimg" aria-hidden="true">
        {img}
      </span>
      <span className="origtx">
        {chip && <span className="chip">{chip}</span>}
        <b>{titulo}</b>
        {sistema && <span className="origsis">{sistema}</span>}
        {desc && <span className="origds">{desc}</span>}
      </span>
    </label>
  )
}

function Origens({
  modelos,
  escolhido,
  escolhe,
}: Readonly<{ modelos: Modelo[]; escolhido: string; escolhe: (v: string) => void }>) {
  const { vmin } = useVocab()
  return (
    <fieldset className="origens">
      <legend className="frotx">Como começar</legend>
      <div className="origgrid">
        <Origem
          valor="branco"
          escolhido={escolhido}
          escolhe={escolhe}
          titulo="Em branco"
          desc="Comece do zero, com os primeiros passos guiados."
          img={<span className="ccini">+</span>}
        />
        {modelos.map((m) => (
          <Origem
            key={m.id}
            valor={'m:' + m.id}
            escolhido={escolhido}
            escolhe={escolhe}
            titulo={m.nome}
            chip="modelo"
            sistema={m.sistema}
            desc={m.descricao}
            img={
              m.temCapa ? (
                <img src={'/api/modelos/' + encodeURIComponent(m.id) + '/capa'} alt="" loading="lazy" />
              ) : (
                <span className="ccini">{inicial(m.nome)}</span>
              )
            }
          />
        ))}
        <Origem
          valor="pacote"
          escolhido={escolhido}
          escolhe={escolhe}
          titulo="De um pacote"
          desc={'Um .zip exportado de outra ' + vmin('campanha') + '.'}
          img={<span className="ccini">.zip</span>}
        />
      </div>
      {modelos.length > 0 && <p className="dica">Depois de criada, a {vmin('campanha')} é toda sua para editar.</p>}
    </fieldset>
  )
}

type Criada = { id: number }

async function preencheCriada(
  r: Criada,
  origem: string,
  pacote: File | null,
  h: ReturnType<typeof tarefaLonga>,
): Promise<{ msg: string; falhou: boolean }> {
  try {
    if (origem.startsWith('m:')) {
      h.passo('Montando a partir do modelo…', null)
      const imp = await api<ResultadoPacote>('/api/c/' + r.id + '/modelo/' + encodeURIComponent(origem.slice(2)), {
        method: 'POST',
      })
      return { msg: resumoPacote(imp), falhou: false }
    }
    if (!pacote) return { msg: '', falhou: false }
    const fd = new FormData()
    fd.append('arquivo', pacote)
    fd.append('substituir', 'true')
    const imp = await upload<ResultadoPacote>(
      '/api/c/' + r.id + '/pacote',
      fd,
      h.envio('Enviando ' + pacote.name, 'Pacote enviado. Preparando tudo…'),
    )
    return { msg: resumoPacote(imp), falhou: false }
  } catch (e) {
    const oque = origem.startsWith('m:') ? 'o modelo não entrou' : 'o pacote falhou'
    return { msg: 'A campanha foi criada, mas ' + oque + ': ' + mensagemDeErro(e), falhou: true }
  }
}

function CriarCampanha({ aoCriar }: Readonly<{ aoCriar: (id: number) => void }>) {
  const [nome, setNome] = useState('')
  const [sistema, setSistema] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [origem, setOrigem] = useState('branco')
  const [pacote, setPacote] = useState<File | null>(null)
  const campo = useRef<HTMLInputElement>(null)
  const botaoPacote = useRef<HTMLButtonElement>(null)
  const sistemaAuto = useRef('')
  const modelos = useModelos()
  const vale = origem.startsWith('m:') && !modelos.some((m) => 'm:' + m.id === origem) ? 'branco' : origem

  function escolhe(v: string): void {
    setOrigem(v)
    const m = modelos.find((x) => 'm:' + x.id === v)
    if (!sistema.trim() || sistema === sistemaAuto.current) {
      sistemaAuto.current = m?.sistema ?? ''
      setSistema(sistemaAuto.current)
    }
  }

  async function escolhePacote(): Promise<void> {
    const fs = await escolherArquivos({ aceita: '.zip', um: true })
    if (fs[0]) setPacote(fs[0])
  }

  async function cria(): Promise<void> {
    if (!nome.trim()) {
      setErro('Dê um nome à campanha.')
      campo.current?.focus()
      return
    }
    if (vale === 'pacote' && !pacote) {
      aviso('Escolha o pacote .zip, ou outra forma de começar.', 'aviso')
      botaoPacote.current?.focus()
      return
    }
    setOcupado(true)
    const h = vale === 'branco' ? null : tarefaLonga('Criando a campanha', 'Criando “' + nome.trim() + '”…')
    let r: Criada
    try {
      r = await api<Criada>('/api/campanhas', { method: 'POST', body: { nome, sistema } })
    } catch (e) {
      setOcupado(false)
      if (h) h.fim('Não consegui criar a campanha: ' + mensagemDeErro(e), 'erro')
      else aviso(mensagemDeErro(e), 'erro')
      return
    }
    const fim = h ? await preencheCriada(r, vale, pacote, h) : null
    await recarregaSessao().catch(() => undefined)
    if (!h || !fim) {
      aoCriar(r.id)
      return
    }
    if (fim.falhou) h.fim(fim.msg, 'aviso', null, () => aoCriar(r.id))
    else h.fim('Campanha criada. ' + fim.msg + '.', 'ok', null, () => aoCriar(r.id))
  }

  return (
    <section className="caixa" aria-labelledby="cxCriarT">
      <h2 className="flb" id="cxCriarT">
        Criar uma campanha
      </h2>
      <div className="form">
        <Campo
          rotulo="Nome da campanha"
          obrig
          valor={nome}
          muda={(v) => {
            setNome(v)
            setErro('')
          }}
          erro={erro}
          placeholder="A Maldição de Strahd, Mesa de sexta…"
          campoRef={campo}
          aoEnter={cria}
        />
        <Campo
          rotulo="Sistema de regras"
          valor={sistema}
          muda={setSistema}
          dica="Opcional."
          placeholder="D&D 5e, Call of Cthulhu, Pathfinder…"
          aoEnter={cria}
        />
        <Origens modelos={modelos} escolhido={vale} escolhe={escolhe} />
        {vale === 'pacote' && (
          <div className="linha">
            <button
              ref={botaoPacote}
              type="button"
              className="btn sec m"
              id="ncPac"
              onClick={() => {
                escolhePacote().catch(() => undefined)
              }}
            >
              Escolher pacote (.zip)
            </button>
            <output className="sm muted" id="ncPacNome">
              {pacote?.name ?? 'Nenhum pacote escolhido'}
            </output>
          </div>
        )}
        <div className="linha">
          <button
            type="button"
            className="btn"
            id="ncGo"
            disabled={ocupado}
            aria-busy={ocupado || undefined}
            onClick={() => {
              cria().catch(() => undefined)
            }}
          >
            {ocupado ? 'Criando…' : 'Criar campanha'}
          </button>
        </div>
      </div>
    </section>
  )
}

function EntrarComConvite({ aoEntrar }: Readonly<{ aoEntrar: (id: number) => void }>) {
  const [chave, setChave] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const campo = useRef<HTMLInputElement>(null)

  async function entra(): Promise<void> {
    const k = chaveDoTexto(chave)
    if (!k) {
      setErro('Cole a chave ou o link que quem mestra te passou.')
      campo.current?.focus()
      return
    }
    setOcupado(true)
    try {
      const c = await api<{ id: number; nome: string }>('/api/convites/' + encodeURIComponent(k), { method: 'POST' })
      aviso('Você entrou em ' + c.nome)
      await recarregaSessao()
      aoEntrar(c.id)
    } catch (e) {
      setOcupado(false)
      setErro(mensagemDeErro(e))
      campo.current?.focus()
    }
  }

  return (
    <section className="caixa" aria-labelledby="cxEntrarT">
      <h2 className="flb" id="cxEntrarT">
        Entrar numa campanha existente
      </h2>
      <div className="form">
        <Campo
          rotulo="Chave ou link do convite"
          obrig
          valor={chave}
          muda={(v) => {
            setChave(v)
            setErro('')
          }}
          dica="Peça a quem mestra a campanha."
          erro={erro}
          campoRef={campo}
          aoEnter={entra}
        />
        <div className="linha">
          <button type="button" className="btn" disabled={ocupado} aria-busy={ocupado || undefined} onClick={entra}>
            Entrar
          </button>
        </div>
      </div>
    </section>
  )
}

function Esqueleto() {
  return (
    <>
      <Cabeca eyebrow="Grimório" titulo="Suas campanhas" />
      <div className="campgrid" aria-busy="true" aria-label="Carregando as campanhas">
        {ESQUELETOS.map((id) => (
          <div key={id} className="ccard esqueleto" data-monta aria-hidden="true" />
        ))}
      </div>
    </>
  )
}

function Lista({ abas }: Readonly<{ abas: ReactNode }>) {
  const campanhas = useApp((e) => e.campanhas)
  const { vmin } = useVocab()
  const [pagina, setPagina] = useState(() => paginaGuardada)
  const [dirPag, setDirPag] = useState<Direcao>({ tipo: 'nenhuma' })
  const [aberta, setAberta] = useState<'' | 'criar' | 'entrar'>('')

  const vai = (id: number) => {
    const c = lojaApp.get().campanhas.find((x) => x.id === id)
    navega(rotaDeEntrada(c ?? { id, papel: 'JOGADOR' }))
  }

  if (!campanhas.length) {
    return (
      <>
        <p className="eyebrow">Grimório</p>
        <h1 className="page" tabIndex={-1}>
          Comece pela sua campanha
        </h1>
        <p className="lead">Crie a sua, entre numa com o convite de quem mestra ou procure uma aberta em Descobrir.</p>
        {abas}
        <div className="campforms">
          <div data-monta>
            <CriarCampanha aoCriar={vai} />
          </div>
          <div data-monta>
            <EntrarComConvite aoEntrar={vai} />
          </div>
        </div>
      </>
    )
  }

  const n = Math.ceil(campanhas.length / POR_PAGINA)
  const p = Math.min(pagina, n - 1)
  const itens = campanhas.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA)

  function trocaPagina(nova: number): void {
    setDirPag({ tipo: 'lado', sinal: nova > p ? 1 : -1 })
    setPagina(nova)
    paginaGuardada = nova
    som('pagina')
  }

  function alterna(qual: 'criar' | 'entrar'): void {
    setAberta((a) => (a === qual ? '' : qual))
  }

  return (
    <>
      <Cabeca eyebrow="Grimório" titulo={'Suas ' + vmin('campanhas')}>
        <div className="linha">
          <button
            type="button"
            className="btn"
            id="ncAbreCriar"
            aria-expanded={aberta === 'criar'}
            onClick={() => alterna('criar')}
          >
            + Nova campanha
          </button>
          <button
            type="button"
            className="btn sec"
            id="ncAbreEntrar"
            aria-expanded={aberta === 'entrar'}
            onClick={() => alterna('entrar')}
          >
            Entrar com convite
          </button>
        </div>
      </Cabeca>
      {abas}
      <div className="campforms">
        <Abre aberto={aberta === 'criar'}>
          <CriarCampanha aoCriar={vai} />
        </Abre>
        <Abre aberto={aberta === 'entrar'}>
          <EntrarComConvite aoEntrar={vai} />
        </Abre>
      </div>
      <Troca chave={'p' + p} dir={dirPag} modo="parte">
        <div className="campgrid">
          {itens.map((c) => (
            <Cartao key={c.id} c={c} />
          ))}
        </div>
      </Troca>
      <Paginas
        nome="campanhas"
        pagina={p}
        n={n}
        total={campanhas.length}
        por={POR_PAGINA}
        rotulo="Páginas das suas campanhas"
        vai={trocaPagina}
      />
    </>
  )
}

const ABAS = ['minhas', 'descobrir'] as const

function AbasDasCampanhas({ atual }: Readonly<{ atual: string }>) {
  const { Vm } = useVocab()
  return (
    <div data-monta>
      <SubNav
        rotulo={Vm('campanhas')}
        itens={[
          { id: 'minhas', rotulo: 'Minhas ' + Vm('campanhas').toLowerCase() },
          { id: 'descobrir', rotulo: 'Descobrir' },
        ]}
        atual={atual}
        traco="traco-camp"
        dado="camptab"
        vai={(k) =>
          navega(k === 'descobrir' ? { tela: 'campanhas', sub: 'descobrir' } : { tela: 'campanhas' }, {
            manterRolagem: true,
          })
        }
      />
    </div>
  )
}

export function Campanhas() {
  const carregando = useApp((e) => e.fase === 'carregando')
  const { vmin } = useVocab()
  const rota = useRota()
  const atual = rota.tela === 'campanhas' && rota.sub === 'descobrir' ? 'descobrir' : 'minhas'
  const dir = useDirecaoSub(ABAS, atual)
  const abas = <AbasDasCampanhas atual={atual} />
  if (atual === 'descobrir') {
    return (
      <>
        <Cabeca eyebrow="Grimório" titulo={'Descobrir ' + vmin('campanhas')} />
        {abas}
        <Troca chave="descobrir" dir={dir} modo="parte">
          <div>
            <Descobrir />
          </div>
        </Troca>
      </>
    )
  }
  return (
    <Troca chave={carregando ? 'esqueleto' : 'lista'} dir={dir} modo="parte">
      {carregando ? <Esqueleto /> : <Lista abas={abas} />}
    </Troca>
  )
}
