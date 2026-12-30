import { t } from '@/shared/i18n/i18n'
import { PartesDaCampanha } from '@/features/campaigns/campaign-parts'
import { motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { ehSecaoDoSistema, rotaDeConfiguracoes, type Direcao, type Rota } from '@/shared/navigation/routes'
import { Troca } from '@/shared/ui/stage'
import { Cabeca } from '@/shared/ui/page'
import { CarregandoLista } from '@/shared/ui/loading'
import { carregaGuia, useGuia } from '@/shared/state/guide'
import { campanhaAtual, useApp, useVocab } from '@/shared/state/state'
import { ESTREITA, useMedia } from '@/shared/lib/viewport'
import { useNivel } from '@/motion/level'
import { mola } from '@/motion/tokens'
import { MarcaNova } from '@/shared/ui/new-mark'
import { marcaVisto, piscaNovidade } from '@/shared/lib/news-marks'
import { Sobre } from './About'
import { Conta } from './Account'
import { Aparencia } from './Appearance'
import { AvancadoDaCampanha, DivulgacaoDaCampanha, GeralDaCampanha } from './CampaignOptions'
import { Membros } from './Members'
import { Movimento } from './Motion'
import { Notificacoes } from './Notifications'
import { Privacidade } from './Privacy'
import { GuiasDaConta } from './Guides'
import { Suporte } from './SupportSection'
import { Contas } from './system/Accounts'
import { Bestiario } from './system/Bestiary'
import { CampanhasDoSistema } from './system/Campaigns'
import { Integracoes } from './system/Integrations'
import { VisaoGeral } from './system/Overview'
import { MensagensDeSuporte } from './system/SupportInbox'
import { Modelos } from './system/Templates'
import { Uso } from './system/Usage'
import { procuraNasSecoes, type Achado } from './settings-search'
import { TERMOS_DAS_SECOES } from './settings-index'
import { CampoDaBusca, Marcado, mudaBusca, useBuscaAj, useDestaqueNoCorpo, vaiAoAchado } from './settings-search-ui'

type GrupoId = 'voce' | 'campanha' | 'sistema'

type Contexto = { cid: number | null; mestre: boolean; vai: (id: string) => void }

type Secao = { id: string; rotulo: string; guia?: boolean; corpo: (c: Contexto) => ReactNode }

type Grupo = { id: GrupoId; titulo: string; secoes: Secao[] }

type Vocab = ReturnType<typeof useVocab>

const chaveDaSecao = (g: GrupoId, id: string): string => (g === 'sistema' ? 'administracao/' : 'configuracoes/') + id

const GRUPOS: readonly GrupoId[] = ['voce', 'campanha', 'sistema']

const GUARDA_ABERTOS = 'grim_aj_grupos'

/* ---------- SEÇÕES ---------- */

function secoesDaCampanha(cid: number, { Vm }: Vocab): Secao[] {
  return [
    { id: 'geral', rotulo: t('Geral'), corpo: () => <GeralDaCampanha cid={cid} /> },
    { id: 'divulgacao', rotulo: t('Divulgação'), corpo: () => <DivulgacaoDaCampanha cid={cid} /> },
    {
      id: 'jogadores',
      rotulo: t('{{jogadores}} e convites', { jogadores: Vm('jogadores') }),
      corpo: () => <Membros cid={cid} />,
    },
    { id: 'partes', rotulo: t('Partes'), corpo: () => <PartesDaCampanha /> },
    { id: 'avancado', rotulo: t('Avançado'), corpo: () => <AvancadoDaCampanha cid={cid} /> },
  ]
}

const SEM_CONTA: ReadonlySet<string> = new Set(['aparencia', 'movimento', 'privacidade', 'sobre'])

function secoesDaPessoa(cid: number | null): Secao[] {
  const l: Secao[] = [
    { id: 'aparencia', rotulo: t('Aparência'), corpo: (c) => <Aparencia cid={c.cid} /> },
    { id: 'movimento', rotulo: t('Imersão'), corpo: () => <Movimento /> },
    { id: 'notificacoes', rotulo: t('Notificações'), corpo: () => <Notificacoes /> },
    { id: 'privacidade', rotulo: t('Segurança e privacidade'), corpo: () => <Privacidade /> },
  ]
  if (cid !== null) l.push({ id: 'tours', rotulo: t('Tours'), corpo: () => <GuiasDaConta /> })
  l.push(
    { id: 'conta', rotulo: t('Conta'), corpo: (c) => <Conta cid={c.cid} mestre={c.mestre} /> },
    { id: 'suporte', rotulo: t('Suporte'), corpo: () => <Suporte /> },
    { id: 'sobre', rotulo: t('Sobre o Grimório'), corpo: () => <Sobre /> },
  )
  return l
}

function UsoDoSistema() {
  const c = useApp((e) => e.campanhas.find((x) => x.papel === 'MESTRE') ?? e.campanhas[0] ?? null)
  return <Uso cid={c?.id ?? null} mestre={c?.papel === 'MESTRE'} />
}

function secoesDoSistema({ Vm }: Vocab): Secao[] {
  return [
    { id: 'visao-geral', rotulo: t('Visão geral'), corpo: (c) => <VisaoGeral vai={c.vai} /> },
    { id: 'contas', rotulo: t('Usuários'), corpo: () => <Contas /> },
    { id: 'campanhas', rotulo: Vm('campanhas'), corpo: () => <CampanhasDoSistema /> },
    { id: 'modelos', rotulo: t('Modelos de campanha'), corpo: () => <Modelos /> },
    { id: 'chamados', rotulo: t('Mensagens de suporte'), corpo: () => <MensagensDeSuporte /> },
    { id: 'integracoes', rotulo: t('Integrações'), corpo: () => <Integracoes /> },
    { id: 'uso', rotulo: t('Uso'), corpo: () => <UsoDoSistema /> },
    { id: 'bestiario', rotulo: t('Bestiário de efeitos'), corpo: () => <Bestiario /> },
  ]
}

/* ---------- NAVEGAÇÃO ---------- */

const PARADA: Direcao = { tipo: 'nenhuma' }

function direcaoEntre(ids: string[], de: string, para: string, lista: boolean): Direcao {
  if (lista) {
    if (!de && para) return { tipo: 'dentro' }
    if (de && !para) return { tipo: 'fora' }
  }
  return { tipo: 'lado', sinal: ids.indexOf(para) > ids.indexOf(de) ? 1 : -1 }
}

function ehGrupo(x: unknown): x is GrupoId {
  return typeof x === 'string' && (GRUPOS as readonly string[]).includes(x)
}

function guardados(): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(GUARDA_ABERTOS) || '{}')
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

