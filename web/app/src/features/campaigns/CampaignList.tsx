import { CarregandoLista } from '@/shared/ui/loading'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Abre, Cabeca, Campo } from '@/shared/ui/page'
import { Paginas } from '@/shared/ui/pagination'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { IMG } from '@/shared/lib/media'
import { comecaEssencial } from '@/shared/state/parts'
import { EscolheModo, type ModoDaCampanha } from './campaign-parts'
import { resumoPacote, type ResultadoPacote } from './package'
import { lojaApp, recarregaSessao, useApp, useVocab, type Campanha } from '@/shared/state/state'
import { inicial } from '@/shared/lib/text'
import { escolherArquivos, upload } from '@/shared/lib/transfer'
import { tarefaLonga } from '@/shared/layers/task'
import { VOCAB_PADRAO } from '@/shared/lib/vocab'
import { navega, useRota } from '@/shared/navigation/navigation'
import { SubNav, useDirecaoSub } from '@/shared/ui/subnav'
import { Descobrir } from './Discover'
import { abreConviteDoLink } from './discover-window'
import { Troca } from '@/shared/ui/stage'
import type { Direcao, Rota } from '@/shared/navigation/routes'
import { aviso } from '@/shared/layers/layers'
import { BotoesDeEntrar } from '@/shared/layers/login-invite'
import { Vazio } from '@/shared/ui/empty'
import { IconeCalendario } from '@/shared/ui/date-picker'
import { dataEHora } from '@/shared/lib/when'
import { useLoja } from '@/shared/state/store'
import { lojaMinhaAgenda } from '@/features/schedule/schedule-state'
import { t } from '@/shared/i18n/i18n'
import { som } from '@/motion/sounds'

const POR_PAGINA = 12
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
  return (
    (s.tipo === 'proxima' ? t('Próxima:') + ' ' : t('Última:') + ' ') +
    rot +
    ' ' +
    s.n +
    (s.titulo ? ' · ' + s.titulo : '')
  )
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
    : { tela: 'campanha', cid: c.id, view: 'diario', sub: '', extra: '' }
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
  const quando = useLoja(lojaMinhaAgenda, (e) => e.por[c.id])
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
        <span className="sr-only">{t('Abrir')} </span>
        <b>{c.nome}</b>
        <span className="ccsis">{c.sistema || t('sem sistema definido')}</span>
        {sessao && <span className="ccses">{sessao}</span>}
        {quando && (
          <span className="agdata">
            <IconeCalendario /> {dataEHora(Date.parse(quando))}
          </span>
        )}
        <span className="ccft">
          <span className={'chip' + (mestre ? ' g' : '')}>{mestre ? t('você mestra') : t('você joga')}</span>
          {c.arquivada && <span className="chip">{t('arquivada')}</span>}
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

