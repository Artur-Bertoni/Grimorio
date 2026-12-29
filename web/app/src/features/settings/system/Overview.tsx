import { useCallback, useEffect, useMemo, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { useOrdemDaTabela } from '@/shared/ui/table-sort'
import type { ColunaOrdenavel } from '@/shared/lib/table-order'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { useVocab } from '@/shared/state/state'
import { mb } from '@/shared/lib/transfer'
import { formulario } from '@/shared/forms/form'
import { confirmar } from '@/shared/layers/confirm'
import { aviso } from '@/shared/layers/layers'
import { arquivos, duracao, falhou, pc } from './common'

type PorCampanha = { id: number; nome: string; arquivos: number; bytes: number; compartilhados: number }
type Armazenamento = {
  cofre?: string
  remoto?: boolean
  pendentes?: number
  noVolume?: number
  limite?: number
  modelos?: number
  livre?: number
  total?: number
  usado?: number
  economizado?: number
  compartilhados?: number
  porCampanha?: PorCampanha[]
}
type Sistema = {
  banco?: string
  volumeDir?: string
  java?: string
  memoriaUsada?: number
  memoriaMax?: number
  noArDesde?: number
  contas?: number
  campanhas?: number
  suporteNaoEnviado?: number
  suporteAberto?: number
  conectados?: number
  urlPublica?: string
  iaConfigurada?: boolean
  emailConfigurado?: boolean
}
type Deploy = {
  servico?: string
  ambiente?: string
  commit?: string
  ramo?: string
  mensagem?: string
  privado?: string
}
type Estado = { a: Armazenamento; s: Sistema; d: Deploy; orfas: number }
type Aviso = { texto: string; aj?: string; rot?: string }

const GB = 1073741824

function avisosDe(s: Sistema, a: Armazenamento): Aviso[] {
  const l: Aviso[] = []
  const usoVolume = pc((a.total ?? 0) - (a.livre ?? 0), a.total)
  if (s.suporteAberto)
    l.push({ texto: s.suporteAberto + ' mensagem(ns) de suporte em aberto.', aj: 'chamados', rot: 'Ler' })
  if (s.suporteNaoEnviado)
    l.push({
      texto: s.suporteNaoEnviado + ' mensagem(ns) de suporte não saíram por e-mail.',
      aj: 'integracoes',
      rot: 'Ver o e-mail',
    })
  if (!s.emailConfigurado)
    l.push({
      texto: 'O e-mail não está configurado: ninguém consegue redefinir a senha sozinho.',
      aj: 'integracoes',
      rot: 'Configurar',
    })
  if (!s.urlPublica) l.push({ texto: 'Falta o endereço público do site (URL_PUBLICA).' })
  if (!s.iaConfigurada)
    l.push({ texto: 'Sem chave da IA, a pergunta à IA fica desligada.', aj: 'integracoes', rot: 'Adicionar a chave' })
  if (a.pendentes) l.push({ texto: arquivos(a.pendentes) + ' ainda a caminho do bucket.' })
  if ((a.total ?? 0) > 0 && usoVolume >= 90) l.push({ texto: 'O volume está com ' + usoVolume + '% usado.' })
  if (a.noVolume) l.push({ texto: mb(a.noVolume) + ' no volume já estão no bucket e podem ser liberados.' })
  if ((a.limite ?? 0) > 0 && pc(a.usado, a.limite) >= 90)
    l.push({ texto: 'O bucket está com ' + pc(a.usado, a.limite) + '% do limite que você definiu.' })
  return l
}

function Medidor({ pct }: Readonly<{ pct: number }>) {
  return (
    <span className="sis-medidor" aria-hidden="true">
      <i style={{ width: pct + '%' }} />
    </span>
  )
}

function limiteDoBucket(atual: number, depois: () => void): void {
  const gb = atual > 0 ? Math.round((atual / GB) * 100) / 100 : ''
  formulario(
    'Limite do bucket',
    [{ k: 'gb', rot: 'Limite (GB)', tipo: 'num', dica: 'Vazio tira o limite.' }],
    { gb },
    {
      salvar: async (w) => {
        const v = w.gb === '' || w.gb == null ? '' : String(w.gb)
        await api('/api/admin/config', { method: 'PUT', body: { cofreLimiteGb: v } })
        aviso(v ? 'Limite do bucket: ' + v + ' GB' : 'Bucket sem limite', 'ok')
        depois()
      },
    },
  )
}

function Servicos({ e, recarrega }: Readonly<{ e: Estado; recarrega: () => void }>) {
  const { s, d, a } = e
  const memPc = pc(s.memoriaUsada, s.memoriaMax)
  const volPc = pc((a.total ?? 0) - (a.livre ?? 0), a.total)
  const bucketPc = pc(a.usado, a.limite)
  const limite = a.limite ?? 0
  let chipBucket = a.remoto ? 'S3' : 'pasta local'
  if (limite > 0) chipBucket = bucketPc + '% usado'
  return (
    <section className="fld sis-sec" aria-labelledby="sisSvcT">
      <h3 className="flb" id="sisSvcT">
        Serviços
      </h3>
      <div className="sis-svcs">
        <article className="sis-svc">
          <header>
            <b>web</b>
            <span className="chip ok">no ar</span>
          </header>
          <p className="sm muted m0">Entrega as páginas do site.</p>
          <dl className="sis-dl">
            <dt>Endereço público</dt>
            {s.urlPublica ? (
              <dd>
                <a className="dourado quebra" href={s.urlPublica} target="_blank" rel="noopener">
                  {s.urlPublica}
                </a>
              </dd>
            ) : (
              <dd className="perigo-tx">não configurado</dd>
            )}
          </dl>
        </article>
        <article className="sis-svc">
          <header>
            <b>{d.servico || 'api'}</b>
            <span className="chip ok">no ar</span>
          </header>
          <p className="sm muted m0">Contas, campanhas, arquivos e tempo real.</p>
          <dl className="sis-dl">
            <dt>No ar há</dt>
            <dd>{duracao(s.noArDesde ? Date.now() - s.noArDesde : 0)}</dd>
            <dt>Memória</dt>
            <dd>
              <Medidor pct={memPc} />
              {mb(s.memoriaUsada ?? 0)} de {mb(s.memoriaMax ?? 0)} em uso
            </dd>
            <dt>Java</dt>
            <dd>{s.java || '?'}</dd>
            {d.commit && (
              <>
                <dt>Deploy</dt>
                <dd>
                  <code>{d.commit.slice(0, 7)}</code>
                  {d.ramo && <span className="muted"> · {d.ramo}</span>}
                  {d.mensagem && <span className="sis-msg">{d.mensagem}</span>}
                </dd>
              </>
            )}
            {d.ambiente && (
              <>
                <dt>Ambiente</dt>
                <dd>{d.ambiente}</dd>
              </>
            )}
            {d.privado && (
              <>
                <dt>Rede privada</dt>
                <dd>
                  <code className="quebra">{d.privado}</code>
                </dd>
              </>
            )}
          </dl>
        </article>
        <article className="sis-svc">
          <header>
            <b>Banco</b>
            <span className="chip ok">no ar</span>
          </header>
          <p className="sm muted m0">Contas, campanhas, guia, mesa, fichas e mapas.</p>
          <dl className="sis-dl">
            <dt>Banco</dt>
            <dd>{s.banco || '?'}</dd>
          </dl>
        </article>
        <article className="sis-svc">
          <header>
            <b>Bucket</b>
            <span className={'chip' + (bucketPc >= 90 ? ' b' : ' ok')}>{chipBucket}</span>
          </header>
          <p className="sm muted m0">Os arquivos originais: livros, trilha, imagens e modelos.</p>
          <dl className="sis-dl">
            <dt>Onde</dt>
            <dd>{a.cofre || '?'}</dd>
            <dt>Ocupa</dt>
            <dd>
              {limite > 0 ? (
                <>
                  <Medidor pct={bucketPc} />
                  {mb(a.usado ?? 0)} de {mb(limite)} em uso
                </>
              ) : (
                <>{mb(a.usado ?? 0)} em uso, sem limite definido</>
              )}
              {!!a.modelos && <span className="sis-sub">{mb(a.modelos)} são dos modelos de campanha</span>}
            </dd>
            {!!a.pendentes && (
              <>
                <dt>Falta copiar</dt>
                <dd className="perigo-tx">{arquivos(a.pendentes)}</dd>
              </>
            )}
          </dl>
          <div className="addrow">
            <button type="button" className="tbtn" id="sisLimite" onClick={() => limiteDoBucket(limite, recarrega)}>
              {limite > 0 ? 'Mudar o limite' : 'Definir um limite'}
            </button>
          </div>
        </article>
        <article className="sis-svc">
          <header>
            <b>Volume</b>
            <span className={'chip' + (volPc >= 90 ? ' b' : ' ok')}>
              {(a.total ?? 0) > 0 ? volPc + '% usado' : 'sem medida'}
            </span>
          </header>
          <p className="sm muted m0">Índice de busca, miniaturas e cache.</p>
          <dl className="sis-dl">
            {(a.total ?? 0) > 0 && (
              <>
                <dt>Ocupa</dt>
                <dd>
                  <Medidor pct={volPc} />
                  {mb((a.total ?? 0) - (a.livre ?? 0))} de {mb(a.total ?? 0)} em uso
                </dd>
              </>
            )}
            <dt>Pasta</dt>
            <dd>
              <code className="quebra">{s.volumeDir || '?'}</code>
            </dd>
          </dl>
        </article>
      </div>
    </section>
  )
}

function colunasDoEspaco(campanha: string): ColunaOrdenavel<PorCampanha>[] {
  return [
    { id: 'campanha', rotulo: campanha, valor: (c) => c.nome },
    { id: 'arquivos', rotulo: 'Arquivos', valor: (c) => c.arquivos },
    { id: 'tamanho', rotulo: 'Tamanho', valor: (c) => c.bytes },
    { id: 'compartilhados', rotulo: 'Compartilhados', valor: (c) => c.compartilhados },
  ]
}

function EspacoUsado({ a }: Readonly<{ a: Armazenamento }>) {
  const { Vm, vmin } = useVocab()
  const lista = a.porCampanha ?? []
  const rotCampanha = Vm('campanha')
  const colunas = useMemo(() => colunasDoEspaco(rotCampanha), [rotCampanha])
  const ord = useOrdemDaTabela('sis:arm', lista, colunas)
  const pg = usePaginacao('sis:arm', ord.lista, 10, 'Páginas do espaço por ' + vmin('campanha'), { fixa: true })
  return (
    <>
      <p className="sm m0">
        Os arquivos guardados ocupam <b>{mb(a.usado ?? 0)}</b>
        {!!a.noVolume && (
          <>
            , e <b>{mb(a.noVolume)}</b> de cópias antigas no volume já podem ser liberadas
          </>
        )}
        .
        {!!a.compartilhados && (
          <>
            {' '}
            Arquivos repetidos economizaram <b>{mb(a.economizado ?? 0)}</b>.
          </>
        )}
      </p>
      {lista.length > 0 && (
        <div className="sis-armtab">
          {ord.escolha}
          {pg.nav}
          <div className="sis-tabw">
            <table className="sis-tab">
              <caption className="sr-only">Espaço por {vmin('campanha')}</caption>
              <thead>
                <tr>
                  {ord.cab('campanha')}
                  {ord.cab('arquivos', { className: 'num' })}
                  {ord.cab('tamanho', { className: 'num' })}
                  {ord.cab('compartilhados', { className: 'num' })}
                </tr>
              </thead>
              <tbody>
                {pg.itens.map((c) => (
                  <tr key={c.id}>
                    <td data-rot="">{c.nome}</td>
                    <td className="num" data-rot="Arquivos">
                      {c.arquivos}
                    </td>
                    <td className="num" data-rot="Tamanho">
                      {mb(c.bytes)}
                    </td>
                    <td className="num" data-rot="Compartilhados">
                      {c.compartilhados}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="sm muted">Inclui arquivos divididos com outras {vmin('campanhas')}.</p>
        </div>
      )}
    </>
  )
}

function Acoes({ a, recarrega }: Readonly<{ a: Armazenamento; recarrega: () => void }>) {
  const [copiando, setCopiando] = useState(false)
  const [liberando, setLiberando] = useState(false)

  async function copia(): Promise<void> {
    setCopiando(true)
    try {
      const r = await api<{ copiados?: number; modelos?: number; faltando?: number }>(
        '/api/admin/armazenamento/migrar',
        { method: 'POST' },
      )
      const n = (r.copiados ?? 0) + (r.modelos ?? 0)
      if (r.faltando)
        aviso(arquivos(r.faltando) + (r.faltando === 1 ? ' não foi encontrado' : ' não foram encontrados'), 'aviso')
      else
        aviso(
          n ? arquivos(n) + (n === 1 ? ' copiado' : ' copiados') + ' para o bucket' : 'Tudo já está no bucket',
          'ok',
        )
      recarrega()
    } catch (e) {
      falhou(e)
    } finally {
      setCopiando(false)
    }
  }

  async function libera(): Promise<void> {
    const sim = await confirmar('Apaga do volume o que já está no bucket.', {
      titulo: 'Liberar o volume?',
      sim: 'Liberar',
    })
    if (!sim) return
    setLiberando(true)
    try {
      const r = await api<{ liberado?: number }>('/api/admin/armazenamento/liberar', { method: 'POST' })
      aviso(r.liberado ? mb(r.liberado) + ' liberados no volume' : 'Nada a liberar', 'ok')
      recarrega()
    } catch (e) {
      falhou(e)
    } finally {
      setLiberando(false)
    }
  }

  return (
    <div className="addrow">
      <button
        type="button"
        className="btn sec m"
        id="sisMigra"
        disabled={copiando || !a.pendentes}
        onClick={() => {
          void copia()
        }}
      >
        {copiando ? 'Copiando…' : 'Copiar para o bucket agora'}
      </button>
      <button
        type="button"
        className="btn dang m"
        id="sisLibera"
        disabled={liberando || !a.noVolume}
        onClick={() => {
          void libera()
        }}
      >
        {liberando ? 'Liberando…' : 'Liberar o volume'}
      </button>
    </div>
  )
}

export function VisaoGeral({ vai }: Readonly<{ vai: (id: string) => void }>) {
  const { vmin } = useVocab()
  const [e, setE] = useState<Estado | null>(null)
  const [erro, setErro] = useState('')

  const carrega = useCallback(() => {
    setErro('')
    Promise.all([
      api<{ armazenamento?: Armazenamento; sistema?: Sistema; deploy?: Deploy }>('/api/admin/sistema'),
      api<{ mestres?: string[] }[]>('/api/admin/campanhas').catch(() => null),
    ])
      .then(([r, cs]) => {
        const orfas = Array.isArray(cs) ? cs.filter((c) => !(c.mestres ?? []).length).length : 0
        setE({ a: r.armazenamento ?? {}, s: r.sistema ?? {}, d: r.deploy ?? {}, orfas })
        setErro('')
      })
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [])

  useEffect(carrega, [carrega])

  if (erro && !e) return <ErroAoCarregar texto={'Não consegui ler o estado do servidor: ' + erro} tentar={carrega} />
  if (!e) return <CarregandoLista />
  const { s, a } = e
  const avisos = avisosDe(s, a)
  const kpis = [
    { n: String(s.contas ?? 0), rot: 'contas', sub: '', alerta: false },
    {
      n: String(s.campanhas ?? 0),
      rot: vmin('campanhas'),
      sub: e.orfas ? e.orfas + ' sem ' + vmin('mestre') : '',
      alerta: false,
    },
    {
      n: String(s.conectados ?? 0),
      rot: 'conectadas agora',
      sub: 'com uma ' + vmin('campanha') + ' aberta',
      alerta: false,
    },
    { n: String(s.suporteAberto ?? 0), rot: 'suporte em aberto', sub: '', alerta: !!s.suporteAberto },
    { n: mb(a.usado ?? 0), rot: 'no bucket', sub: '', alerta: false },
  ]
  return (
    <>
      <p className="lead" data-monta>
        Como está o servidor, o que pede atenção e onde estão os arquivos.
      </p>
      <div id="sisGeral" data-monta>
        <ul className="sis-kpis" aria-label="Números do servidor">
          {kpis.map((k) => (
            <li key={k.rot} className={'sis-kpi' + (k.alerta ? ' alerta' : '')}>
              <span className="sis-kn">{k.n}</span>
              <span className="sis-kr">{k.rot}</span>
              {k.sub && <span className="sis-ks">{k.sub}</span>}
            </li>
          ))}
        </ul>
        {avisos.length > 0 && (
          <section className="fld sis-sec" aria-labelledby="sisAvT">
            <h3 className="flb" id="sisAvT">
              Pede atenção
            </h3>
            <ul className="sis-avisos">
              {avisos.map((x) => (
                <li key={x.texto}>
                  <span className="sis-dot" aria-hidden="true" />
                  <span className="cresce">{x.texto}</span>
                  {x.aj && (
                    <button type="button" className="tbtn" data-sisir={x.aj} onClick={() => vai(x.aj ?? '')}>
                      {x.rot}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        <Servicos e={e} recarrega={carrega} />
      </div>
      <section className="fld sis-sec" aria-labelledby="sisArmT" data-monta>
        <h3 className="flb" id="sisArmT">
          Armazenamento
        </h3>
        <div id="sisArm">
          <EspacoUsado a={a} />
        </div>
        <Acoes a={a} recarrega={carrega} />
        <p className="sm muted">
          A cópia para o bucket também acontece sozinha a cada inicialização. Liberar o volume apaga só o que o bucket
          já tem.
        </p>
      </section>
    </>
  )
}
