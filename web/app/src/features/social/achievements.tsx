import { doSite } from '@/shared/i18n/site'
import { frase } from '@/shared/i18n/phrase'
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { t, porIdioma } from '@/shared/i18n/i18n'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { recarregaSessao } from '@/shared/state/state'
import { IconeSelo, nomeDoSelo, type Selo } from '@/shared/ui/seals'
import { aviso, janela } from '@/shared/layers/layers'
import { catalogoDeConquistas, Insignia, nomeDoNivel, Pontos } from '@/shared/ui/badges'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import {
  carregaConquistas,
  gravaConquistas,
  insigniasEscolhidas,
  useConquistas,
  type Conquista,
  type EscolhaDeConquistas,
  type MinhasConquistas,
} from './achievements-state'

export type { MinhasConquistas } from './achievements-state'

/* ---------- DADOS ---------- */

const NUM = porIdioma((l) => new Intl.NumberFormat(l))

function andamento(c: Conquista): { texto: string; pc: number } {
  if (c.nivel >= 3) return { texto: t('{{NUM}} · ouro alcançado', { NUM: NUM().format(c.valor) }), pc: 100 }
  const proximo = c.limiares[c.nivel] ?? 1
  const falta = Math.max(1, proximo - c.valor)
  const pc = Math.max(0, Math.min(100, Math.round((c.valor * 100) / proximo)))
  return {
    texto: t('{{NUM}} de {{proximo}} · {{x}} para {{x2}}', {
      NUM: NUM().format(c.valor),
      proximo: NUM().format(proximo),
      x: falta === 1 ? t('falta 1') : t('faltam {{falta}}', { falta: NUM().format(falta) }),
      x2: nomeDoNivel(c.nivel + 1).toLowerCase(),
    }),
    pc,
  }
}

/* ---------- TELA ---------- */

function Item({
  c,
  escolhida,
  cheias,
  ocupado,
  nova,
  muda,
}: Readonly<{
  c: Conquista
  escolhida: boolean
  cheias: boolean
  ocupado: boolean
  nova: boolean
  muda: (v: boolean) => void
}>) {
  const info = catalogoDeConquistas()[c.id]
  if (!info) return null
  const a = andamento(c)
  const nivel = c.nivel > 0 ? nomeDoNivel(c.nivel) : t('Ainda não conquistada')
  return (
    <li className={'cqitem n' + c.nivel + (escolhida ? ' escolhida' : '')} data-cq={c.id}>
      <Insignia id={c.id} nivel={c.nivel} tam="g" rotulo={false} />
      <div className="cqtx">
        <b className="cqnome">
          {info.nome}
          {nova && <span className="chip cqnova">{t('nova')}</span>}
        </b>
        <span className="muted sm">{info.oque}</span>
        <span className="cqnivel">
          <Pontos nivel={c.nivel} />
          <span className="sm">{nivel}</span>
        </span>
        <span className="cqbarra" aria-hidden="true" style={{ '--pc': a.pc + '%' } as CSSProperties}>
          <i />
        </span>
        <span className="sm muted">{a.texto}</span>
        <label className="cqmarca">
          <input
            type="checkbox"
            id={'cq-' + c.id}
            checked={escolhida}
            disabled={ocupado || c.nivel < 1 || (!escolhida && cheias)}
            onChange={(e) => muda(e.target.checked)}
          />
          <span>
            {frase(t('No perfil<1> · {{nome}}</1>', { nome: info.nome }), [
              (x) => <span className="sr-only">{x}</span>,
            ])}
          </span>
        </label>
      </div>
    </li>
  )
}

function condicaoDoSelo(s: Selo): string {
  return s === 'admin'
    ? t('Para quem cuida do Grimório: ganha quem faz parte da administração.')
    : t('Para quem apoia o Grimório. Depois de apoiar, peça o seu selo em Suporte.')
}

