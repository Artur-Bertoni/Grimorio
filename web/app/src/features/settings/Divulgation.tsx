import { doSite } from '@/shared/i18n/site'
import { useState } from 'react'
import { api, ErroApi, mensagemDeErro } from '@/shared/lib/api'
import { aviso, avisoAcao } from '@/shared/layers/layers'
import { navega } from '@/shared/navigation/navigation'
import { recarregaSessao, useApp, useVocab, type Campanha } from '@/shared/state/state'
import { Capa } from '@/features/campaigns/CampaignList'
import { CorpoDoCartao, verNoDescobrir } from '@/features/campaigns/discover-window'
import { BotaoCompartilhar } from '@/features/campaigns/share-window'
import { FundoDoMundo, useVestePele } from '@/features/social/profile-window'
import { t } from '@/shared/i18n/i18n'
import { opcoesDeTema, useSouAdmin } from '@/theme/season-texts'

const RESUMO_MAX = 1500

export type RascunhoDaDivulgacao = {
  publica: boolean
  vagas: number
  resumo: string
  frequencia: string
  escondeLotada: boolean
  tema: string
  publicaResumos: boolean
}

export function rascunhoDe(c: Campanha | undefined): RascunhoDaDivulgacao {
  return {
    publica: !!c?.publica,
    vagas: c?.vagas ?? 0,
    resumo: c?.resumoPublico ?? '',
    frequencia: c?.frequencia ?? '',
    escondeLotada: !!c?.escondeLotada,
    tema: c?.temaPublico ?? '',
    publicaResumos: !!c?.publicaResumos,
  }
}

export function PreviaDoDescobrir({ cid, r }: Readonly<{ cid: number; r: RascunhoDaDivulgacao }>) {
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))
  const eu = useApp((e) => e.eu)
  const tema = r.tema || c?.tema
  const ref = useVestePele<HTMLDivElement>(tema)
  if (!c || !eu) return null
  const jogadores = c.jogadores ?? 0
  return (
    <div ref={ref} className={'ccard dccard vivo' + (r.publica ? '' : ' dcfora')} aria-hidden="true">
      <FundoDoMundo tema={tema} key={tema} />
      <CorpoDoCartao
        c={{
          nome: c.nome,
          sistema: c.sistema ?? '',
          resumo: r.resumo.trim(),
          frequencia: r.frequencia.trim(),
          vagas: r.vagas,
          jogadores,
          lotada: r.vagas > 0 && jogadores >= r.vagas,
          mestre: { id: eu.id, nome: eu.nome || eu.login, foto: eu.foto },
        }}
        capa={<Capa c={c} />}
      />
    </div>
  )
}

