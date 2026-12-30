import { useEffect, useState } from 'react'
import { mensagemDeErro } from '@/shared/lib/api'
import { dataEHora, folha, linkDoGoogle, linkDoOutlook, quantoFalta, type ParaCalendario } from '@/shared/lib/when'
import { aviso, menu } from '@/shared/layers/layers'
import { useApp, useVocab } from '@/shared/state/state'
import { Avatar } from '@/shared/ui/avatar'
import { IconeCalendario } from '@/shared/ui/date-picker'
import { t } from '@/shared/i18n/i18n'
import { marcarData } from './schedule-form'
import {
  proximosEncontros,
  respondeEncontro,
  useAgenda,
  type Encontro,
  type PessoaDoEncontro,
  type Resposta,
} from './schedule-state'

/* ---------- RELOGIO ---------- */

function useAgora(): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const r = setInterval(() => setAgora(Date.now()), 30_000)
    return () => clearInterval(r)
  }, [])
  return agora
}

/* ---------- CALENDARIO DE FORA ---------- */

function noCalendario(ancora: HTMLElement, e: Encontro, campanha: string): void {
  const dados: ParaCalendario = {
    titulo: e.titulo + ' · ' + campanha,
    inicio: Date.parse(e.quando),
    minutos: e.minutos,
    nota: e.nota,
    link: location.origin + '/#/c/' + e.campanhaId,
  }
  menu(
    ancora,
    t('Pôr no calendário'),
    [
      { valor: 'google', rotulo: t('Google Agenda') },
      { valor: 'outlook', rotulo: 'Outlook' },
      { valor: 'arquivo', rotulo: t('Apple e outros') },
    ],
    (v) => {
      if (v === 'arquivo') location.assign('/api/c/' + e.campanhaId + '/agenda/' + e.id + '/sessao.ics')
      else window.open(v === 'google' ? linkDoGoogle(dados) : linkDoOutlook(dados), '_blank', 'noopener')
    },
  )
}

/* ---------- QUEM VAI ---------- */

const RESPOSTAS: { v: Exclude<Resposta, ''>; rot: () => string }[] = [
  { v: 'vou', rot: () => t('Vou') },
  { v: 'talvez', rot: () => t('Talvez') },
  { v: 'nao', rot: () => t('Não vou') },
]

function MinhaResposta({ e }: Readonly<{ e: Encontro }>) {
  const eu = useApp((x) => x.eu?.id)
  if (eu === undefined) return null
  return (
    <fieldset className="vmodes agresp">
      <legend className="sr-only">{t('Você vai em {{nome}}?', { nome: e.titulo })}</legend>
      {RESPOSTAS.map((r) => (
        <button
          key={r.v}
          type="button"
          data-resp={r.v}
          aria-pressed={e.minha === r.v}
          onClick={() => respondeEncontro(e, eu, r.v).catch((x: unknown) => aviso(mensagemDeErro(x), 'erro'))}
        >
          {r.rot()}
        </button>
      ))}
    </fieldset>
  )
}

const DITO: Record<Resposta, () => string> = {
  vou: () => t('vai'),
  talvez: () => t('talvez'),
  nao: () => t('não vai'),
  '': () => t('sem resposta'),
}

const PESO: Record<Resposta, number> = { vou: 0, talvez: 1, '': 2, nao: 3 }

function contagem(l: readonly PessoaDoEncontro[]): string {
  const n = (r: Resposta) => l.filter((p) => p.resposta === r).length
  const partes = [
    n('vou') === 1 ? t('1 vai') : t('{{n}} vão', { n: n('vou') }),
    n('talvez') ? t('{{n}} talvez', { n: n('talvez') }) : '',
    n('nao') === 1 ? t('1 não vai') : n('nao') ? t('{{n}} não vão', { n: n('nao') }) : '',
    n('') ? t('{{n}} sem resposta', { n: n('') }) : '',
  ]
  return partes.filter(Boolean).join(' · ')
}

