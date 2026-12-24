import { useState } from 'react'
import { api, ErroApi, mensagemDeErro } from '@/shared/lib/api'
import { aviso, avisoAcao } from '@/shared/layers/layers'
import { navega } from '@/shared/navigation/navigation'
import { recarregaSessao, useApp, useVocab, type Campanha } from '@/shared/state/state'
import { Capa } from '@/features/campaigns/CampaignList'
import { CorpoDoCartao } from '@/features/campaigns/discover-window'

const RESUMO_MAX = 1500

export type RascunhoDaDivulgacao = {
  publica: boolean
  vagas: number
  resumo: string
  frequencia: string
  escondeLotada: boolean
}

export function rascunhoDe(c: Campanha | undefined): RascunhoDaDivulgacao {
  return {
    publica: !!c?.publica,
    vagas: c?.vagas ?? 0,
    resumo: c?.resumoPublico ?? '',
    frequencia: c?.frequencia ?? '',
    escondeLotada: !!c?.escondeLotada,
  }
}

export function PreviaDoDescobrir({ cid, r }: Readonly<{ cid: number; r: RascunhoDaDivulgacao }>) {
  const c = useApp((e) => e.campanhas.find((x) => x.id === cid))
  const eu = useApp((e) => e.eu)
  if (!c || !eu) return null
  const jogadores = c.jogadores ?? 0
  return (
    <div className={'ccard dccard' + (r.publica ? '' : ' dcfora')} aria-hidden="true">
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
      },
    })
      .then(() => recarregaSessao())
      .then(() => aviso(r.publica ? 'A ' + vmin('campanha') + ' está no Descobrir' : 'Divulgação salva', 'ok'))
      .catch((e: unknown) => {
        if (e instanceof ErroApi && (e.corpo as { codigo?: string } | null)?.codigo === 'email-necessario') {
          avisoAcao(
            'Para abrir a ' + vmin('campanha') + ', ponha um e-mail na sua conta. É por ele que chegam os pedidos.',
            'Ir à Conta',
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
        Divulgação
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
        <span>Aparecer no Descobrir</span>
        <span className="dica" id="caPublicaD">
          Quem tem conta encontra a {vmin('campanha')} em {'Campanhas › Descobrir'} e pode pedir para entrar. Os pedidos
          chegam por e-mail e aqui no site.
        </span>
      </label>
      <div className="fc">
        <label className="flb" htmlFor="caResumo">
          Resumo para quem procura
        </label>
        <textarea
          id="caResumo"
          className="inp"
          rows={5}
          maxLength={RESUMO_MAX}
          value={r.resumo}
          placeholder={'O clima, o que a ' + vmin('mesa') + ' procura, o que não pode faltar'}
          onChange={(e) => {
            const resumo = e.target.value
            setR((x) => ({ ...x, resumo }))
          }}
        />
        <span className="sm muted">
          Não mostra nada do guia. {r.resumo.length}/{RESUMO_MAX}
        </span>
      </div>
      <div className="campos2">
        <div className="fc">
          <label className="flb" htmlFor="caVagas">
            {'Vagas de ' + vmin('jogadores')}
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
            {jogadores === 1 ? '1 já na mesa' : jogadores + ' já na mesa'}
          </span>
        </div>
        <div className="fc">
          <label className="flb" htmlFor="caFreq">
            Frequência
          </label>
          <input
            id="caFreq"
            className="inp"
            maxLength={120}
            value={r.frequencia}
            placeholder="Sábados à noite, a cada 15 dias"
            onChange={(e) => {
              const frequencia = e.target.value
              setR((x) => ({ ...x, frequencia }))
            }}
          />
        </div>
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
        <span>Sair do Descobrir quando lotar</span>
        <span className="dica" id="caEscondeD">
          Desligado, ela continua aparecendo, com o botão Sem vagas.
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
          Salvar a divulgação
        </button>
      </div>
    </section>
  )
}