function PaginaPublica({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  return (
    <div className="fc" id="caPagina">
      <span className="flb">{t('Página pública')}</span>
      <p className="sm muted m0">
        {t('Uma página da {{campanha}} para mandar em qualquer lugar, com a capa, o resumo e o botão para entrar.', {
          campanha: vmin('campanha'),
        })}
      </p>
      <div className="linha">
        <a className="btn fant m" href={doSite('/campanha/' + cid)} target="_blank" rel="noopener">
          {t('Abrir a página')}
        </a>
        <BotaoCompartilhar cid={cid} id="caCompartilha" />
      </div>
    </div>
  )
}

export function Divulgacao({
  cid,
  r,
  setR,
}: Readonly<{
  cid: number
  r: RascunhoDaDivulgacao
  setR: (fn: (r: RascunhoDaDivulgacao) => RascunhoDaDivulgacao) => void
}>) {
  const { vmin } = useVocab()
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))
  const [ocupado, setOcupado] = useState(false)
  const temas = opcoesDeTema(useSouAdmin(), c?.temaPublico ?? '')
  const jogadores = c?.jogadores ?? 0

  function salva(): void {
    setOcupado(true)
    api('/api/campanhas/' + cid + '/divulgacao', {
      method: 'PUT',
      body: {
        publica: r.publica,
        vagas: r.vagas,
        resumo: r.resumo,
        frequencia: r.frequencia,
        escondeLotada: r.escondeLotada,
        tema: r.tema,
        publicaResumos: r.publicaResumos,
      },
    })
      .then(() => recarregaSessao())
      .then(() =>
        aviso(
          r.publica ? t('A {{campanha}} está no Descobrir', { campanha: vmin('campanha') }) : t('Divulgação salva'),
          'ok',
        ),
      )
      .catch((e: unknown) => {
        if (e instanceof ErroApi && (e.corpo as { codigo?: string } | null)?.codigo === 'email-necessario') {
          avisoAcao(
            t('Para abrir a {{campanha}}, ponha um e-mail na sua conta. É por ele que chegam os pedidos.', {
              campanha: vmin('campanha'),
            }),
            t('Ir à Conta'),
            () => navega({ tela: 'configuracoes', sub: 'conta' }),
            { tipo: 'aviso' },
          )
          return
        }
        aviso(mensagemDeErro(e), 'erro')
      })
      .finally(() => setOcupado(false))
  }

  return (
    <section className="fld form" aria-labelledby="caDivT" data-monta>
      <h3 className="flb" id="caDivT">
        {t('Divulgação')}
      </h3>
      <label className="sw">
        <input
          type="checkbox"
          role="switch"
          id="caPublica"
          checked={r.publica}
          aria-describedby="caPublicaD"
          onChange={(e) => {
            const publica = e.target.checked
            setR((x) => ({ ...x, publica, vagas: publica && x.vagas < 1 ? Math.max(jogadores + 1, 4) : x.vagas }))
          }}
        />
        <span>{t('Aparecer no Descobrir')}</span>
        <span className="dica" id="caPublicaD">
          {t(
            'Qualquer pessoa encontra a {{campanha}} em Campanhas › Descobrir; para pedir para entrar e ver quem mestra, precisa ter conta. Os pedidos chegam por e-mail e aqui no site.',
            { campanha: vmin('campanha') },
          )}
        </span>
      </label>
      <div className="fc">
        <label className="flb" htmlFor="caResumo">
          {t('Resumo para quem procura')}
        </label>
        <textarea
          id="caResumo"
          className="inp"
          rows={5}
          maxLength={RESUMO_MAX}
          value={r.resumo}
          placeholder={t('O clima, o que a {{mesa}} procura, o que não pode faltar', { mesa: vmin('mesa') })}
          onChange={(e) => {
            const resumo = e.target.value
            setR((x) => ({ ...x, resumo }))
          }}
        />
        <span className="sm muted">
          {t('Máximo de caracteres: {{n}}/{{RESUMO_MAX}}', { n: r.resumo.length, RESUMO_MAX })}
        </span>
      </div>
      <div className="campos2">
        <div className="fc">
          <label className="flb" htmlFor="caVagas">
            {t('Vagas de {{jogadores}}', { jogadores: vmin('jogadores') })}
          </label>
          <input
            id="caVagas"
            className="inp"
            type="number"
            min={0}
            max={99}
            value={r.vagas}
            aria-describedby="caVagasD"
            onChange={(e) => {
              const vagas = Math.max(0, Math.min(99, Math.trunc(Number(e.target.value) || 0)))
              setR((x) => ({ ...x, vagas }))
            }}
          />
          <span className="sm muted" id="caVagasD">
            {t('{{jogadores}} já na mesa', { jogadores })}
          </span>
        </div>
        <div className="fc">
          <label className="flb" htmlFor="caFreq">
            {t('Frequência')}
          </label>
          <input
            id="caFreq"
            className="inp"
            maxLength={120}
            value={r.frequencia}
            placeholder={t('Sábados à noite, a cada 15 dias')}
            onChange={(e) => {
              const frequencia = e.target.value
              setR((x) => ({ ...x, frequencia }))
            }}
          />
        </div>
      </div>
      <div className="fc">
        <label className="flb" htmlFor="caTema">
          {t('Tema da divulgação')}
        </label>
        <select
          id="caTema"
          className="inp"
          value={r.tema}
          aria-describedby="caTemaD"
          onChange={(e) => {
            const tema = e.target.value
            setR((x) => ({ ...x, tema }))
          }}
        >
          <option value="">{t('O sugerido para a {{mesa}}', { mesa: vmin('mesa') })}</option>
          {temas.map((x) => (
            <option key={x.id} value={x.id} disabled={x.trancado}>
              {x.nome}
            </option>
          ))}
        </select>
        <span className="dica" id="caTemaD">
          {t('O mundo com que o cartão e a janela aparecem no Descobrir.')}
        </span>
      </div>
      <label className="sw">
        <input
          type="checkbox"
          role="switch"
          id="caEsconde"
          checked={r.escondeLotada}
          aria-describedby="caEscondeD"
          onChange={(e) => {
            const escondeLotada = e.target.checked
            setR((x) => ({ ...x, escondeLotada }))
          }}
        />
        <span>{t('Sair do Descobrir quando lotar')}</span>
        <span className="dica" id="caEscondeD">
          {t('Desligado, ela continua aparecendo, com o botão Sem vagas.')}
        </span>
      </label>
      <label className="sw">
        <input
          type="checkbox"
          role="switch"
          id="caPubRes"
          checked={r.publicaResumos}
          aria-describedby="caPubResD"
          onChange={(e) => {
            const publicaResumos = e.target.checked
            setR((x) => ({ ...x, publicaResumos }))
          }}
        />
        <span>{t('Mostrar os resumos das sessões na página pública')}</span>
        <span className="dica" id="caPubResD">
          {t('Qualquer pessoa com o link lê os resumos que os {{jogadores}} leem.', { jogadores: vmin('jogadores') })}
        </span>
      </label>
      <div className="linha">
        <button
          type="button"
          className="btn sec m"
          id="caDivOk"
          disabled={ocupado}
          aria-busy={ocupado || undefined}
          onClick={salva}
        >
          {t('Salvar a divulgação')}
        </button>
        {c?.publica && (
          <button type="button" className="btn fant m" id="caVerDesc" onClick={() => verNoDescobrir(cid)}>
            {t('Ver no Descobrir')}
          </button>
        )}
      </div>
      {c?.publica && <PaginaPublica cid={cid} />}
    </section>
  )
}
