import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { useOrdemDaTabela } from '@/shared/ui/table-sort'
import type { ColunaOrdenavel } from '@/shared/lib/table-order'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { useVocab } from '@/shared/state/state'
import { gravarLocal, lerLocal } from '@/shared/state/store'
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
    l.push({
      texto:
        s.suporteAberto === 1
          ? t('1 mensagem de suporte em aberto.')
          : t('{{n}} mensagens de suporte em aberto.', { n: s.suporteAberto }),
      aj: 'chamados',
      rot: t('Ler'),
    })
  if (s.suporteNaoEnviado)
    l.push({
      texto:
        s.suporteNaoEnviado === 1
          ? t('1 mensagem de suporte não saiu por e-mail.')
          : t('{{n}} mensagens de suporte não saíram por e-mail.', { n: s.suporteNaoEnviado }),
      aj: 'integracoes',
      rot: t('Ver o e-mail'),
    })
  if (!s.emailConfigurado)
    l.push({
      texto: t('O e-mail não está configurado: ninguém consegue redefinir a senha sozinho.'),
      aj: 'integracoes',
      rot: t('Configurar'),
    })
  if (!s.urlPublica) l.push({ texto: t('Falta o endereço público do site (URL_PUBLICA).') })
  if (!s.iaConfigurada)
    l.push({
      texto: t('Sem chave da IA, a pergunta à IA fica desligada.'),
      aj: 'integracoes',
      rot: t('Adicionar a chave'),
    })
  if (a.pendentes) l.push({ texto: t('{{arquivos}} ainda a caminho do bucket.', { arquivos: arquivos(a.pendentes) }) })
  if ((a.total ?? 0) > 0 && usoVolume >= 90)
    l.push({ texto: t('O volume está com {{usoVolume}}% usado.', { usoVolume }) })
  if (a.noVolume)
    l.push({ texto: t('{{mb}} no volume já estão no bucket e podem ser liberados.', { mb: mb(a.noVolume) }) })
  if ((a.limite ?? 0) > 0 && pc(a.usado, a.limite) >= 90)
    l.push({ texto: t('O bucket está com {{pc}}% do limite que você definiu.', { pc: pc(a.usado, a.limite) }) })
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
    t('Limite do bucket'),
    [{ k: 'gb', rot: t('Limite (GB)'), tipo: 'num', dica: t('Vazio tira o limite.') }],
    { gb },
    {
      salvar: async (w) => {
        const v = w.gb === '' || w.gb == null ? '' : String(w.gb)
        await api('/api/admin/config', { method: 'PUT', body: { cofreLimiteGb: v } })
        aviso(v ? t('Limite do bucket: {{v}} GB', { v }) : t('Bucket sem limite'), 'ok')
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
  let chipBucket = a.remoto ? 'S3' : t('pasta local')
  if (limite > 0) chipBucket = t('{{volPc}}% usado', { volPc: bucketPc })
  return (
    <section className="fld sis-sec" aria-labelledby="sisSvcT">
      <h3 className="flb" id="sisSvcT">
        {t('Serviços')}
      </h3>
      <div className="sis-svcs">
        <article className="sis-svc">
          <header>
            <b>web</b>
            <span className="chip ok">{t('No ar')}</span>
          </header>
          <p className="sm muted m0">{t('Entrega as páginas do site.')}</p>
          <dl className="sis-dl">
            <dt>{t('Endereço público')}</dt>
            {s.urlPublica ? (
              <dd>
                <a className="dourado quebra" href={s.urlPublica} target="_blank" rel="noopener">
                  {s.urlPublica}
                </a>
              </dd>
            ) : (
              <dd className="perigo-tx">{t('Não configurado')}</dd>
            )}
          </dl>
        </article>
        <article className="sis-svc">
          <header>
            <b>{d.servico || 'api'}</b>
            <span className="chip ok">{t('No ar')}</span>
          </header>
          <p className="sm muted m0">{t('Contas, campanhas, arquivos e tempo real.')}</p>
          <dl className="sis-dl">
            <dt>{t('No ar há')}</dt>
            <dd>{duracao(s.noArDesde ? Date.now() - s.noArDesde : 0)}</dd>
            <dt>{t('Memória')}</dt>
            <dd>
              <Medidor pct={memPc} />
              {t('{{mb}} de {{mb2}} em uso', { mb: mb(s.memoriaUsada ?? 0), mb2: mb(s.memoriaMax ?? 0) })}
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
                <dt>{t('Ambiente')}</dt>
                <dd>{d.ambiente}</dd>
              </>
            )}
            {d.privado && (
              <>
                <dt>{t('Rede privada')}</dt>
                <dd>
                  <code className="quebra">{d.privado}</code>
                </dd>
              </>
            )}
          </dl>
        </article>
        <article className="sis-svc">
          <header>
            <b>{t('Banco')}</b>
            <span className="chip ok">{t('No ar')}</span>
          </header>
          <p className="sm muted m0">{t('Contas, campanhas, guia, mesa, fichas e mapas.')}</p>
          <dl className="sis-dl">
            <dt>{t('Banco')}</dt>
            <dd>{s.banco || '?'}</dd>
          </dl>
        </article>
        <article className="sis-svc">
          <header>
            <b>Bucket</b>
            <span className={'chip' + (bucketPc >= 90 ? ' b' : ' ok')}>{chipBucket}</span>
          </header>
          <p className="sm muted m0">{t('Os arquivos originais: livros, trilha, imagens e modelos.')}</p>
          <dl className="sis-dl">
            <dt>{t('Onde')}</dt>
            <dd>{a.cofre || '?'}</dd>
            <dt>{t('Ocupa')}</dt>
            <dd>
              {limite > 0 ? (
                <>
                  <Medidor pct={bucketPc} />
                  {t('{{mb}} de {{limite}} em uso', { mb: mb(a.usado ?? 0), limite: mb(limite) })}
                </>
              ) : (
                <>{t('{{mb}} em uso, sem limite definido', { mb: mb(a.usado ?? 0) })}</>
              )}
              {!!a.modelos && (
                <span className="sis-sub">{t('{{mb}} são dos modelos de campanha', { mb: mb(a.modelos) })}</span>
              )}
            </dd>
            {!!a.pendentes && (
              <>
                <dt>{t('Falta copiar')}</dt>
                <dd className="perigo-tx">{arquivos(a.pendentes)}</dd>
              </>
            )}
          </dl>
          <div className="addrow">
            <button type="button" className="tbtn" id="sisLimite" onClick={() => limiteDoBucket(limite, recarrega)}>
              {limite > 0 ? t('Mudar o limite') : t('Definir um limite')}
            </button>
          </div>
        </article>
        <article className="sis-svc">
          <header>
            <b>{t('Volume')}</b>
            <span className={'chip' + (volPc >= 90 ? ' b' : ' ok')}>
              {(a.total ?? 0) > 0 ? t('{{volPc}}% usado', { volPc }) : t('Sem medida')}
            </span>
          </header>
          <p className="sm muted m0">{t('Índice de busca, miniaturas e cache.')}</p>
          <dl className="sis-dl">
            {(a.total ?? 0) > 0 && (
              <>
                <dt>{t('Ocupa')}</dt>
                <dd>
                  <Medidor pct={volPc} />
                  {t('{{mb}} de {{mb2}} em uso', { mb: mb((a.total ?? 0) - (a.livre ?? 0)), mb2: mb(a.total ?? 0) })}
                </dd>
              </>
            )}
            <dt>{t('Pasta')}</dt>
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
    { id: 'arquivos', rotulo: t('Arquivos'), valor: (c) => c.arquivos },
    { id: 'tamanho', rotulo: t('Tamanho'), valor: (c) => c.bytes },
    { id: 'compartilhados', rotulo: t('Compartilhados'), valor: (c) => c.compartilhados },
  ]
}