const lugarGuardado = (dentro: boolean): string => (dentro ? 'dentro' : 'fora')

function abertosGuardados(dentro: boolean): GrupoId[] | null {
  const l = guardados()[lugarGuardado(dentro)]
  return Array.isArray(l) ? l.filter(ehGrupo) : null
}

function guardaAbertos(dentro: boolean, l: ReadonlySet<GrupoId>): void {
  try {
    sessionStorage.setItem(GUARDA_ABERTOS, JSON.stringify({ ...guardados(), [lugarGuardado(dentro)]: [...l] }))
  } catch {
    return
  }
}

function useGruposAbertos(dentro: boolean, padrao: GrupoId, forcados: GrupoId[]) {
  const chave = forcados.join(',')
  const [abertos, setAbertos] = useState<ReadonlySet<GrupoId>>(
    () => new Set([...(abertosGuardados(dentro) ?? [padrao]), ...forcados]),
  )
  const [visto, setVisto] = useState(chave)
  if (visto !== chave) {
    setVisto(chave)
    if (forcados.some((g) => !abertos.has(g))) setAbertos(new Set([...abertos, ...forcados]))
  }
  function alterna(g: GrupoId): void {
    const novo = new Set(abertos)
    if (novo.has(g)) novo.delete(g)
    else novo.add(g)
    setAbertos(novo)
    guardaAbertos(dentro, novo)
  }
  return { abertos, alterna }
}

function usePedidoDeConquistas(pediu: boolean, volta: () => void): void {
  const feito = useRef(false)
  useEffect(() => {
    if (!pediu) {
      feito.current = false
      return
    }
    if (feito.current) return
    feito.current = true
    volta()
    import('@/features/social/achievements').then((m) => m.abreConquistas(null)).catch(() => undefined)
  }, [pediu, volta])
}

/* ---------- PARTES ---------- */

function achadosDe(grupos: Grupo[], q: string): Map<string, Achado> | null {
  if (!q.trim()) return null
  const secoes = grupos
    .flatMap((g) => g.secoes)
    .map((s) => ({ id: s.id, rotulo: s.rotulo, termos: TERMOS_DAS_SECOES[s.id] ?? [] }))
  return new Map(procuraNasSecoes(secoes, q).map((a) => [a.id, a]))
}

function textoDoResultado(q: string, n: number): string {
  const termo = '“' + q.trim() + '”'
  if (!n) return t('Nada com {{termo}}.', { termo })
  return n + (n === 1 ? ' ' + t('seção com') + ' ' : ' ' + t('seções com') + ' ') + termo
}

function ResultadoDaBusca({ q, n }: Readonly<{ q: string; n: number }>) {
  return <output className={n ? 'sr-only' : 'ajnada sm muted'}>{textoDoResultado(q, n)}</output>
}