function QuemVai({ e }: Readonly<{ e: Encontro }>) {
  const l = [...e.pessoas].sort((a, b) => PESO[a.resposta] - PESO[b.resposta])
  return (
    <div className="agquem">
      <ul className="agfotos">
        {l.map((p) => (
          <li key={p.id} className={'agp ' + (p.resposta || 'sem')} title={p.nome + ': ' + DITO[p.resposta]()}>
            <Avatar p={p} tam="p" />
            <span className="sr-only">
              {p.nome}: {DITO[p.resposta]()}
            </span>
          </li>
        ))}
      </ul>
      <span className="sm muted">{contagem(e.pessoas)}</span>
    </div>
  )
}

/* ---------- CARTAO ---------- */

function Folha({ ms }: Readonly<{ ms: number }>) {
  const f = folha(ms)
  return (
    <span className="agfolha" aria-hidden="true">
      <i>{f.mes}</i>
      <b>{f.dia}</b>
      <small>{f.semana}</small>
    </span>
  )
}

function CartaoDoEncontro({ e, mestre, agora }: Readonly<{ e: Encontro; mestre: boolean; agora: number }>) {
  const campanha = useApp((x) => x.campanhas.find((c) => c.id === e.campanhaId)?.nome ?? '')
  const ms = Date.parse(e.quando)
  const falta = quantoFalta(ms, agora)
  return (
    <section className="proxima agcartao" aria-labelledby={'ag' + e.id} data-encontro={e.id} data-monta>
      <Folha ms={ms} />
      <div className="proxtx">
        <span className="eyebrow">{falta}</span>
        <h2 id={'ag' + e.id}>{e.titulo}</h2>
        <span className="agq">{dataEHora(ms)}</span>
        {e.nota && <p className="sm m0 agnota">{e.nota}</p>}
        <QuemVai e={e} />
      </div>
      <div className="proxacoes">
        <MinhaResposta e={e} />
        <button
          type="button"
          className="btn sec m"
          data-calendario={e.id}
          aria-haspopup="menu"
          onClick={(ev) => noCalendario(ev.currentTarget, e, campanha)}
        >
          <IconeCalendario /> {t('Pôr no calendário')}
        </button>
        {mestre && (
          <button
            type="button"
            className="btn fant m"
            data-remarca={e.id}
            onClick={(ev) => marcarData(e.campanhaId, e, { origem: ev.currentTarget })}
          >
            {t('Remarcar')}
          </button>
        )}
      </div>
    </section>
  )
}

export function BotaoMarcar({ cid, lista }: Readonly<{ cid: number; lista: readonly Encontro[] }>) {
  return (
    <button
      type="button"
      className="btn sec m"
      id="agMarca"
      onClick={(ev) =>
        marcarData(cid, null, {
          origem: ev.currentTarget,
          marcadas: proximosEncontros(lista).map((e) => e.sessaoId),
        })
      }
    >
      <IconeCalendario /> {t('Marcar uma data')}
    </button>
  )
}

export function Agenda({ cid, mestre = false }: Readonly<{ cid: number; mestre?: boolean }>) {
  const { lista, carregado } = useAgenda(cid)
  const { vmin } = useVocab()
  const agora = useAgora()
  const vem = proximosEncontros(lista)
  if (!carregado) return null
  if (!vem.length) {
    if (!mestre) return null
    return (
      <div className="agvazia" data-monta>
        <span className="muted sm">{t('Nenhuma data marcada. Marque a próxima, e cada um responde se vai.')}</span>
        <BotaoMarcar cid={cid} lista={lista} />
      </div>
    )
  }
  return (
    <>
      <div
        className="agenda"
        aria-label={t('Datas marcadas da {{campanha}}', { campanha: vmin('campanha') })}
        role="group"
      >
        {vem.map((e) => (
          <CartaoDoEncontro key={e.id} e={e} mestre={mestre} agora={agora} />
        ))}
      </div>
      {mestre && (
        <div className="agvazia mt-3">
          <BotaoMarcar cid={cid} lista={lista} />
        </div>
      )}
    </>
  )
}

/* ---------- SELO NA LISTA DE SESSOES ---------- */

export function DataDaSessao({ cid, sessaoId }: Readonly<{ cid: number; sessaoId: string }>) {
  const { lista } = useAgenda(cid)
  const e = proximosEncontros(lista).find((x) => x.sessaoId === sessaoId)
  if (!e) return null
  return (
    <small className="agdata">
      <IconeCalendario /> {dataEHora(Date.parse(e.quando))}
    </small>
  )
}