function EspacoUsado({ a }: Readonly<{ a: Armazenamento }>) {
  const { Vm, vmin } = useVocab()
  const lista = a.porCampanha ?? []
  const rotCampanha = Vm('campanha')
  const colunas = useMemo(() => colunasDoEspaco(rotCampanha), [rotCampanha])
  const ord = useOrdemDaTabela('sis:arm', lista, colunas)
  const pg = usePaginacao(
    'sis:arm',
    ord.lista,
    10,
    t('Páginas do espaço por {{campanha}}', { campanha: vmin('campanha') }),
    { fixa: true },
  )
  return (
    <>
      <p className="sm m0">
        {frase(t('Os arquivos guardados ocupam <1>{{mb}}</1>', { mb: mb(a.usado ?? 0) }), [(x) => <b>{x}</b>])}
        {!!a.noVolume && (
          <>
            {frase(t(', e <1>{{mb}}</1> de cópias antigas no volume já podem ser liberadas', { mb: mb(a.noVolume) }), [
              (x) => <b>{x}</b>,
            ])}
          </>
        )}
        .
        {!!a.compartilhados && (
          <>
            {' '}
            {frase(t('Arquivos repetidos economizaram <1>{{mb}}</1>.', { mb: mb(a.economizado ?? 0) }), [
              (x) => <b>{x}</b>,
            ])}
          </>
        )}
      </p>
      {lista.length > 0 && (
        <div className="sis-armtab">
          {ord.escolha}
          {pg.nav}
          <div className="sis-tabw">
            <table className="sis-tab">
              <caption className="sr-only">{t('Espaço por {{campanha}}', { campanha: vmin('campanha') })}</caption>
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
                    <td className="num" data-rot={t('Arquivos')}>
                      {c.arquivos}
                    </td>
                    <td className="num" data-rot={t('Tamanho')}>
                      {mb(c.bytes)}
                    </td>
                    <td className="num" data-rot={t('Compartilhados')}>
                      {c.compartilhados}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="sm muted">
            {t('Inclui arquivos divididos com outras {{campanhas}}.', { campanhas: vmin('campanhas') })}
          </p>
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
      const copiado =
        n === 1
          ? t('{{arquivos}} copiado para o bucket', { arquivos: arquivos(n) })
          : t('{{arquivos}} copiados para o bucket', { arquivos: arquivos(n) })
      if (r.faltando)
        aviso(
          arquivos(r.faltando) + (r.faltando === 1 ? ' ' + t('não foi encontrado') : ' ' + t('não foram encontrados')),
          'aviso',
        )
      else aviso(n ? copiado : t('Tudo já está no bucket'), 'ok')
      recarrega()
    } catch (e) {
      falhou(e)
    } finally {
      setCopiando(false)
    }
  }

  async function libera(): Promise<void> {
    const sim = await confirmar(t('Apaga do volume o que já está no bucket.'), {
      titulo: t('Liberar o volume?'),
      sim: t('Liberar'),
    })
    if (!sim) return
    setLiberando(true)
    try {
      const r = await api<{ liberado?: number }>('/api/admin/armazenamento/liberar', { method: 'POST' })
      aviso(r.liberado ? t('{{mb}} liberados no volume', { mb: mb(r.liberado) }) : t('Nada a liberar'), 'ok')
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
        {copiando ? t('Copiando…') : t('Copiar para o bucket agora')}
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
        {liberando ? t('Liberando…') : t('Liberar o volume')}
      </button>
    </div>
  )
}

const ULTIMA_VISAO = 'grim_visao_geral'

function ultimaVisao(): Estado | null {
  try {
    const v = JSON.parse(lerLocal(ULTIMA_VISAO) || 'null') as Partial<Estado> | null
    return v?.a && v.s && v.d ? { a: v.a, s: v.s, d: v.d, orfas: v.orfas ?? 0 } : null
  } catch {
    return null
  }
}

export function VisaoGeral({ vai }: Readonly<{ vai: (id: string) => void }>) {
  const { vmin } = useVocab()
  const [e, setE] = useState<Estado | null>(ultimaVisao)
  const [erro, setErro] = useState('')

  const carrega = useCallback(() => {
    setErro('')
    Promise.all([
      api<{ armazenamento?: Armazenamento; sistema?: Sistema; deploy?: Deploy }>('/api/admin/sistema'),
      api<{ mestres?: string[] }[]>('/api/admin/campanhas').catch(() => null),
    ])
      .then(([r, cs]) => {
        const orfas = Array.isArray(cs) ? cs.filter((c) => !(c.mestres ?? []).length).length : 0
        const novo = { a: r.armazenamento ?? {}, s: r.sistema ?? {}, d: r.deploy ?? {}, orfas }
        setE(novo)
        gravarLocal(ULTIMA_VISAO, JSON.stringify(novo))
        setErro('')
      })
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [])

  useEffect(carrega, [carrega])

  if (erro && !e)
    return <ErroAoCarregar texto={t('Não consegui ler o estado do servidor: {{erro}}', { erro })} tentar={carrega} />
  if (!e) return <CarregandoLista />
  const { s, a } = e
  const avisos = avisosDe(s, a)
  const kpis = [
    { n: String(s.contas ?? 0), rot: t('contas'), sub: '', alerta: false },
    {
      n: String(s.campanhas ?? 0),
      rot: vmin('campanhas'),
      sub: e.orfas ? t('{{orfas}} sem {{mestre}}', { orfas: e.orfas, mestre: vmin('mestre') }) : '',
      alerta: false,
    },
    {
      n: String(s.conectados ?? 0),
      rot: t('conectadas agora'),
      sub: t('com uma {{campanha}} aberta', { campanha: vmin('campanha') }),
      alerta: false,
    },
    { n: String(s.suporteAberto ?? 0), rot: t('suporte em aberto'), sub: '', alerta: !!s.suporteAberto },
    { n: mb(a.usado ?? 0), rot: t('no bucket'), sub: '', alerta: false },
  ]
  return (
    <>
      <p className="lead" data-monta>
        {t('Como está o servidor, o que pede atenção e onde estão os arquivos.')}
      </p>
      <div id="sisGeral" data-monta>
        <ul className="sis-kpis" aria-label={t('Números do servidor')}>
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
              {t('Pede atenção')}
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
          {t('Armazenamento')}
        </h3>
        <div id="sisArm">
          <EspacoUsado a={a} />
        </div>
        <Acoes a={a} recarrega={carrega} />
        <p className="sm muted">
          {t(
            'A cópia para o bucket também acontece sozinha a cada inicialização. Liberar o volume apaga só o que o bucket já tem.',
          )}
        </p>
      </section>
    </>
  )
}