function IconeFarol() {
  return (
    <svg viewBox="0 0 160 90" className="modesenho" aria-hidden="true">
      <path d="M80 24 8 6v30zM80 24l72-18v30z" className="farluz" />
      <path d="M72 34h16l5 40H67zM70 34h20M74 18h12v16H74zM72 18l8-7 8 7z" className="fartorre" />
      <path d="M0 78q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" className="mdlinha" />
    </svg>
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
      <legend className="frotx">{t('Como começar')}</legend>
      <div className="origgrid">
        <Origem
          valor="branco"
          escolhido={escolhido}
          escolhe={escolhe}
          titulo={t('Em branco')}
          desc={t('Comece do zero, com os primeiros passos guiados.')}
          img={<span className="ccini">+</span>}
        />
        <Origem
          valor="exemplo"
          escolhido={escolhido}
          escolhe={escolhe}
          titulo={t('Aventura de exemplo')}
          chip={t('para conhecer')}
          desc={t('Uma noite pronta, com cenas, elenco, pistas e mapa, para mexer sem medo.')}
          img={<IconeFarol />}
        />
        {modelos.map((m) => (
          <Origem
            key={m.id}
            valor={'m:' + m.id}
            escolhido={escolhido}
            escolhe={escolhe}
            titulo={m.nome}
            chip={t('modelo')}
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
          titulo={t('De um pacote')}
          desc={t('Um .zip exportado de outra {{campanha}}.', { campanha: vmin('campanha') })}
          img={<span className="ccini">{t('.zip')}</span>}
        />
      </div>
      {modelos.length > 0 && (
        <p className="dica">
          {t('Depois de criada, a {{campanha}} é toda sua para editar.', { campanha: vmin('campanha') })}
        </p>
      )}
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
    if (origem === 'exemplo') {
      h.passo(t('Abrindo a aventura…'), 0.05)
      await (await import('./example')).montaExemplo(r.id, h)
      return { msg: t('A aventura está pronta'), falhou: false }
    }
    if (origem.startsWith('m:')) {
      h.passo(t('Montando a partir do modelo…'), null)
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
      h.envio(t('Enviando {{name}}', { name: pacote.name }), t('Pacote enviado. Preparando tudo…')),
    )
    return { msg: resumoPacote(imp), falhou: false }
  } catch (e) {
    let oque = t('o pacote falhou')
    if (origem === 'exemplo') oque = t('a aventura não entrou inteira')
    else if (origem.startsWith('m:')) oque = t('o modelo não entrou')
    return {
      msg: t('A campanha foi criada, mas {{oque}}: {{mensagemDeErro}}', { oque, mensagemDeErro: mensagemDeErro(e) }),
      falhou: true,
    }
  }
}

const NOME_DO_EXEMPLO = () => t('O farol que acende sozinho')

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
  const [modo, setModo] = useState<ModoDaCampanha>(() =>
    lojaApp.get().campanhas.some((c) => c.papel === 'MESTRE') ? 'completo' : 'essencial',
  )
  const vale = origem.startsWith('m:') && !modelos.some((m) => 'm:' + m.id === origem) ? 'branco' : origem

  function escolhe(v: string): void {
    setOrigem(v)
    if (v === 'exemplo' && !nome.trim()) setNome(NOME_DO_EXEMPLO())
    else if (nome === NOME_DO_EXEMPLO()) setNome('')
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
      setErro(t('Dê um nome à campanha.'))
      campo.current?.focus()
      return
    }
    if (vale === 'pacote' && !pacote) {
      aviso(t('Escolha o pacote .zip, ou outra forma de começar.'), 'aviso')
      botaoPacote.current?.focus()
      return
    }
    setOcupado(true)
    const h =
      vale === 'branco' ? null : tarefaLonga(t('Criando a campanha'), t('Criando “{{nome}}”…', { nome: nome.trim() }))
    let r: Criada
    try {
      r = await api<Criada>('/api/campanhas', { method: 'POST', body: { nome, sistema } })
    } catch (e) {
      setOcupado(false)
      if (h)
        h.fim(t('Não consegui criar a campanha: {{mensagemDeErro}}', { mensagemDeErro: mensagemDeErro(e) }), 'erro')
      else aviso(mensagemDeErro(e), 'erro')
      return
    }
    if (vale === 'branco' && modo === 'essencial') comecaEssencial(r.id)
    const fim = h ? await preencheCriada(r, vale, pacote, h) : null
    await recarregaSessao().catch(() => undefined)
    if (!h || !fim) {
      aoCriar(r.id)
      return
    }
    if (fim.falhou) h.fim(fim.msg, 'aviso', null, () => aoCriar(r.id))
    else h.fim(t('Campanha criada. {{msg}}.', { msg: fim.msg }), 'ok', null, () => aoCriar(r.id))
  }

  return (
    <section className="caixa" aria-labelledby="cxCriarT">
      <h2 className="flb" id="cxCriarT">
        {t('Criar uma campanha')}
      </h2>
      <div className="form">
        <Campo
          rotulo={t('Nome da campanha')}
          obrig
          valor={nome}
          muda={(v) => {
            setNome(v)
            setErro('')
          }}
          erro={erro}
          placeholder={t('A Maldição de Strahd, Mesa de sexta…')}
          campoRef={campo}
          aoEnter={cria}
        />
        <Campo
          rotulo={t('Sistema de regras')}
          valor={sistema}
          muda={setSistema}
          dica={t('Opcional.')}
          placeholder={t('D&D 5e, Call of Cthulhu, Pathfinder…')}
          aoEnter={cria}
        />
        <Origens modelos={modelos} escolhido={vale} escolhe={escolhe} />
        {vale === 'branco' && <EscolheModo modo={modo} muda={setModo} />}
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
              {t('Escolher pacote (.zip)')}
            </button>
            <output className="sm muted" id="ncPacNome">
              {pacote?.name ?? t('Nenhum pacote escolhido')}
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
            {ocupado ? t('Criando…') : t('Criar campanha')}
          </button>
        </div>
      </div>
    </section>
  )
}

function EntrarComConvite() {
  const [chave, setChave] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const campo = useRef<HTMLInputElement>(null)

  async function entra(): Promise<void> {
    const k = chaveDoTexto(chave)
    if (!k) {
      setErro(t('Cole a chave ou o link que quem mestra te passou.'))
      campo.current?.focus()
      return
    }
    setOcupado(true)
    const e = await abreConviteDoLink(k, campo.current)
    setOcupado(false)
    if (e) {
      setErro(e)
      campo.current?.focus()
    }
  }

  return (
    <section className="caixa" aria-labelledby="cxEntrarT">
      <h2 className="flb" id="cxEntrarT">
        {t('Tenho um link de convite')}
      </h2>
      <div className="form">
        <Campo
          rotulo={t('Chave ou link do convite')}
          obrig
          valor={chave}
          muda={(v) => {
            setChave(v)
            setErro('')
          }}
          dica={t('Abre a campanha para você pedir para entrar.')}
          erro={erro}
          campoRef={campo}
          aoEnter={entra}
        />
        <div className="linha">
          <button type="button" className="btn" disabled={ocupado} aria-busy={ocupado || undefined} onClick={entra}>
            {t('Abrir o convite')}
          </button>
        </div>
      </div>
    </section>
  )
}

function Esqueleto() {
  return (
    <>
      <Cabeca eyebrow={t('Grimório')} titulo={t('Suas campanhas')} />
      <CarregandoLista rotulo={t('Carregando as campanhas')} />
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
        <p className="eyebrow">{t('Grimório')}</p>
        <h1 className="page" tabIndex={-1}>
          {t('Comece pela sua campanha')}
        </h1>
        <p className="lead">
          {t('Crie a sua, entre numa com o convite de quem mestra ou procure uma aberta em Descobrir.')}
        </p>
        {abas}
        <div className="campforms">
          <div data-monta>
            <CriarCampanha aoCriar={vai} />
          </div>
          <div data-monta>
            <EntrarComConvite />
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
      <Cabeca eyebrow={t('Grimório')} titulo={t('Suas {{campanhas}}', { campanhas: vmin('campanhas') })}>
        <div className="linha">
          <button
            type="button"
            className="btn"
            id="ncAbreCriar"
            aria-expanded={aberta === 'criar'}
            onClick={() => alterna('criar')}
          >
            {t('+ Nova campanha')}
          </button>
          <button
            type="button"
            className="btn sec"
            id="ncAbreEntrar"
            aria-expanded={aberta === 'entrar'}
            onClick={() => alterna('entrar')}
          >
            {t('Entrar com convite')}
          </button>
        </div>
      </Cabeca>
      {abas}
      <div className="campforms">
        <Abre aberto={aberta === 'criar'}>
          <CriarCampanha aoCriar={vai} />
        </Abre>
        <Abre aberto={aberta === 'entrar'}>
          <EntrarComConvite />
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
        rotulo={t('Páginas das suas campanhas')}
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
          { id: 'minhas', rotulo: t('Minhas {{x}}', { x: Vm('campanhas').toLowerCase() }) },
          { id: 'descobrir', rotulo: t('Descobrir') },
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

function SemConta({ abas }: Readonly<{ abas: ReactNode }>) {
  const { vmin } = useVocab()
  return (
    <>
      <Cabeca eyebrow={t('Grimório')} titulo={t('Suas {{campanhas}}', { campanhas: vmin('campanhas') })} />
      {abas}
      <Vazio
        chave="campanhas"
        monta
        acao={
          <>
            <BotoesDeEntrar ir="#/campanhas" />
            <button
              type="button"
              className="btn fant"
              id="scDescobrir"
              onClick={() => navega({ tela: 'campanhas', sub: 'descobrir' })}
            >
              {t('Ver campanhas abertas')}
            </button>
          </>
        }
      >
        {t('Entre para ver as suas campanhas, criar uma ou aceitar um convite.')}
      </Vazio>
    </>
  )
}

export function Campanhas() {
  const visitante = useApp((e) => e.visitante)
  const carregando = useApp((e) => e.fase === 'carregando')
  const { vmin } = useVocab()
  const rota = useRota()
  const atual = rota.tela === 'campanhas' && rota.sub === 'descobrir' ? 'descobrir' : 'minhas'
  const dir = useDirecaoSub(ABAS, atual)
  const abas = <AbasDasCampanhas atual={atual} />
  if (atual === 'descobrir') {
    return (
      <>
        <Cabeca eyebrow={t('Grimório')} titulo={t('Descobrir {{campanhas}}', { campanhas: vmin('campanhas') })} />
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
      {carregando && <Esqueleto />}
      {!carregando && (visitante ? <SemConta abas={abas} /> : <Lista abas={abas} />)}
    </Troca>
  )
}
