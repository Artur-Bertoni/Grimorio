import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { t } from '@/shared/i18n/i18n'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso, janela } from '@/shared/layers/layers'
import { convidaAEntrar } from '@/shared/layers/login-invite'
import { navega } from '@/shared/navigation/navigation'
import { recarregaSessao, useApp, useVocab } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { inicial } from '@/shared/lib/text'
import { abrePerfil, FundoDoMundo, useVestePele } from '@/features/social/profile-window'
import { capaPublica, rotaDoDescobrir, textoDasVagas, type CampanhaPublica } from './discover-data'
import { BotaoCompartilhar } from './share-window'

/* ---------- CAMPANHA PÚBLICA ---------- */

let focoDoDescobrir: number | null = null

export function verNoDescobrir(id: number): void {
  focoDoDescobrir = id
  navega({ tela: 'campanhas', sub: 'descobrir' })
}

export function tomaFocoDoDescobrir(): number | null {
  const id = focoDoDescobrir
  focoDoDescobrir = null
  return id
}

export async function abreConviteDoLink(k: string, origem?: Element | null): Promise<string> {
  try {
    const r = await api<{ campanhaId: number }>('/api/convites/' + encodeURIComponent(k))
    navega({ tela: 'campanhas', sub: 'descobrir' }, { substitui: true })
    abreCampanhaPublica(r.campanhaId, origem, undefined, k)
    return ''
  } catch (e) {
    return mensagemDeErro(e) || t('Esse link de convite não vale mais.')
  }
}

