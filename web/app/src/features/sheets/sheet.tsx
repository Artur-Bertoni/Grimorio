import { Vazio } from '@/shared/ui/empty'
import { CarregandoLista } from '@/shared/ui/loading'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as EventoTecla,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { ALCA, useOrdena } from '@/shared/ui/sortable'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { IMG } from '@/shared/lib/media'
import { moverNaLista } from '@/shared/lib/paths'
import {
  alternaCondicao,
  apagaFicha,
  carregaFichas,
  conteudoDe,
  FICHA_TIPOS,
  itensDoInventario,
  linhas,
  fichaDaLista,
  formulaDaMesa,
  gravaPendente,
  iconeDe,
  lembraImagemDoToken,
  moveCampo,
  moveSecao,
  mudaFicha,
  nomeDaSecao,
  passoDaBarra,
  rolagemDoCampo,
  secoesDe,
  trocaDono,
  useFichas,
  variantesDe,
  type CampoFicha,
  type ConteudoFicha,
  type FichaResumo,
  type ItemDaSecao,
  type SecaoFicha,
  type TipoCampoFicha,
  type Variante,
} from './sheets'
import { lojaApp, salvarMesa, useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { inicial } from '@/shared/lib/text'
import { upload } from '@/shared/lib/transfer'
import {
  abreEdicao,
  edicaoAberta,
  encerraSemLimpar,
  fechaEdicao,
  ICONE_TIRAR,
  Lapis,
  LinhaNl,
  pedeFoco,
  teclaDoBloco,
  TextoNl,
  useBloco,
} from '@/shared/edit/inline'
import { escolherImagem } from '@/shared/forms/image-picker'
import { emite } from '@/immersion/bus'
import { Contador } from '@/motion/Counter'
import { escolheDaLista } from '@/shared/layers/chooser'
import { confirmar } from '@/shared/layers/confirm'
import { abrirDados } from '@/features/dice/dice-window'
import { aviso, avisoAcao, janela, menu, mudaJanela, type ItemMenu } from '@/shared/layers/layers'
import { DonoDaFicha } from './sheet-owner'

type TokenDaFicha = {
  id: number
  nome?: string
  img?: string
  mapaNome?: string
  ativo?: boolean
  visivel?: boolean
  vinculo?: boolean
  podeSoltar?: boolean
}

type Mapa = { id: number; nome: string; ativo?: boolean }
type Elemento = {
  id: number
  tipo: string
  visivel?: boolean
  meu?: boolean
  dados?: { nome?: string; img?: string; fichaId?: number | null }
}

type Ctx = {
  f: FichaResumo
  c: ConteudoFicha
  cid: number
  mestre: boolean
  muda: (c: ConteudoFicha) => void
  tira: (msg: string, c: ConteudoFicha) => void
  tokensMudaram: () => void
  fechar: () => void
}

/* ---------- ABRIR ---------- */

function chaveFx(id: number, parte: string): string {
  return 'fx:' + id + ':' + parte
}

function tituloDa(f: FichaResumo, mestre: boolean): string {
  return f.nome + (mestre && !f.minha && f.dono ? ' · ' + f.dono : '')
}

export function abrirFicha(f: FichaResumo, o: { editar?: boolean; origem?: Element | null } = {}): void {
  const mestre = lojaApp.get().papel === 'MESTRE'
  const alca = { id: 0 }
  const j = janela(tituloDa(f, mestre), (fechar) => <FichaAberta id={f.id} alca={alca} fechar={fechar} />, {
    larga: true,
    classe: 'fichasheet',
    origem: o.origem,
    cabeca: mestre ? () => <UsarComoModelo id={f.id} /> : undefined,
    aoFechar: () => {
      if (edicaoAberta().startsWith(chaveFx(f.id, ''))) fechaEdicao(false)
      void gravaPendente(f.id)
    },
  })
  alca.id = j.id
  if (o.editar) abreEdicao(chaveFx(f.id, 'topo'))
}

export function usarComoModelo(id: number): void {
  const f = fichaDaLista(id)
  if (!f) return
  const antes = lojaApp.get().mesaBruta?.fichaModelo
  const modelo = conteudoDe(f)
    .campos.map(({ sec, rot, tipo }) => ({ sec, rot, tipo }))
    .filter((x) => x.rot)
  salvarMesa({ fichaModelo: modelo })
  avisoAcao('Modelo trocado: ' + modelo.length + ' campos. As fichas que já existem não mudam.', 'Desfazer', () => {
    salvarMesa({ fichaModelo: antes })
    aviso('Desfeito', 'ok')
  })
}

function UsarComoModelo({ id }: Readonly<{ id: number }>) {
  const usa = () => usarComoModelo(id)
  return (
    <button
      type="button"
      className="ibtn"
      id="fxMod"
      title="Os campos desta ficha viram o modelo das próximas"
      onClick={usa}
    >
      Usar como modelo
    </button>
  )
}

/* ---------- TOPO ---------- */

function opcoesDeDono(f: FichaResumo, membros: [string, string][]): [string, string][] {
  const { vmin } = vocabAgora()
  const atual = f.jogador ? String(f.donoId) : '0'
  const l: [string, string][] = [['0', 'Ninguém (ficha de ' + vmin('npc') + ')'], ...membros]
  if (!l.some(([v]) => v === atual)) l.push([atual, f.dono || 'Outra pessoa'])
  return l
}

function subidaDaFicha(cid: number, id: number): (arq: File) => Promise<{ arquivo?: string }> {
  return (arq) => {
    const fd = new FormData()
    fd.append('arquivo', arq)
    return upload<{ arquivo?: string }>('/api/c/' + cid + '/fichas/' + id + '/imagem', fd)
  }
}

function Topo({ x, tokens }: Readonly<{ x: Ctx; tokens: ReactNode }>) {
  const { f, c, cid, mestre } = x
  const { Vm, vmin } = useVocab()
  const raiz = useRef<HTMLDivElement>(null)
  const k = chaveFx(f.id, 'topo')
  const [membros, setMembros] = useState<[string, string][] | null>(null)
  const ed = useBloco(k, raiz, {})
  const precisaMembros = ed && mestre && membros === null

  useEffect(() => {
    if (!precisaMembros) return
    api<{ usuarioId: number; nome?: string; login: string; papel: string }[]>('/api/campanhas/' + cid + '/membros')
      .then((ms) =>
        setMembros((ms ?? []).filter((m) => m.papel !== 'MESTRE').map((m) => [String(m.usuarioId), m.nome || m.login])),
      )
      .catch(() => setMembros([]))
  }, [precisaMembros, cid])
  const img = iconeDe(f, c)
  const visao = c.visao == null ? '' : String(c.visao)

  function icone(e: MouseEvent<HTMLButtonElement>): void {
    escolherImagem(c.img ?? '', { origem: e.currentTarget, subir: subidaDaFicha(cid, f.id) })
      .then((r) => poeIcone(r))
      .catch(() => undefined)
  }

  function poeIcone(r: string | null): void {
    if (r === null) return
    const nc = { ...c }
    if (r) nc.img = r
    else delete nc.img
    x.muda(nc)
    x.tokensMudaram()
  }

  function visaoMuda(v: string): void {
    const nc = { ...c }
    if (v === '') delete nc.visao
    else nc.visao = Math.min(100, Math.max(0, Number(v) || 0))
    x.muda(nc)
  }

  async function dono(v: string): Promise<void> {
    try {
      const r = await trocaDono(cid, f.id, Number(v) || 0)
      aviso(
        r.jogador
          ? 'A ' + vmin('ficha') + ' agora é de ' + r.dono + '.'
          : 'A ' + vmin('ficha') + ' virou ficha de ' + vmin('npc') + '.',
        'ok',
      )
      x.tokensMudaram()
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  async function apaga(): Promise<void> {
    const sim = await confirmar('Não dá para desfazer.', {
      titulo: 'Apagar esta ficha?',
      sim: 'Apagar a ficha',
      perigo: true,
    })
    if (!sim) return
    try {
      encerraSemLimpar()
      await apagaFicha(cid, f.id)
      x.fechar()
      aviso('Ficha apagada', 'ok')
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  const ava = (
    <span className="fxavaimg">
      {img ? <img src={img} alt={'Ícone de ' + f.nome} /> : <span aria-hidden="true">{inicial(f.nome)}</span>}
    </span>
  )

  return (
    <div // NOSONAR
      ref={raiz}
      className={'fxtopo' + (ed ? ' ed' : '')}
      data-nlb={ed ? k : undefined}
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <div className="fxava">
        {ava}
        {ed && (
          <span className="addrow">
            <button type="button" className="btn sec m" id="fxIcone" onClick={icone}>
              {c.img ? 'Trocar ícone' : '+ Ícone'}
            </button>
            {c.img && (
              <button type="button" className="tbtn d" id="fxIconeX" onClick={() => poeIcone('')}>
                Tirar
              </button>
            )}
          </span>
        )}
      </div>
      {ed ? (
        <div className="fxid">
          <h3 className="fxnome">
            <input
              className="nl"
              id="fxNome"
              data-nl="nome"
              value={f.nome}
              placeholder="Nome do personagem"
              aria-label="Nome do personagem"
              autoComplete="off"
              onChange={(e) => mudaFicha(f.id, { nome: e.target.value })}
              onBlur={() => {
                if (!f.nome.trim()) mudaFicha(f.id, { nome: 'Sem nome' })
              }}
            />
          </h3>
          {mestre && membros && (
            <p className="muted m0">
              <select
                className="nl"
                id="fxDono"
                value={f.jogador ? String(f.donoId) : '0'}
                aria-label={Vm('jogador') + ' dono da ficha (sem ninguém, é ficha de ' + vmin('npc') + ')'}
                onChange={(e) => {
                  void dono(e.target.value)
                }}
              >
                {opcoesDeDono(f, membros).map(([v, r]) => (
                  <option key={v} value={v}>
                    {r}
                  </option>
                ))}
              </select>
            </p>
          )}
          <p className="muted sm m0">
            Enxerga{' '}
            <input
              className="nl curto"
              id="fxVisao"
              type="number"
              min={0}
              max={100}
              step={1}
              inputMode="numeric"
              value={visao}
              placeholder="o padrão"
              aria-label="Enxerga quantas casas na névoa (vazio usa o padrão do mapa; 0 é cego)"
              onChange={(e) => visaoMuda(e.target.value)}
            />{' '}
            casas na névoa
          </p>
          <div className="fxfim">
            <button
              type="button"
              className="tbtn d encerra"
              id="fxApaga"
              onClick={() => {
                void apaga()
              }}
            >
              Apagar a ficha
            </button>
            <button type="button" className="btn sec m" data-nl-pronto onClick={() => fechaEdicao()}>
              Pronto
            </button>
          </div>
        </div>
      ) : (
        <div className="fxid">
          <h3 className="fxnome">{f.nome}</h3>
          {mestre && !f.minha && f.dono && (
            <p className="muted m0">{f.jogador ? <DonoDaFicha f={f} /> : vmin('npc') + ' · ' + f.dono}</p>
          )}
          {visao !== '' && (
            <p className="muted sm m0">
              Enxerga {visao} {visao === '1' ? 'casa' : 'casas'} na névoa
            </p>
          )}
        </div>
      )}
      <span className="fxlapis">
        <Lapis k={k} rotulo="o nome e o ícone" />
      </span>
      {tokens}
    </div>
  )
}

/* ---------- TOKENS ---------- */

function Variacoes({ x, vs, ed }: Readonly<{ x: Ctx; vs: Variante[]; ed: boolean }>) {
  const { f, c, cid } = x
  const ord = useOrdena<HTMLUListElement>({
    n: vs.length,
    rotulo: (i) => vs[i]?.nome || 'Variação ' + (i + 1),
    move: (de, para) => {
      x.muda({ ...c, tokens: moverNaLista(vs, de, para) })
      x.tokensMudaram()
    },
  })

  const subir = subidaDaFicha(cid, f.id)

  function troca(i: number, parte: Partial<Variante>, tokens = true): void {
    const sem = { ...c }
    delete sem.token
    x.muda({ ...sem, tokens: vs.map((v, n) => (n === i ? { ...v, ...parte } : v)) })
    if (tokens) x.tokensMudaram()
  }

  function imagem(i: number, e: MouseEvent<HTMLButtonElement>): void {
    escolherImagem(vs[i]?.img ?? '', { origem: e.currentTarget, subir })
      .then((r) => {
        if (r) troca(i, { img: r })
      })
      .catch(() => undefined)
  }

  function tira(i: number): void {
    const v = vs[i]
    const sem = { ...c }
    delete sem.token
    x.tira('Variação ' + (v?.nome || i + 1) + ' tirada', { ...sem, tokens: vs.filter((_, n) => n !== i) })
    x.tokensMudaram()
  }

  if (!vs.length) return null
  const ordem = ed ? ord.ordem() : vs.map((_, i) => i)
  return (
    <ul className="fxvars" ref={ed ? ord.lista : undefined}>
      {ordem.map((i) => {
        const v = vs[i]
        if (!v) return null
        const nome = v.nome || String(i + 1)
        return (
          <li key={v.id} className="fxvar" data-item={ed ? i : undefined} {...(ed ? ord.cabeca(i) : {})}>
            {ed && (
              <button {...ord.alca(i)} aria-label={'Mover a variação ' + nome}>
                {ALCA}
              </button>
            )}
            <img className="fxtokava" src={IMG(v.img, 'mini')} alt="" />
            {ed ? (
              <>
                <span className="cresce">
                  <LinhaNl
                    nl={'vars.' + i}
                    valor={v.nome}
                    placeholder="Nome (ex.: armado)"
                    rotulo={'Nome (ex.: armado) da variação ' + (i + 1)}
                    muda={(n) => troca(i, { nome: n.slice(0, 30) }, false)}
                  />
                </span>
                <button type="button" className="tbtn" data-fvimg={i} onClick={(e) => imagem(i, e)}>
                  Imagem
                </button>
                <button
                  type="button"
                  className="tbtn d ico"
                  data-fvx={i}
                  title={'Tirar a variação ' + nome}
                  aria-label={'Tirar a variação ' + nome}
                  onClick={() => tira(i)}
                >
                  {ICONE_TIRAR}
                </button>
              </>
            ) : (
              <span className="cresce">
                {v.nome || 'Variação ' + (i + 1)}
                {i === 0 && <span className="muted sm"> · padrão</span>}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Tokens({ x, toks, carrega }: Readonly<{ x: Ctx; toks: TokenDaFicha[] | null; carrega: () => void }>) {
  const { f, c, cid, mestre } = x
  const { Vm, vmin } = useVocab()
  const raiz = useRef<HTMLElement>(null)
  const k = chaveFx(f.id, 'tok')
  const ed = useBloco(k, raiz, {})
  const vs = variantesDe(c)
  const img = iconeDe(f, c)

  const subir = subidaDaFicha(cid, f.id)

  function nova(e: MouseEvent<HTMLButtonElement>): void {
    escolherImagem('', { origem: e.currentTarget, subir })
      .then((r) => {
        if (!r) return
        const sem = { ...c }
        delete sem.token
        const lista = [
          ...vs.map((v) => ({ id: v.id, nome: v.nome, img: v.img })),
          { id: 'v' + Date.now().toString(36), nome: '', img: r },
        ]
        pedeFoco(k, 'vars.' + (lista.length - 1))
        x.muda({ ...sem, tokens: lista })
        x.tokensMudaram()
      })
      .catch(() => undefined)
  }

  async function escolheMapa(): Promise<Mapa | null> {
    const ms = await api<Mapa[]>('/api/c/' + cid + '/mapas')
    const l = Array.isArray(ms) ? ms : []
    if (!l.length) {
      aviso(
        mestre
          ? 'Nenhum ' + vmin('mapa') + ' nesta ' + vmin('campanha') + ' ainda.'
          : 'Nenhum ' + vmin('mapa') + ' aberto agora.',
        'aviso',
      )
      return null
    }
    if (l.length === 1) return l[0] ?? null
    const id = await escolheDaLista(
      'Em qual ' + vmin('mapa'),
      l.map((m) => ({ id: m.id, nome: m.nome, sub: m.ativo ? 'os ' + vmin('jogadores') + ' veem agora' : '' })),
      '',
    )
    return l.find((m) => String(m.id) === id) ?? null
  }

  async function por(): Promise<void> {
    try {
      const m = await escolheMapa()
      if (!m) return
      await api('/api/c/' + cid + '/fichas/' + f.id + '/tokens', { method: 'POST', body: { mapa: m.id } })
      aviso(Vm('token') + ' posto em ' + m.nome + '.', 'ok')
      carrega()
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  async function liga(): Promise<void> {
    try {
      const m = await escolheMapa()
      if (!m) return
      const r = await api<{ elementos?: Elemento[] }>('/api/c/' + cid + '/mapas/' + m.id)
      const ja = new Set((toks ?? []).map((t) => String(t.id)))
      const ts = (r?.elementos ?? []).filter((e) => e.tipo === 'TOKEN' && !ja.has(String(e.id)) && (mestre || e.meu))
      const itens = ts.map((e) => {
        const d = e.dados ?? {}
        let sub = ''
        if (mestre && d.fichaId != null) sub = 'ligado a outra ' + vmin('ficha')
        else if (e.visivel === false) sub = 'oculto'
        return { id: e.id, nome: d.nome || Vm('token'), sub, img: d.img ? IMG(d.img, 'mini') : '' }
      })
      const vazio = mestre
        ? 'Nenhum ' + vmin('token') + ' para ligar neste ' + vmin('mapa') + '.'
        : 'Você não controla nenhum ' + vmin('token') + ' neste ' + vmin('mapa') + '.'
      const eid = await escolheDaLista('Ligar a ' + f.nome, itens, vazio)
      if (!eid) return
      await api('/api/c/' + cid + '/fichas/' + f.id + '/tokens', {
        method: 'POST',
        body: { mapa: m.id, elemento: Number(eid) },
      })
      aviso(Vm('token') + ' ligado a ' + f.nome + '.', 'ok')
      carrega()
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  async function solta(id: number): Promise<void> {
    try {
      await api('/api/c/' + cid + '/fichas/' + f.id + '/tokens/' + id, { method: 'DELETE' })
      aviso(Vm('token') + ' desligado. Ele continua no ' + vmin('mapa') + '.', 'ok')
      carrega()
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  let lista: ReactNode
  if (!toks) lista = <CarregandoLista linhas={2} />
  else if (!toks.length)
    lista = (
      <p className="muted sm m0">
        Nenhum {vmin('token')} desta {vmin('ficha')} num {vmin('mapa')} ainda.
      </p>
    )
  else {
    lista = (
      <ul className="fxtoks">
        {toks.map((t) => {
          const nome = t.nome || f.nome
          const ativo = t.ativo ? ' (ativo)' : ''
          const onde = t.mapaNome ? Vm('mapa') + ' ' + t.mapaNome + ativo : 'Em outro ' + vmin('mapa')
          return (
            <li key={t.id}>
              {t.img ? (
                <img className="mpava" src={IMG(t.img, 'mini')} alt="" loading="lazy" />
              ) : (
                <span className="mpava" aria-hidden="true" />
              )}
              <span className="cresce">
                <b>{nome}</b>
                <span className="muted sm"> · {onde}</span>{' '}
                {mestre && !t.visivel && <span className="chip">oculto</span>}{' '}
                {!t.vinculo && <span className="chip">não segue a ficha</span>}
              </span>
              {t.podeSoltar && (
                <button
                  type="button"
                  className="tbtn"
                  data-fxsolta={t.id}
                  aria-label={'Desligar ' + nome + ' desta ficha'}
                  onClick={() => {
                    void solta(t.id)
                  }}
                >
                  Desligar
                </button>
              )}
            </li>
          )
        })}
      </ul>
    )
  }

  let semVariacao = ''
  if (!vs.length && !ed)
    semVariacao = img
      ? 'Sem variações: o ' + vmin('token') + ' usa o ícone.'
      : 'Sem imagem de ' + vmin('token') + '. Use o lápis para adicionar uma ou mais variações.'

  return (
    <section // NOSONAR
      ref={raiz}
      className={'fxtok' + (ed ? ' ed' : '')}
      aria-labelledby={'fxTokT' + f.id}
      data-nlb={ed ? k : undefined}
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <div className="fxbhd">
        <h4 id={'fxTokT' + f.id}>{Vm('tokens')}</h4>
        <Lapis k={k} rotulo={'as variações do ' + vmin('token')} />
      </div>
      {semVariacao && <p className="muted sm m0">{semVariacao}</p>}
      <Variacoes x={x} vs={vs} ed={ed} />
      {ed && (
        <>
          <div className="fxfim">
            <button type="button" className="addbtn" id="fxVarNova" onClick={nova}>
              + Variação
            </button>
            <button type="button" className="btn sec m" data-nl-pronto onClick={() => fechaEdicao()}>
              Pronto
            </button>
          </div>
          <p className="dica m0">
            A primeira é a padrão. No {vmin('mapa')}, selecione o {vmin('token')} para trocar.
          </p>
        </>
      )}
      <h5 className="fxsub">No {vmin('mapa')}</h5>
      <div id="fxTokList">{lista}</div>
      <div className="addrow">
        <button
          type="button"
          className="btn sec m"
          id="fxTokPor"
          onClick={() => {
            void por()
          }}
        >
          Adicionar num {vmin('mapa')}
        </button>
        <button
          type="button"
          className="btn fant m"
          id="fxTokLiga"
          onClick={() => {
            void liga()
          }}
        >
          Ligar um {vmin('token')} já posto
        </button>
      </div>
    </section>
  )
}

/* ---------- CAMPOS EM JOGO ---------- */

function useReacaoDaBarra(val: string, max: string): RefObject<HTMLDivElement | null> {
  const trilho = useRef<HTMLDivElement>(null)
  const antes = useRef(Number.parseFloat(val))
  useEffect(() => {
    const agora = Number.parseFloat(val)
    const de = antes.current
    antes.current = agora
    const el = trilho.current
    if (!el || !Number.isFinite(agora) || !Number.isFinite(de) || agora === de) return
    const classe = agora < de ? 'dano' : 'cura'
    el.classList.remove('dano', 'cura')
    void el.offsetWidth
    el.classList.add(classe)
    globalThis.setTimeout(() => el.classList.remove(classe), 1500)
    const r = el.getBoundingClientRect()
    const m = Number.parseFloat(max)
    emite(classe, {
      quanto: Math.abs(agora - de),
      fracao: m > 0 ? Math.min(1, Math.abs(agora - de) / m) : undefined,
      x: r.left + r.width * (m > 0 ? Math.min(1, agora / m) : 0.5),
      y: r.top + r.height / 2,
      minha: true,
    })
  }, [val, max])
  return trilho
}

function Barra({ o, nome, x }: Readonly<{ o: ItemDaSecao; nome: string; x: Ctx }>) {
  const trilho = useReacaoDaBarra(o.x.val, o.x.max)
  const [rastro, setRastro] = useState(o.pc)
  useEffect(() => {
    if (o.pc >= rastro) {
      setRastro(o.pc)
      return
    }
    const t = setTimeout(() => setRastro(o.pc), 40)
    return () => clearTimeout(t)
  }, [o.pc, rastro])

  function passo(e: MouseEvent<HTMLButtonElement>, sinal: number): void {
    const n = sinal * (e.shiftKey ? 5 : 1)
    x.muda({ ...x.c, campos: x.c.campos.map((y, i) => (i === o.i ? { ...y, val: passoDaBarra(y, n) } : y)) })
  }

  const num = Number.parseFloat(o.x.val)
  const max = Number.parseFloat(o.x.max)
  return (
    <div className="fxbar">
      <span>{o.x.rot}</span>
      <div
        className="fxtrilho"
        ref={trilho}
        style={{ '--pc': o.pc } as CSSProperties}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && !e.pseudoElement) e.currentTarget.classList.remove('dano', 'cura')
        }}
      >
        <i className="rastro" style={{ width: Math.max(rastro, o.pc) + '%' }} />
        <i className="valor" style={{ width: o.pc + '%' }} />
      </div>
      <button
        type="button"
        className="tbtn"
        data-fb={o.i}
        data-d="-1"
        aria-label={'Menos ' + (o.x.rot || nome)}
        onClick={(e) => passo(e, -1)}
      >
        −
      </button>
      <b>
        {Number.isFinite(num) ? <Contador valor={num} /> : o.x.val || 0}
        {max ? ' / ' + o.x.max : ''}
      </b>
      <button
        type="button"
        className="tbtn"
        data-fb={o.i}
        data-d="1"
        aria-label={'Mais ' + (o.x.rot || nome)}
        onClick={(e) => passo(e, 1)}
      >
        +
      </button>
    </div>
  )
}

function marcado(x: CampoFicha): boolean {
  return !!x.val && x.val !== '0'
}

function CampoEmJogo({ o, x }: Readonly<{ o: ItemDaSecao; x: Ctx }>) {
  const t = o.x
  if (t.tipo === 'barra') return <Barra o={o} nome={x.f.nome} x={x} />
  if (t.tipo === 'check') {
    return (
      <label className="fxck">
        <input
          type="checkbox"
          data-fc={o.i}
          checked={marcado(t)}
          onChange={(e) =>
            x.muda({
              ...x.c,
              campos: x.c.campos.map((y, i) => (i === o.i ? { ...y, val: e.target.checked ? '1' : '' } : y)),
            })
          }
        />{' '}
        {t.rot}
      </label>
    )
  }
  if (t.tipo === 'area')
    return (
      <div className="fxarea">
        <span>{t.rot}</span>
        <p>{t.val}</p>
      </div>
    )
  if (t.tipo === 'cond') return <Condicoes o={o} x={x} />
  if (t.tipo === 'inv') return <Inventario o={o} x={x} />
  return (
    <div className="fxtxt">
      <span>{t.rot}</span>
      <b>{t.val}</b>
    </div>
  )
}

function Condicoes({ o, x }: Readonly<{ o: ItemDaSecao; x: Ctx }>) {
  const ops = linhas(o.x.max)
  const ativas = new Set(linhas(o.x.val))
  function alterna(nome: string, e: MouseEvent<HTMLButtonElement>): void {
    const liga = !ativas.has(nome)
    mudaCampo(x, o.i, { val: alternaCondicao(o.x, nome) })
    const r = e.currentTarget.getBoundingClientRect()
    emite(liga ? 'debuff' : 'buff', { texto: nome, x: r.left + r.width / 2, y: r.top + r.height / 2, minha: true })
  }
  return (
    <div className="fxcondw">
      <span>{o.x.rot}</span>
      <div className="fxcond" role="group" aria-label={o.x.rot || 'Condições'}>
        {ops.length ? (
          ops.map((c) => (
            <button
              key={c}
              type="button"
              className="cond"
              data-cond={c}
              aria-pressed={ativas.has(c)}
              onClick={(e) => alterna(c, e)}
            >
              <i className="condico" aria-hidden="true" />
              {c}
            </button>
          ))
        ) : (
          <span className="muted sm">Nenhuma condição. Edite a seção para criar.</span>
        )}
      </div>
    </div>
  )
}

function Inventario({ o, x }: Readonly<{ o: ItemDaSecao; x: Ctx }>) {
  const itens = itensDoInventario(o.x.val)
  const bruto = linhas(o.x.val)
  const ord = useOrdena<HTMLUListElement>({
    n: itens.length,
    rotulo: (i: number) => itens[i]?.nome ?? '',
    move: (de: number, para: number) => mudaCampo(x, o.i, { val: moverNaLista(bruto, de, para).join('\n') }),
  })
  return (
    <div className="fxinvw">
      <span>{o.x.rot}</span>
      {itens.length ? (
        <ul className="fxinv" ref={ord.lista}>
          {itens.map((it, i) => (
            <li
              key={it.nome + i}
              className={'inv' + (ord.arrastando === i ? ' arrastando' : '')}
              data-item={i}
              {...ord.cabeca(i)}
            >
              <button {...ord.alca(i)}>{ALCA}</button>
              <span className="invnome">{it.nome}</span>
              {it.qtd && <span className="invqtd">×{it.qtd}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <span className="muted sm">Vazio.</span>
      )}
    </div>
  )
}

function NumeroEmJogo({ o, x, formula }: Readonly<{ o: ItemDaSecao; x: Ctx; formula: string }>) {
  const r = rolagemDoCampo(o.x, x.f.nome, formula)
  const valor = o.x.val === '' ? '–' : o.x.val
  return (
    <button
      type="button"
      className={'fxnum' + (o.rola ? ' dados' : '')}
      data-fn={o.i}
      disabled={!r}
      title={r ? 'Clique para rolar' : undefined}
      onClick={(e) => {
        if (r) abrirDados({ ...r, auto: true, origem: e.currentTarget })
      }}
    >
      <b>{valor}</b>
      <span>{o.x.rot}</span>
    </button>
  )
}

/* ---------- CAMPOS EM EDICAO ---------- */

function escolheTipo(
  ancora: HTMLElement,
  titulo: string,
  atual: TipoCampoFicha | null,
  remover: boolean,
  fn: (t: string) => void,
): void {
  const itens: ItemMenu[] = FICHA_TIPOS.map(([valor, rotulo]) => ({
    valor,
    rotulo,
    dica: valor === atual ? 'o tipo de agora' : undefined,
    desligado: valor === atual,
  }))
  if (remover) itens.push({ valor: 'rm', rotulo: 'Remover o campo', perigo: true })
  menu(ancora, titulo, itens, fn, { alinha: 'esquerda' })
}

type PropsEd = { o: ItemDaSecao; x: Ctx; k: string; cabeca: object; alca: object }

function mudaCampo(x: Ctx, i: number, parte: Partial<CampoFicha>): void {
  x.muda({ ...x.c, campos: x.c.campos.map((y, n) => (n === i ? { ...y, ...parte } : y)) })
}

function AcoesDoCampo({ o, x, k, cabeca, alca }: Readonly<PropsEd>) {
  const rot = o.x.rot || 'campo'
  function abre(e: MouseEvent<HTMLButtonElement>): void {
    escolheTipo(e.currentTarget, o.x.rot || 'Campo', o.x.tipo, true, (t) => {
      if (t === 'rm') {
        x.tira('Campo ' + o.x.rot + ' removido', { ...x.c, campos: x.c.campos.filter((_, n) => n !== o.i) })
        return
      }
      pedeFoco(k, 'c.' + o.i + '.rot')
      mudaCampo(x, o.i, { tipo: t as TipoCampoFicha, max: t === 'barra' ? o.x.max : '' })
    })
  }
  return (
    <span className="fxedac" {...cabeca}>
      <button {...alca} aria-label={'Mover o campo ' + (o.x.rot || o.k + 1)}>
        {ALCA}
      </button>
      <button
        type="button"
        className="tbtn ico"
        data-fmenu={o.i}
        title={'Tipo e remover: ' + rot}
        aria-label={'Tipo e remover: ' + rot}
        onClick={abre}
      >
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="3.5" cy="8" r="1.4" />
          <circle cx="8" cy="8" r="1.4" />
          <circle cx="12.5" cy="8" r="1.4" />
        </svg>
      </button>
    </span>
  )
}

function Rotulo({ o, x, curto }: Readonly<{ o: ItemDaSecao; x: Ctx; curto?: boolean }>) {
  return (
    <LinhaNl
      nl={'c.' + o.i + '.rot'}
      valor={o.x.rot}
      placeholder="Rótulo"
      rotulo="Rótulo do campo"
      curto={curto}
      muda={(v) => mudaCampo(x, o.i, { rot: v.slice(0, 80) })}
    />
  )
}

function CampoEmEdicao(p: Readonly<PropsEd>) {
  const { o, x } = p
  const t = o.x
  const nome = t.rot || 'campo'
  const valor = (v: string) => mudaCampo(x, o.i, { val: v.slice(0, 4000) })
  let corpo: ReactNode
  if (t.tipo === 'barra') {
    corpo = (
      <div className="fxbar">
        <span>
          <Rotulo o={o} x={x} />
        </span>
        <div className="fxtrilho" style={{ '--pc': o.pc } as CSSProperties}>
          <i className="valor" style={{ width: o.pc + '%' }} />
        </div>
        <b className="fxedv">
          <LinhaNl
            nl={'c.' + o.i + '.val'}
            valor={t.val}
            curto
            numerico
            rotulo={'Valor atual de ' + nome}
            muda={valor}
          />
          {' / '}
          <LinhaNl
            nl={'c.' + o.i + '.max'}
            valor={t.max}
            curto
            numerico
            placeholder="máx."
            rotulo={'máx. de ' + nome}
            muda={(v) => mudaCampo(x, o.i, { max: v.slice(0, 12) })}
          />
        </b>
      </div>
    )
  } else if (t.tipo === 'check') {
    corpo = (
      <div className="fxck">
        <input
          type="checkbox"
          data-fc={o.i}
          checked={marcado(t)}
          aria-label={'Marcado: ' + nome}
          onChange={(e) => valor(e.target.checked ? '1' : '')}
        />
        <Rotulo o={o} x={x} />
      </div>
    )
  } else if (t.tipo === 'cond' || t.tipo === 'inv') {
    corpo = (
      <div className="fxarea">
        <span>
          <Rotulo o={o} x={x} />
        </span>
        <p>
          {t.tipo === 'cond' ? (
            <TextoNl
              nl={'c.' + o.i + '.max'}
              valor={t.max}
              rotulo={'Condições possíveis de ' + nome + ', uma por linha'}
              muda={(v) => mudaCampo(x, o.i, { max: v.slice(0, 1000) })}
            />
          ) : (
            <TextoNl
              nl={'c.' + o.i + '.val'}
              valor={t.val}
              rotulo={'Itens de ' + nome + ', um por linha'}
              muda={valor}
            />
          )}
        </p>
      </div>
    )
  } else if (t.tipo === 'area') {
    corpo = (
      <div className="fxarea">
        <span>
          <Rotulo o={o} x={x} />
        </span>
        <p>
          <TextoNl nl={'c.' + o.i + '.val'} valor={t.val} rotulo={'Valor de ' + nome} muda={valor} />
        </p>
      </div>
    )
  } else {
    corpo = (
      <div className="fxtxt">
        <span>
          <Rotulo o={o} x={x} curto />
        </span>
        <b>
          <LinhaNl nl={'c.' + o.i + '.val'} valor={t.val} rotulo={'Valor de ' + nome} muda={valor} />
        </b>
      </div>
    )
  }
  return (
    <div className="fxedl" data-item={o.k}>
      {corpo}
      <AcoesDoCampo {...p} />
    </div>
  )
}

function NumeroEmEdicao(p: Readonly<PropsEd>) {
  const { o, x } = p
  return (
    <div className="fxnum fxnumed" data-item={o.k}>
      <b>
        <LinhaNl
          nl={'c.' + o.i + '.val'}
          valor={o.x.val}
          rotulo={'Valor de ' + (o.x.rot || 'campo')}
          muda={(v) => mudaCampo(x, o.i, { val: v.slice(0, 4000) })}
        />
      </b>
      <span>
        <Rotulo o={o} x={x} />
      </span>
      <AcoesDoCampo {...p} />
    </div>
  )
}

function ListaEditavel({ s, x, k, grupo }: Readonly<{ s: SecaoFicha; x: Ctx; k: string; grupo: 'n' | 'r' }>) {
  const itens = grupo === 'n' ? s.nums : s.resto
  const ord = useOrdena<HTMLDivElement>({
    n: itens.length,
    rotulo: (i) => itens[i]?.x.rot || 'Campo ' + (i + 1),
    move: (de, para) => x.muda({ ...x.c, campos: moveCampo(x.c, s.si, grupo, de, para) }),
  })
  if (!itens.length) return null
  const Comp = grupo === 'n' ? NumeroEmEdicao : CampoEmEdicao
  return (
    <div className={grupo === 'n' ? 'fxnums' : 'fxresto'} ref={ord.lista}>
      {ord.ordem().map((j) => {
        const o = itens[j]
        return o ? <Comp key={o.i} o={o} x={x} k={k} cabeca={ord.cabeca(j)} alca={ord.alca(j)} /> : null
      })}
    </div>
  )
}

/* ---------- SECOES ---------- */

type PropsSecao = { s: SecaoFicha; x: Ctx; formula: string; cabeca: object; alca: object }

function Secao({ s, x, formula, cabeca, alca }: Readonly<PropsSecao>) {
  const raiz = useRef<HTMLElement>(null)
  const k = chaveFx(x.f.id, 's:' + s.nome)
  const ed = useBloco(k, raiz, {})
  const [nome, setNome] = useState(s.nome)
  useEffect(() => setNome(s.nome), [s.nome])

  function renomeia(): void {
    const novo = nome.trim().slice(0, 60)
    if (novo === s.nome || (!novo && s.nome === 'Geral')) {
      setNome(s.nome)
      return
    }
    const final = novo || 'Geral'
    x.muda({ ...x.c, campos: x.c.campos.map((y) => (nomeDaSecao(y) === s.nome ? { ...y, sec: novo } : y)) })
    if (edicaoAberta() !== k) return
    encerraSemLimpar()
    pedeFoco(chaveFx(x.f.id, 's:' + final), 'sec')
    abreEdicao(chaveFx(x.f.id, 's:' + final))
  }

  function tira(): void {
    encerraSemLimpar()
    x.tira('Seção ' + s.nome + ' removida', { ...x.c, campos: x.c.campos.filter((y) => nomeDaSecao(y) !== s.nome) })
  }

  function campoNovo(e: MouseEvent<HTMLButtonElement>): void {
    escolheTipo(e.currentTarget, 'Tipo do campo novo', null, false, (t) => {
      const ult = x.c.campos.reduce((a, y, i) => (nomeDaSecao(y) === s.nome ? i : a), -1)
      const campos = [...x.c.campos]
      campos.splice(ult + 1, 0, {
        sec: s.nome === 'Geral' ? '' : s.nome,
        rot: '',
        tipo: t as TipoCampoFicha,
        val: '',
        max: '',
      })
      pedeFoco(k, 'c.' + (ult + 1) + '.rot')
      x.muda({ ...x.c, campos })
    })
  }

  function teclaNome(e: EventoTecla<HTMLInputElement>): void {
    if (e.key === 'Enter') {
      e.preventDefault()
      renomeia()
    }
  }

  return (
    <section // NOSONAR
      ref={raiz}
      className={'fxsec' + (ed ? ' ed' : '')}
      data-item={s.si}
      data-nlb={ed ? k : undefined}
      onKeyDown={ed ? teclaDoBloco : undefined}
    >
      <div className="fxsechd" {...cabeca}>
        <button {...alca} aria-label={'Mover a seção ' + s.nome}>
          {ALCA}
        </button>
        {ed ? (
          <h4 className="cresce">
            <input
              className="nl"
              data-nl="sec"
              data-fs={s.si}
              value={nome}
              placeholder="Nome da seção"
              aria-label="Nome da seção"
              autoComplete="off"
              onChange={(e) => setNome(e.target.value)}
              onBlur={renomeia}
              onKeyDown={teclaNome}
            />
          </h4>
        ) : (
          <h4 className="cresce">{s.nome}</h4>
        )}
        {ed && (
          <button
            type="button"
            className="tbtn d ico"
            data-fsx={s.si}
            title={'Remover a seção ' + s.nome}
            aria-label={'Remover a seção ' + s.nome}
            onClick={tira}
          >
            {ICONE_TIRAR}
          </button>
        )}
        <Lapis k={k} rotulo={'a seção ' + s.nome} />
      </div>
      {ed ? (
        <>
          <ListaEditavel s={s} x={x} k={k} grupo="r" />
          <ListaEditavel s={s} x={x} k={k} grupo="n" />
          <div className="fxfim">
            <button type="button" className="addbtn" data-fadd={s.si} onClick={campoNovo}>
              + Campo
            </button>
            <button type="button" className="btn sec m" data-nl-pronto onClick={() => fechaEdicao()}>
              Pronto
            </button>
          </div>
        </>
      ) : (
        <>
          {s.resto.map((o) => (
            <CampoEmJogo key={o.i} o={o} x={x} />
          ))}
          {s.nums.length > 0 && (
            <div className="fxnums">
              {s.nums.map((o) => (
                <NumeroEmJogo key={o.i} o={o} x={x} formula={formula} />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

function Secoes({ x, formula }: Readonly<{ x: Ctx; formula: string }>) {
  const secoes = secoesDe(x.c)
  const ord = useOrdena<HTMLDivElement>({
    n: secoes.length,
    rotulo: (i) => secoes[i]?.nome ?? '',
    move: (de, para) => x.muda({ ...x.c, campos: moveSecao(x.c, de, para) }),
  })
  if (!secoes.length) return <Vazio chave="ficha">Ficha vazia. Use “+ Seção” para começar.</Vazio>
  return (
    <div className="fxsecs" ref={ord.lista}>
      {ord.ordem().map((i) => {
        const s = secoes[i]
        return s ? <Secao key={i} s={s} x={x} formula={formula} cabeca={ord.cabeca(i)} alca={ord.alca(i)} /> : null
      })}
    </div>
  )
}

/* ---------- FICHA ---------- */

function FichaAberta({ id, alca, fechar }: Readonly<{ id: number; alca: { id: number }; fechar: () => void }>) {
  const f = useFichas((e) => e.lista.find((y) => y.id === id))
  const cid = useFichas((e) => e.cid)
  const mestre = useApp((e) => e.papel === 'MESTRE')
  const formula = useApp((e) => formulaDaMesa(e.mesaBruta))
  const [toks, setToks] = useState<TokenDaFicha[] | null>(null)

  const carrega = useCallback(() => {
    if (cid === null) return
    api<TokenDaFicha[]>('/api/c/' + cid + '/fichas/' + id + '/tokens')
      .then((l) => {
        const lista = Array.isArray(l) ? l : []
        setToks(lista)
        lembraImagemDoToken(id, lista.find((t) => t.img)?.img ?? '')
      })
      .catch(() => setToks([]))
  }, [cid, id])

  useEffect(() => {
    carrega()
  }, [carrega])

  const titulo = f ? tituloDa(f, mestre) : ''
  useEffect(() => {
    if (titulo && alca.id) mudaJanela(alca.id, { titulo })
  }, [titulo, alca])

  if (!f || cid === null) return <p className="empty">Essa ficha não existe mais.</p>

  const c = conteudoDe(f)
  const x: Ctx = {
    f,
    c,
    cid,
    mestre,
    muda: (nc) => mudaFicha(id, { c: nc }),
    tira: (msg, nc) => {
      const antes = f.json ?? '{}'
      mudaFicha(id, { c: nc })
      avisoAcao(msg, 'Desfazer', () => {
        mudaFicha(id, { c: conteudoDe({ json: antes }) })
        aviso('Desfeito', 'ok')
        void gravaPendente(id).then(carrega)
      })
    },
    tokensMudaram: () => {
      void gravaPendente(id).then(carrega)
    },
    fechar,
  }

  function novaSecao(): void {
    const nomes = new Set(secoesDe(c).map((s) => s.nome))
    const nome = (i: number) => (i > 1 ? 'Nova seção ' + i : 'Nova seção')
    let i = 1
    while (nomes.has(nome(i))) i += 1
    const n = nome(i)
    const k = chaveFx(id, 's:' + n)
    pedeFoco(k, 'sec')
    x.muda({ ...c, campos: [...c.campos, { sec: n, rot: '', tipo: 'texto', val: '', max: '' }] })
    abreEdicao(k)
  }

  return (
    <div id="fxBody">
      <Topo x={x} tokens={<Tokens x={x} toks={toks} carrega={carrega} />} />
      <Secoes x={x} formula={formula} />
      <div className="fxfim fxbase">
        <button type="button" className="btn sec m" id="fxAddSec" onClick={novaSecao}>
          + Seção
        </button>
      </div>
    </div>
  )
}

export async function abrirFichaPorId(cid: number, id: number, origem?: Element | null): Promise<void> {
  let f = fichaDaLista(id)
  if (!f) {
    await carregaFichas(cid, true)
    f = fichaDaLista(id)
  }
  if (f) abrirFicha(f, { origem })
  else aviso('Essa ' + vocabAgora().vmin('ficha') + ' não existe mais ou não é sua.', 'aviso')
}
