import { motion } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
import { navega } from '@/shared/navigation/navigation'
import type { Direcao, Rota } from '@/shared/navigation/routes'
import { Troca } from '@/shared/ui/stage'
import { Cabeca } from '@/shared/ui/page'
import { carregaGuia, useGuia } from '@/shared/state/guide'
import { campanhaAtual, useApp, useVocab } from '@/shared/state/state'
import { ESTREITA, useMedia } from '@/shared/lib/viewport'
import { useNivel } from '@/motion/level'
import { mola } from '@/motion/tokens'
import { Sobre } from './About'
import { Conta } from './Account'
import { Aparencia } from './Appearance'
import { OpcoesDaCampanha } from './CampaignOptions'
import { Membros } from './Members'
import { Movimento } from './Motion'
import { Privacidade } from './Privacy'
import { GuiasDaConta } from './Guides'
import { OpcoesDaBusca } from './SearchOptions'
import { Suporte } from './SupportSection'
import { Vocabulario } from './Vocabulary'
import { Contas } from './system/Accounts'
import { Bestiario } from './system/Bestiary'
import { CampanhasDoSistema } from './system/Campaigns'
import { Integracoes } from './system/Integrations'
import { TextosLegais } from './system/LegalTexts'
import { VisaoGeral } from './system/Overview'
import { GuiasDoSite } from './system/SiteGuides'
import { MensagensDeSuporte } from './system/SupportInbox'
import { Apoiadores } from './system/Supporters'
import { Modelos } from './system/Templates'
import { Uso } from './system/Usage'

type Grupo = 'campanha' | 'voce' | 'sistema'

type Contexto = { cid: number | null; mestre: boolean; admin: boolean; vai: (id: string) => void }

type Secao = { id: string; rotulo: string; grupo: Grupo; guia?: boolean; corpo: (c: Contexto) => ReactNode }

type Vocab = ReturnType<typeof useVocab>

function secoes(ctx: Contexto, { Vm }: Vocab): Secao[] {
  const l: Secao[] = []
  const { cid } = ctx
  if (ctx.mestre && cid !== null) {
    l.push(
      { id: 'campanha', rotulo: Vm('campanha'), grupo: 'campanha', corpo: () => <OpcoesDaCampanha cid={cid} /> },
      { id: 'mesa', rotulo: 'Mesa e convites', grupo: 'campanha', corpo: () => <Membros cid={cid} /> },
      { id: 'vocab', rotulo: 'Vocabulário', grupo: 'campanha', guia: true, corpo: () => <Vocabulario /> },
      { id: 'busca', rotulo: 'Busca', grupo: 'campanha', guia: true, corpo: () => <OpcoesDaBusca /> },
    )
  }
  l.push(
    { id: 'aparencia', rotulo: 'Aparência', grupo: 'voce', corpo: (c) => <Aparencia cid={c.cid} /> },
    { id: 'movimento', rotulo: 'Imersão', grupo: 'voce', corpo: () => <Movimento /> },
    { id: 'privacidade', rotulo: 'Privacidade e acessibilidade', grupo: 'voce', corpo: () => <Privacidade /> },
  )
  if (cid !== null) l.push({ id: 'guias', rotulo: 'Guias', grupo: 'voce', corpo: () => <GuiasDaConta /> })
  l.push(
    { id: 'conta', rotulo: 'Conta', grupo: 'voce', corpo: (c) => <Conta cid={c.cid} mestre={c.mestre} /> },
    { id: 'suporte', rotulo: 'Suporte', grupo: 'voce', corpo: () => <Suporte /> },
    { id: 'sobre', rotulo: 'Sobre o Grimório', grupo: 'voce', corpo: () => <Sobre /> },
  )
  if (ctx.admin) l.push(...secoesDoSistema(Vm))
  return l
}

function secoesDoSistema(Vm: Vocab['Vm']): Secao[] {
  return [
    { id: 'admin', rotulo: 'Visão geral', grupo: 'sistema', corpo: (c) => <VisaoGeral vai={c.vai} /> },
    { id: 'contas', rotulo: 'Contas', grupo: 'sistema', corpo: () => <Contas /> },
    { id: 'campanhas', rotulo: Vm('campanhas'), grupo: 'sistema', corpo: () => <CampanhasDoSistema /> },
    { id: 'modelos', rotulo: 'Modelos de campanha', grupo: 'sistema', corpo: () => <Modelos /> },
    { id: 'artigos', rotulo: 'Guias do site', grupo: 'sistema', corpo: () => <GuiasDoSite /> },
    { id: 'chamados', rotulo: 'Mensagens de suporte', grupo: 'sistema', corpo: () => <MensagensDeSuporte /> },
    { id: 'integracoes', rotulo: 'IA e e-mail', grupo: 'sistema', corpo: () => <Integracoes /> },
    { id: 'textos', rotulo: 'Textos legais', grupo: 'sistema', corpo: () => <TextosLegais /> },
    { id: 'apoiadores', rotulo: 'Apoiadores', grupo: 'sistema', corpo: () => <Apoiadores /> },
    { id: 'uso', rotulo: 'Uso', grupo: 'sistema', corpo: (c) => <Uso cid={c.cid} mestre={c.mestre} /> },
    { id: 'bestiario', rotulo: 'Bestiário de efeitos', grupo: 'sistema', corpo: () => <Bestiario /> },
  ]
}