export function CapaPublica({
  c,
  mini = true,
}: Readonly<{ c: Pick<CampanhaPublica, 'id' | 'capa' | 'nome' | 'k'>; mini?: boolean }>) {
  const url = capaPublica(c, mini)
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

type DadosDoCartao = Pick<
  CampanhaPublica,
  'nome' | 'sistema' | 'resumo' | 'frequencia' | 'vagas' | 'jogadores' | 'lotada' | 'mestre'
> & {
  situacao?: CampanhaPublica['situacao']
}

export function CorpoDoCartao({ c, capa }: Readonly<{ c: DadosDoCartao; capa: ReactNode }>) {
  return (
    <>
      {capa}
      <span className="ccb">
        <b>{c.nome}</b>
        <span className="ccsis">{c.sistema || t('sem sistema definido')}</span>
        {c.resumo && <span className="dcres">{c.resumo}</span>}
        <span className="ccft">
          <span className={'chip' + (c.lotada ? '' : ' g')}>{textoDasVagas(c)}</span>
          {c.frequencia && <span className="chip">{c.frequencia}</span>}
          {c.situacao === 'pedido' && <span className="chip">{t('pedido enviado')}</span>}
          {c.situacao === 'membro' && <span className="chip">{t('você está nela')}</span>}
        </span>
        {c.mestre && (
          <span className="dcmini">
            <Avatar p={c.mestre} tam="p" />
            <span className="sm">{c.mestre.nome}</span>
          </span>
        )}
      </span>
    </>
  )
}

function PedirSemConta({ c }: Readonly<{ c: CampanhaPublica }>) {
  return (
    <div className="linha">
      <button
        type="button"
        className="btn"
        id="dcPedir"
        disabled={c.lotada}
        onClick={(e) =>
          convidaAEntrar(
            t('Para pedir para entrar em {{campanha}}, entre na sua conta ou crie uma. É grátis.', {
              campanha: c.nome,
            }),
            '#/campanhas/descobrir/' + c.id,
            e.currentTarget,
          )
        }
      >
        {c.lotada ? t('Sem vagas') : t('Pedir para entrar')}
      </button>
    </div>
  )
}

function Pedir({ c, mudou, fechar }: Readonly<{ c: CampanhaPublica; mudou: () => void; fechar?: () => void }>) {
  const { vmin } = useVocab()
  const [msg, setMsg] = useState('')
  const [ocupado, setOcupado] = useState(false)

  function pede(): void {
    setOcupado(true)
    api('/api/descobrir/' + c.id + '/pedido', { method: 'POST', body: { mensagem: msg.trim(), k: c.k } })
      .then(() => {
        aviso(t('Pedido enviado. Avisamos quando o {{mestre}} responder.', { mestre: vmin('mestre') }), 'ok')
        mudou()
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(false))
  }

  function entra(): void {
    setOcupado(true)
    api<{ id: number; nome: string }>('/api/descobrir/' + c.id + '/entrar', { method: 'POST' })
      .then(async (r) => {
        await recarregaSessao()
        aviso(t('Você entrou em {{nome}}', { nome: r.nome }), 'ok')
        fechar?.()
        navega({ tela: 'campanha', cid: r.id, view: 'diario', sub: '', extra: '' })
      })
      .catch((e: unknown) => {
        aviso(mensagemDeErro(e), 'erro')
        setOcupado(false)
      })
  }

  function cancela(): void {
    setOcupado(true)
    api('/api/descobrir/' + c.id + '/pedido', { method: 'DELETE' })
      .then(() => {
        aviso(t('Pedido cancelado'), 'ok')
        mudou()
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(false))
  }

  if (c.situacao === 'membro') {
    return (
      <div className="linha">
        <button
          type="button"
          className="btn"
          onClick={() => {
            recarregaSessao()
              .then(() => navega({ tela: 'campanha', cid: c.id, view: 'diario', sub: '', extra: '' }))
              .catch(() => undefined)
          }}
        >
          {t('Abrir a campanha')}
        </button>
      </div>
    )
  }
  if (c.convidado) {
    return (
      <div className="linha">
        <button
          type="button"
          className="btn"
          id="dcEntrar"
          disabled={ocupado}
          aria-busy={ocupado || undefined}
          onClick={entra}
        >
          {t('Entrar')}
        </button>
      </div>
    )
  }
  if (c.situacao === 'pedido') {
    return (
      <div className="linha">
        <span className="chip g">{t('Pedido enviado')}</span>
        <button type="button" className="btn fant m" disabled={ocupado} onClick={cancela}>
          {t('Cancelar o pedido')}
        </button>
      </div>
    )
  }
  if (c.lotada) {
    return (
      <div className="linha">
        <button type="button" className="btn" disabled>
          {t('Sem vagas')}
        </button>
      </div>
    )
  }
  return (
    <div className="form">
      <label className="flb" htmlFor="dcMsg">
        {t('Mensagem para o {{mestre}} (opcional)', { mestre: vmin('mestre') })}
      </label>
      <textarea
        id="dcMsg"
        className="inp"
        rows={3}
        maxLength={500}
        value={msg}
        placeholder={t('Conte um pouco de você e do que gosta de jogar')}
        onChange={(e) => setMsg(e.target.value)}
      />
      <div className="linha">
        <button
          type="button"
          className="btn"
          id="dcPedir"
          disabled={ocupado}
          aria-busy={ocupado || undefined}
          onClick={pede}
        >
          {t('Solicitar entrada')}
        </button>
      </div>
    </div>
  )
}

function QuemMestra({ p }: Readonly<{ p: Pessoa | null }>) {
  const { vmin } = useVocab()
  if (!p) return <p className="muted sm">{t('Quem mestra aparece depois que você entra na sua conta.')}</p>
  return (
    <button type="button" className="dcmestre" onClick={(e) => abrePerfil(p.id, e.currentTarget)}>
      <Avatar p={p} />
      <span>
        <span className="muted sm">{vmin('mestre')}</span>
        <b>{p.nome}</b>
      </span>
    </button>
  )
}

function JanelaVestida({ tema, children }: Readonly<{ tema: string | undefined; children: ReactNode }>) {
  const ref = useVestePele<HTMLDivElement>(tema, '.sheet')
  return (
    <div className="dcjan" ref={ref}>
      {children}
    </div>
  )
}

function Corpo({
  id,
  k,
  aoMudar,
  fechar,
}: Readonly<{ id: number; k?: string; aoMudar?: () => void; fechar?: () => void }>) {
  const { vmin } = useVocab()
  const visitante = useApp((e) => e.visitante)
  const [c, setC] = useState<CampanhaPublica | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    setErro('')
    api<CampanhaPublica>(rotaDoDescobrir() + '/' + id + (k ? '?k=' + encodeURIComponent(k) : ''))
      .then((x) => setC({ ...x, k }))
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [id, k])
  useEffect(carrega, [carrega])

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!c) return <CarregandoLista linhas={4} rotulo={t('Carregando a campanha')} />
  return (
    <JanelaVestida tema={c.tema}>
      <FundoDoMundo tema={c.tema} />
      <CapaPublica c={c} mini={false} />
      <div className="dcinfo">
        <p className="eyebrow m0">{c.sistema || t('sem sistema definido')}</p>
        <h3 className="dcnome">{c.nome}</h3>
        <ul className="chips">
          <li className={'chip' + (c.lotada ? '' : ' g')}>{textoDasVagas(c)}</li>
          {c.vagas > 0 && (
            <li className="chip">
              {t('{{n}} de {{vagas}} {{jogadores}}', { n: c.jogadores, vagas: c.vagas, jogadores: vmin('jogadores') })}
            </li>
          )}
          {c.frequencia && <li className="chip">{c.frequencia}</li>}
        </ul>
        {c.resumo && <p className="dcresumo">{c.resumo}</p>}
        <QuemMestra p={c.mestre} />
        {c.aberta && <BotaoCompartilhar cid={c.id} id="dcCompartilha" classe="btn fant m dcshare" />}
        {visitante ? (
          <PedirSemConta c={c} />
        ) : (
          <Pedir
            c={c}
            fechar={fechar}
            mudou={() => {
              carrega()
              aoMudar?.()
            }}
          />
        )}
      </div>
    </JanelaVestida>
  )
}

export function abreCampanhaPublica(
  id: number,
  origem?: Element | null,
  aoMudar?: () => void,
  k?: string,
  aoFechar?: () => void,
): void {
  const j = janela(t('Campanha'), () => <Corpo id={id} k={k} aoMudar={aoMudar} fechar={() => j.fechar()} />, {
    origem,
    classe: 'dcsheet',
    larga: true,
    aoFechar,
  })
}