function Menu({
  grupos,
  abertos,
  alterna,
  atual,
  emLista,
  vai,
}: Readonly<{
  grupos: Grupo[]
  abertos: ReadonlySet<GrupoId>
  alterna: (g: GrupoId) => void
  atual: string
  emLista: boolean
  vai: (id: string) => void
}>) {
  const nivel = useNivel()
  const q = useBuscaAj()
  const achados = achadosDe(grupos, q)
  const visiveis = achados ? grupos.filter((g) => g.secoes.some((s) => achados.has(s.id))) : grupos
  return (
    <div className="ajmenu">
      <CampoDaBusca />
      {achados && <ResultadoDaBusca q={q} n={achados.size} />}
      {visiveis.map((g) => {
        const aberto = !!achados || abertos.has(g.id)
        const secoes = achados ? g.secoes.filter((s) => achados.has(s.id)) : g.secoes
        const temAtual = g.secoes.some((s) => s.id === atual)
        return (
          <div key={g.id} className={'ajgrupo' + (aberto ? ' aberto' : '')}>
            <button
              type="button"
              className="ajgt"
              id={'ajg-' + g.id}
              data-ajg={g.id}
              aria-expanded={aberto}
              aria-controls={'ajl-' + g.id}
              disabled={!!achados}
              onClick={() => alterna(g.id)}
            >
              <span>{g.titulo}</span>
              {!aberto && temAtual && !emLista && <span className="sr-only">{t(', com a seção aberta')}</span>}
              {!aberto && temAtual && !emLista && <i className="ajgponto" aria-hidden="true" />}
              {!aberto && <MarcaNova chaves={g.secoes.map((s) => chaveDaSecao(g.id, s.id))} />}
              <i className="ajgseta" aria-hidden="true" />
            </button>
            <nav className="mesanav" id={'ajl-' + g.id} aria-labelledby={'ajg-' + g.id} hidden={!aberto}>
              {secoes.map((s) => {
                const achado = achados?.get(s.id)
                return (
                  <button
                    key={s.id}
                    type="button"
                    data-aj={s.id}
                    aria-pressed={s.id === atual}
                    aria-current={s.id === atual ? 'true' : undefined}
                    onClick={() => {
                      if (achado) vaiAoAchado()
                      vai(s.id)
                    }}
                  >
                    {!emLista && aberto && s.id === atual && (
                      <motion.i
                        layoutId="traco-aj"
                        className="subtraco"
                        aria-hidden="true"
                        transition={mola(nivel, 'firme')}
                      />
                    )}
                    <span className="subrot">
                      {achado ? <Marcado texto={s.rotulo} q={q} /> : s.rotulo}
                      <MarcaNova chave={chaveDaSecao(g.id, s.id)} />
                    </span>
                    {!!achado?.termos.length && (
                      <span className="ajtermos">
                        {achado.termos.map((t, i) => (
                          <span key={t}>
                            {i > 0 && ' · '}
                            <Marcado texto={t} q={q} />
                          </span>
                        ))}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        )
      })}
    </div>
  )
}

function Corpo({ s, ctx }: Readonly<{ s: Secao; ctx: Contexto }>) {
  const fase = useGuia((e) => (ctx.cid !== null && e.cid === ctx.cid ? e.fase : 'fora'))
  useEffect(() => {
    const c = campanhaAtual()
    if (s.guia && ctx.cid !== null && c && fase === 'fora') carregaGuia(ctx.cid, c).catch(() => undefined)
  }, [s.guia, ctx.cid, fase])
  if (s.guia && fase !== 'pronto') {
    return (
      <>
        <h2 className="sec mb-3">{s.rotulo}</h2>
        {fase === 'erro' ? (
          <p className="muted sm">{t('Não consegui abrir agora. Tente de novo em instantes.')}</p>
        ) : (
          <CarregandoLista />
        )}
      </>
    )
  }
  return (
    <>
      <h2 className="sec mb-3">{s.rotulo}</h2>
      {s.corpo(ctx)}
    </>
  )
}

/* ---------- TELA ---------- */

function gruposDe(cid: number | null, mestre: boolean, admin: boolean, visitante: boolean, vocab: Vocab): Grupo[] {
  const daPessoa = secoesDaPessoa(cid)
  if (visitante) return [{ id: 'voce', titulo: t('Você'), secoes: daPessoa.filter((s) => SEM_CONTA.has(s.id)) }]
  const l: Grupo[] = [{ id: 'voce', titulo: t('Você'), secoes: daPessoa }]
  if (mestre && cid !== null)
    l.push({
      id: 'campanha',
      titulo: t('Esta {{campanha}}', { campanha: vocab.vmin('campanha') }),
      secoes: secoesDaCampanha(cid, vocab),
    })
  if (admin) l.push({ id: 'sistema', titulo: t('Administração'), secoes: secoesDoSistema(vocab) })
  return l
}

function lugarDe(rota: Rota, grupos: Grupo[]): GrupoId {
  if (rota.tela === 'administracao' && grupos.some((g) => g.id === 'sistema')) return 'sistema'
  return grupos.some((g) => g.id === 'campanha') ? 'campanha' : 'voce'
}

export function Configuracoes({ rota }: Readonly<{ rota: Rota }>) {
  const vocab = useVocab()
  const emLista = useMedia(ESTREITA)
  const cid = rota.tela === 'campanha' ? rota.cid : null
  const campanha = useApp((e) => (cid === null ? null : (e.campanhas.find((c) => c.id === cid) ?? null)))
  const admin = useApp((e) => !!e.eu?.admin)
  const visitante = useApp((e) => e.visitante)
  const mestre = campanha?.papel === 'MESTRE'
  const grupos = gruposDe(cid, mestre, admin, visitante, vocab)
  const secoes = grupos.flatMap((g) => g.secoes)
  const ids = secoes.map((s) => s.id)
  const lugar = lugarDe(rota, grupos)
  const pedida = rota.tela === 'campanhas' ? '' : rota.sub
  const negado = !admin && (rota.tela === 'administracao' || ehSecaoDoSistema(pedida))
  const primeira = grupos.find((g) => g.id === lugar)?.secoes[0]?.id ?? ''
  const semEscolha = emLista || negado ? '' : primeira
  const atual = ids.includes(pedida) ? pedida : semEscolha
  const secao = secoes.find((s) => s.id === atual)
  const grupoAtual = grupos.find((g) => g.secoes.some((s) => s.id === atual))?.id
  const forcados: GrupoId[] = [lugar === 'sistema' ? 'sistema' : null, grupoAtual ?? null].filter(ehGrupo)
  const { abertos, alterna } = useGruposAbertos(cid !== null, lugar, forcados)
  const [troca, setTroca] = useState({ atual, dir: PARADA })

  if (troca.atual !== atual) setTroca({ atual, dir: direcaoEntre(ids, troca.atual, atual, emLista) })

  function rotaDaSecao(sub: string): Rota {
    return rotaDeConfiguracoes(cid, sub)
  }

  function vai(id: string): void {
    if (id === atual) return
    navega(rotaDaSecao(id), { manterRolagem: !emLista })
  }

  const voltaAoInicio = useCallback(() => navega(rotaDeConfiguracoes(cid, ''), { substitui: true }), [cid])
  usePedidoDeConquistas(pedida === 'conquistas', voltaAoInicio)

  const ctx: Contexto = { cid, mestre, vai }
  const corpoRef = useRef<HTMLElement | null>(null)
  useDestaqueNoCorpo(corpoRef, atual)
  useEffect(() => () => mudaBusca(''), [])
  useEffect(() => {
    if (grupoAtual && atual) piscaNovidade(marcaVisto(chaveDaSecao(grupoAtual, atual)))
  }, [grupoAtual, atual])
  const menu = <Menu grupos={grupos} abertos={abertos} alterna={alterna} atual={atual} emLista={emLista} vai={vai} />
  let corpo: ReactNode = secao ? <Corpo s={secao} ctx={ctx} /> : null
  if (negado) corpo = <p className="empty">{t('Esta área é só de quem administra o Grimório.')}</p>
  const semSecao = !atual && !negado

  return (
    <>
      <Cabeca eyebrow={campanha?.nome || t('Grimório')} titulo={t('Configurações')}>
        <button type="button" className="btn sec" id="ajCamps" onClick={() => navega({ tela: 'campanhas' })}>
          {t('Minhas {{campanhas}}', { campanhas: vocab.vmin('campanhas') })}
        </button>
      </Cabeca>
      {emLista ? (
        <Troca chave={atual || 'lista'} dir={troca.dir} modo="parte">
          <div className={'ajgrade ' + (semSecao ? 'so-lista' : 'com-secao')}>
            {!semSecao && (
              <button type="button" className="backb ajvolta" id="ajVolta" onClick={() => navega(rotaDaSecao(''))}>
                {t('‹ Configurações')}
              </button>
            )}
            {menu}
            <section className="ajbody" aria-label={t('Seção de configurações')} ref={corpoRef}>
              {corpo}
            </section>
          </div>
        </Troca>
      ) : (
        <div className="ajgrade com-secao">
          {menu}
          <section className="ajbody" aria-label={t('Seção de configurações')} ref={corpoRef}>
            <Troca chave={atual || 'nada'} dir={troca.dir} modo="parte">
              {corpo}
            </Troca>
          </section>
        </div>
      )}
    </>
  )
}