const PARADA: Direcao = { tipo: 'nenhuma' }

function direcaoEntre(ids: string[], de: string, para: string, lista: boolean): Direcao {
  if (lista) {
    if (!de && para) return { tipo: 'dentro' }
    if (de && !para) return { tipo: 'fora' }
  }
  return { tipo: 'lado', sinal: ids.indexOf(para) > ids.indexOf(de) ? 1 : -1 }
}

function rotaDaSecao(rota: Rota, sub: string): Rota {
  return rota.tela === 'campanha'
    ? { tela: 'campanha', cid: rota.cid, view: 'ajustes', sub, extra: '' }
    : { tela: 'configuracoes', sub }
}

function Menu({
  lista,
  atual,
  emLista,
  vai,
  titulos,
}: Readonly<{
  lista: Secao[]
  atual: string
  emLista: boolean
  vai: (id: string) => void
  titulos: Record<Grupo, string>
}>) {
  const nivel = useNivel()
  const grupos = (['campanha', 'voce', 'sistema'] as const).filter((g) => lista.some((s) => s.grupo === g))
  return (
    <>
      {grupos.map((g) => (
        <div key={g} className="ajgrupo">
          <p className="eyebrow ajgt" aria-hidden="true">
            {titulos[g]}
          </p>
          <nav className="mesanav" aria-label={titulos[g]}>
            {lista
              .filter((s) => s.grupo === g)
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  data-aj={s.id}
                  aria-pressed={s.id === atual}
                  aria-current={s.id === atual ? 'true' : undefined}
                  onClick={() => vai(s.id)}
                >
                  {!emLista && s.id === atual && (
                    <motion.i
                      layoutId="traco-aj"
                      className="subtraco"
                      aria-hidden="true"
                      transition={mola(nivel, 'firme')}
                    />
                  )}
                  <span className="subrot">{s.rotulo}</span>
                </button>
              ))}
          </nav>
        </div>
      ))}
    </>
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
        <p className="muted sm">
          {fase === 'erro' ? 'Não consegui abrir agora. Tente de novo em instantes.' : 'Carregando…'}
        </p>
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

export function Configuracoes({ rota }: Readonly<{ rota: Rota }>) {
  const vocab = useVocab()
  const emLista = useMedia(ESTREITA)
  const cid = rota.tela === 'campanha' ? rota.cid : null
  const campanha = useApp((e) => (cid === null ? null : (e.campanhas.find((c) => c.id === cid) ?? null)))
  const admin = useApp((e) => !!e.eu?.admin)
  const ctx: Contexto = { cid, mestre: campanha?.papel === 'MESTRE', admin, vai }
  const lista = secoes(ctx, vocab)
  const ids = lista.map((s) => s.id)
  const pedida = rota.tela === 'configuracoes' || rota.tela === 'campanha' ? rota.sub : ''
  const semEscolha = emLista ? '' : (lista[0]?.id ?? '')
  const atual = ids.includes(pedida) ? pedida : semEscolha
  const secao = lista.find((s) => s.id === atual)
  const [troca, setTroca] = useState({ atual, dir: PARADA })

  if (troca.atual !== atual) setTroca({ atual, dir: direcaoEntre(ids, troca.atual, atual, emLista) })

  function vai(id: string): void {
    if (id === atual) return
    navega(rotaDaSecao(rota, id), { manterRolagem: !emLista })
  }

  const titulos: Record<Grupo, string> = {
    campanha: 'Esta ' + vocab.vmin('campanha'),
    voce: 'Você',
    sistema: 'Sistema',
  }
  const menu = (
    <div className="ajmenu">
      <Menu lista={lista} atual={atual} emLista={emLista} vai={vai} titulos={titulos} />
    </div>
  )
  const corpo = secao ? <Corpo s={secao} ctx={ctx} /> : null

  return (
    <>
      <Cabeca eyebrow={campanha?.nome || 'Grimório'} titulo="Configurações">
        <button type="button" className="btn sec" id="ajCamps" onClick={() => navega({ tela: 'campanhas' })}>
          Minhas {vocab.vmin('campanhas')}
        </button>
      </Cabeca>
      {emLista ? (
        <Troca chave={atual || 'lista'} dir={troca.dir} modo="parte">
          <div className={'ajgrade ' + (atual ? 'com-secao' : 'so-lista')}>
            {atual && (
              <button
                type="button"
                className="backb ajvolta"
                id="ajVolta"
                onClick={() => navega(rotaDaSecao(rota, ''))}
              >
                ‹ Todas as configurações
              </button>
            )}
            {menu}
            <section className="ajbody" aria-label="Seção de configurações">
              {corpo}
            </section>
          </div>
        </Troca>
      ) : (
        <div className="ajgrade com-secao">
          {menu}
          <section className="ajbody" aria-label="Seção de configurações">
            <Troca chave={atual} dir={troca.dir} modo="parte">
              {corpo}
            </Troca>
          </section>
        </div>
      )}
    </>
  )
}