function ListaDeSelos({
  r,
  ocupado,
  grava,
}: Readonly<{ r: MinhasConquistas; ocupado: boolean; grava: (c: EscolhaDeConquistas) => void }>) {
  if (!r.selos?.length) return null
  return (
    <section className="fld form" aria-labelledby="cqSelosT" data-monta>
      <h3 className="flb" id="cqSelosT">
        {t('Selos')}
      </h3>
      <p className="sm muted m0">{t('Aparecem ao lado do nome e em volta da foto, sem contar nas insígnias.')}</p>
      <ul className="cqlista" aria-label={t('Selos')}>
        {r.selos.map((s) => (
          <li key={s.id} className={'cqitem cqselo' + (s.tem ? ' tem' : '')} data-cqselo={s.id}>
            <span className={'cqseloico selo-' + s.id}>
              <IconeSelo s={s.id} />
            </span>
            <div className="cqtx">
              <b className="cqnome">{nomeDoSelo(s.id)}</b>
              <span className="muted sm">{condicaoDoSelo(s.id)}</span>
              <span className="sm">{s.tem ? t('É seu') : t('Ainda não é seu')}</span>
              {s.id === 'apoio' && !s.tem && (
                <a className="btn sec m cqapoie" href={doSite('/sobre#apoie')}>
                  {t('Apoiar o Grimório')}
                </a>
              )}
              {s.id === 'apoio' && s.tem && (
                <label className="sw">
                  <input
                    type="checkbox"
                    role="switch"
                    id="cqApoio"
                    checked={r.mostraApoio !== false}
                    disabled={ocupado}
                    onChange={(e) => grava({ mostraApoio: e.target.checked })}
                  />
                  <span>{t('Mostrar o selo de apoiador')}</span>
                </label>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Conquistas({ aoMudar }: Readonly<{ aoMudar?: () => void }> = {}) {
  const r = useConquistas()
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [novas, setNovas] = useState<Set<string>>(() => new Set())

  const carrega = useCallback(() => {
    setErro('')
    carregaConquistas()
      .then((x) => {
        if (!x.novas.length) return
        setNovas(new Set(x.novas.map((n) => n.id)))
        api('/api/eu/conquistas/avisadas', { method: 'POST' }).catch(() => undefined)
      })
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [])
  useEffect(carrega, [carrega])

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!r) return <CarregandoLista linhas={4} rotulo={t('Carregando as conquistas')} />
  const atual = r

  function grava(corpo: EscolhaDeConquistas): void {
    setOcupado(true)
    gravaConquistas(corpo)
      .then(() => {
        aoMudar?.()
        if (corpo.mostraApoio !== undefined) recarregaSessao().catch(() => undefined)
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(false))
  }

  function marca(id: string, v: boolean): void {
    const l = atual.insignias.filter((x) => x !== id)
    grava({ insignias: v ? [...l, id] : l })
  }

  const niveis = new Map(atual.conquistas.map((c) => [c.id, c.nivel]))
  const alguma = atual.conquistas.some((c) => c.nivel > 0)
  const cheias = atual.insignias.length >= atual.maximo

  return (
    <>
      <div className="fld form" data-monta>
        <h3 className="flb">{t('No seu perfil')}</h3>
        {atual.insignias.length > 0 ? (
          <ul className="cqescolhidas" aria-label={t('Insígnias escolhidas')}>
            {atual.insignias.map((id) => (
              <li key={id}>
                <Insignia id={id} nivel={niveis.get(id) ?? 0} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="sm muted m0">
            {alguma
              ? t('Marque até {{maximo}} insígnias abaixo para mostrar no seu perfil.', { maximo: atual.maximo })
              : t('As insígnias aparecem conforme você joga, mestra e conversa no Grimório.')}
          </p>
        )}
        <label className="sw">
          <input
            type="checkbox"
            role="switch"
            id="cqEsconde"
            checked={atual.esconde}
            disabled={ocupado}
            aria-describedby="cqEscondeD"
            onChange={(e) => grava({ esconde: e.target.checked })}
          />
          <span>{t('Esconder as insígnias do perfil')}</span>
          <span className="dica" id="cqEscondeD">
            {t('{{n}} de {{maximo}} escolhidas.', { n: atual.insignias.length, maximo: atual.maximo })}
          </span>
        </label>
      </div>
      <ListaDeSelos r={atual} ocupado={ocupado} grava={grava} />
      <ul className="cqlista" aria-label={t('Conquistas')}>
        {atual.conquistas.map((c) => (
          <Item
            key={c.id}
            c={c}
            escolhida={atual.insignias.includes(c.id)}
            cheias={cheias}
            ocupado={ocupado}
            nova={novas.has(c.id)}
            muda={(v) => marca(c.id, v)}
          />
        ))}
      </ul>
    </>
  )
}

/* ---------- NA CONTA ---------- */

export function ConquistasDaConta() {
  const r = useConquistas()
  useEffect(() => {
    carregaConquistas().catch(() => undefined)
  }, [])
  if (!r) return null
  const feitas = r.conquistas.filter((c) => c.nivel > 0)
  const escolhidas = new Set(insigniasEscolhidas(r).map((i) => i.id))
  return (
    <section className="cqconta" aria-labelledby="cqContaT">
      <div className="linha cqcontacab">
        <h3 className="flb" id="cqContaT">
          {t('Conquistas')}
        </h3>
        <span className="sm muted">
          {t('{{feitas}} de {{total}}', { feitas: feitas.length, total: r.conquistas.length })}
        </span>
      </div>
      <ul className="cqcontalista" aria-label={t('Suas conquistas')}>
        {r.conquistas.map((c) => (
          <li key={c.id} className={(c.nivel ? 'tem' : '') + (escolhidas.has(c.id) ? ' noperfil' : '')}>
            <Insignia id={c.id} nivel={c.nivel} />
            <span className="sm" aria-hidden="true">
              {catalogoDeConquistas()[c.id]?.nome}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn sec m" id="cnConquistas" onClick={(e) => abreConquistas(e.currentTarget)}>
        {t('Ver tudo e escolher as do perfil')}
      </button>
    </section>
  )
}

/* ---------- JANELA ---------- */

export function abreConquistas(origem?: Element | null, aoFechar?: () => void): void {
  let mudou = false
  janela(
    t('Conquistas'),
    () => (
      <Conquistas
        aoMudar={() => {
          mudou = true
        }}
      />
    ),
    {
      origem,
      larga: true,
      classe: 'cqjanela',
      aoFechar: () => {
        if (mudou) aoFechar?.()
      },
    },
  )
}
