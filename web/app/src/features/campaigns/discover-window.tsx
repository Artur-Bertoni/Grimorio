import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso, janela } from '@/shared/layers/layers'
import { navega } from '@/shared/navigation/navigation'
import { recarregaSessao, useVocab } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { inicial } from '@/shared/lib/text'
import { abrePerfil, FundoDoMundo, useVestePele } from '@/features/social/profile-window'

/* ---------- CAMPANHA PÚBLICA ---------- */

export type CampanhaPublica = {
  id: number
  nome: string
  sistema: string
  resumo: string
  frequencia: string
  capa: boolean
  tema: string
  vagas: number
  jogadores: number
  lotada: boolean
  mestre: Pessoa
  situacao: '' | 'membro' | 'pedido'
  convidado?: boolean
  k?: string
}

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

export function capaPublica(c: Pick<CampanhaPublica, 'id' | 'capa' | 'k'>, mini = true): string {
  if (!c.capa) return ''
  const q = new URLSearchParams()
  if (mini) q.set('mini', '1')
  if (c.k) q.set('k', c.k)
  const s = q.toString()
  return '/api/descobrir/' + c.id + '/capa' + (s ? '?' + s : '')
}

export async function abreConviteDoLink(k: string, origem?: Element | null): Promise<string> {
  try {
    const r = await api<{ campanhaId: number }>('/api/convites/' + encodeURIComponent(k))
    navega({ tela: 'campanhas', sub: 'descobrir' }, { substitui: true })
    abreCampanhaPublica(r.campanhaId, origem, undefined, k)
    return ''
  } catch (e) {
    return mensagemDeErro(e) || 'Esse link de convite não vale mais.'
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

export function textoDasVagas(c: Pick<CampanhaPublica, 'vagas' | 'jogadores' | 'lotada'>): string {
  if (c.lotada) return 'Sem vagas'
  const livres = Math.max(0, c.vagas - c.jogadores)
  return livres === 1 ? '1 vaga' : livres + ' vagas'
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
        <span className="ccsis">{c.sistema || 'sem sistema definido'}</span>
        {c.resumo && <span className="dcres">{c.resumo}</span>}
        <span className="ccft">
          <span className={'chip' + (c.lotada ? '' : ' g')}>{textoDasVagas(c)}</span>
          {c.frequencia && <span className="chip">{c.frequencia}</span>}
          {c.situacao === 'pedido' && <span className="chip">pedido enviado</span>}
          {c.situacao === 'membro' && <span className="chip">você está nela</span>}
        </span>
        <span className="dcmini">
          <Avatar p={c.mestre} tam="p" />
          <span className="sm">{c.mestre.nome}</span>
        </span>
      </span>
    </>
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
        aviso('Pedido enviado. Avisamos quando o ' + vmin('mestre') + ' responder.', 'ok')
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
        aviso('Você entrou em ' + r.nome, 'ok')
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
        aviso('Pedido cancelado', 'ok')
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
          Abrir a campanha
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
          Entrar
        </button>
      </div>
    )
  }
  if (c.situacao === 'pedido') {
    return (
      <div className="linha">
        <span className="chip g">Pedido enviado</span>
        <button type="button" className="btn fant m" disabled={ocupado} onClick={cancela}>
          Cancelar o pedido
        </button>
      </div>
    )
  }
  if (c.lotada) {
    return (
      <div className="linha">
        <button type="button" className="btn" disabled>
          Sem vagas
        </button>
      </div>
    )
  }
  return (
    <div className="form">
      <label className="flb" htmlFor="dcMsg">
        Mensagem para o {vmin('mestre')} (opcional)
      </label>
      <textarea
        id="dcMsg"
        className="inp"
        rows={3}
        maxLength={500}
        value={msg}
        placeholder="Conte um pouco de você e do que gosta de jogar"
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
          Solicitar entrada
        </button>
      </div>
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
  const [c, setC] = useState<CampanhaPublica | null>(null)
  const [erro, setErro] = useState('')
  const ref = useVestePele<HTMLDivElement>(c?.tema, '.sheet')
  const carrega = useCallback(() => {
    setErro('')
    api<CampanhaPublica>('/api/descobrir/' + id + (k ? '?k=' + encodeURIComponent(k) : ''))
      .then((x) => setC({ ...x, k }))
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [id, k])
  useEffect(carrega, [carrega])

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!c) return <CarregandoLista linhas={4} rotulo="Carregando a campanha" />
  return (
    <div className="dcjan" ref={ref}>
      <FundoDoMundo tema={c.tema} />
      <CapaPublica c={c} mini={false} />
      <div className="dcinfo">
        <p className="eyebrow m0">{c.sistema || 'sem sistema definido'}</p>
        <h3 className="dcnome">{c.nome}</h3>
        <ul className="chips">
          <li className={'chip' + (c.lotada ? '' : ' g')}>{textoDasVagas(c)}</li>
          <li className="chip">
            {c.jogadores} de {c.vagas} {vmin('jogadores')}
          </li>
          {c.frequencia && <li className="chip">{c.frequencia}</li>}
        </ul>
        {c.resumo && <p className="dcresumo">{c.resumo}</p>}
        <button type="button" className="dcmestre" onClick={(e) => abrePerfil(c.mestre.id, e.currentTarget)}>
          <Avatar p={c.mestre} />
          <span>
            <span className="muted sm">{vmin('mestre')}</span>
            <b>{c.mestre.nome}</b>
          </span>
        </button>
        <Pedir
          c={c}
          fechar={fechar}
          mudou={() => {
            carrega()
            aoMudar?.()
          }}
        />
      </div>
    </div>
  )
}

export function abreCampanhaPublica(id: number, origem?: Element | null, aoMudar?: () => void, k?: string): void {
  const j = janela('Campanha', () => <Corpo id={id} k={k} aoMudar={aoMudar} fechar={() => j.fechar()} />, {
    origem,
    classe: 'dcsheet',
    larga: true,
  })
}
