import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { janela } from '@/shared/layers/layers'
import { confirmar } from '@/shared/layers/confirm'
import { navega } from '@/shared/navigation/navigation'
import { lojaApp } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { aceitaAmizade, bloqueia, desbloqueia, desfazAmizade, pedeAmizade } from './social-state'

/* ---------- PERFIL ---------- */

type CampanhaDoPerfil = {
  id: number
  nome: string
  sistema: string
  papel: 'MESTRE' | 'JOGADOR'
  publica: boolean
  comum: boolean
}

export type Perfil = Pessoa & {
  bio: string
  sistemas: string[]
  eu: boolean
  todas: boolean
  campanhas: CampanhaDoPerfil[]
  amizade: 'eu' | 'amigo' | 'enviado' | 'recebido' | 'nenhuma' | 'bloqueado'
  desde: number
  contato?: { whatsapp?: string; discord?: string; discordNome?: string }
}

const ANO = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

export function CartaoDoPerfil({
  p,
  acoes,
}: Readonly<{
  p: Omit<Perfil, 'campanhas' | 'amizade' | 'eu' | 'todas' | 'desde'> & { desde?: number }
  acoes?: ReactNode
}>) {
  return (
    <div className="perfilcab">
      <Avatar p={p} tam="g" />
      <div className="perfilid">
        <b className="perfilnome">{p.nome}</b>
        {p.login && <span className="muted sm">@{p.login}</span>}
        {p.desde ? <span className="muted sm">No Grimório desde {ANO.format(p.desde)}</span> : null}
      </div>
      {acoes}
      {p.bio ? <p className="perfilbio">{p.bio}</p> : null}
      {p.sistemas.length > 0 && (
        <div className="perfilsis">
          <span className="flb">Sistemas que conhece</span>
          <ul className="chips">
            {p.sistemas.map((s) => (
              <li key={s} className="chip">
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function abreCampanha(c: CampanhaDoPerfil, fechar: () => void, origem: Element | null): void {
  const minha = lojaApp.get().campanhas.find((x) => x.id === c.id)
  fechar()
  if (minha) {
    navega(
      minha.papel === 'MESTRE'
        ? { tela: 'campanha', cid: c.id, view: 'home', sub: '', extra: '' }
        : { tela: 'campanha', cid: c.id, view: 'mesa', sub: 'resumos', extra: '' },
    )
    return
  }
  import('@/features/campaigns/discover-window').then((m) => m.abreCampanhaPublica(c.id, origem)).catch(() => undefined)
}

function Campanhas({ p, fechar }: Readonly<{ p: Perfil; fechar: () => void }>) {
  if (!p.campanhas.length) {
    return (
      <p className="muted sm">{p.eu ? 'Você ainda não está em nenhuma campanha.' : 'Nenhuma campanha para mostrar.'}</p>
    )
  }
  return (
    <ul className="perfilcamps">
      {p.campanhas.map((c) => (
        <li key={c.id}>
          <button
            type="button"
            className="perfilcamp"
            disabled={!c.comum && !c.publica}
            onClick={(e) => abreCampanha(c, fechar, e.currentTarget)}
          >
            <b>{c.nome}</b>
            <span className="muted sm">{c.sistema || 'sem sistema definido'}</span>
            <span className="chips">
              <span className={'chip' + (c.papel === 'MESTRE' ? ' g' : '')}>
                {c.papel === 'MESTRE' ? 'mestra' : 'joga'}
              </span>
              {c.comum && <span className="chip">em comum</span>}
              {c.publica && !c.comum && <span className="chip">aberta a jogadores</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Acoes({ p, recarrega, fechar }: Readonly<{ p: Perfil; recarrega: () => void; fechar: () => void }>) {
  const [ocupado, setOcupado] = useState(false)
  const faz = (fn: () => Promise<unknown>) => {
    setOcupado(true)
    fn()
      .then(recarrega)
      .catch(() => undefined)
      .finally(() => setOcupado(false))
  }
  if (p.eu) {
    return (
      <div className="linha perfilacoes">
        <button
          type="button"
          className="btn sec m"
          onClick={() => {
            fechar()
            navega({ tela: 'configuracoes', sub: 'conta' })
          }}
        >
          Editar o perfil
        </button>
      </div>
    )
  }
  async function bloqueiaComConfirmacao(): Promise<void> {
    const sim = await confirmar(p.nome + ' não poderá mais pedir amizade nem mandar mensagens para você.', {
      titulo: 'Bloquear ' + p.nome + '?',
      sim: 'Bloquear',
      perigo: true,
    })
    if (sim) await bloqueia(p.id)
  }
  return (
    <div className="linha perfilacoes">
      {p.amizade === 'nenhuma' && (
        <button type="button" className="btn m" disabled={ocupado} onClick={() => faz(() => pedeAmizade({ id: p.id }))}>
          Adicionar como amigo
        </button>
      )}
      {p.amizade === 'recebido' && (
        <button type="button" className="btn m" disabled={ocupado} onClick={() => faz(() => aceitaAmizade(p.id))}>
          Aceitar a amizade
        </button>
      )}
      {p.amizade === 'enviado' && (
        <button
          type="button"
          className="btn sec m"
          disabled={ocupado}
          onClick={() => faz(() => desfazAmizade(p.id, 'Pedido cancelado'))}
        >
          Cancelar o pedido
        </button>
      )}
      {p.amizade === 'amigo' && (
        <button
          type="button"
          className="btn m"
          onClick={() => {
            fechar()
            import('./social-panel').then((m) => m.abrePainelSocial(null, p.id)).catch(() => undefined)
          }}
        >
          Conversar
        </button>
      )}
      {p.amizade === 'amigo' && (
        <button
          type="button"
          className="btn fant m"
          disabled={ocupado}
          onClick={() => faz(() => desfazAmizade(p.id, 'Amizade desfeita'))}
        >
          Desfazer a amizade
        </button>
      )}
      {p.amizade === 'bloqueado' ? (
        <button type="button" className="btn sec m" disabled={ocupado} onClick={() => faz(() => desbloqueia(p.id))}>
          Desbloquear
        </button>
      ) : (
        <button type="button" className="btn dang m" disabled={ocupado} onClick={() => faz(bloqueiaComConfirmacao)}>
          Bloquear
        </button>
      )}
    </div>
  )
}

function Contatar({ c }: Readonly<{ c: NonNullable<Perfil['contato']> }>) {
  return (
    <section className="perfilsec" aria-labelledby="pfContato" id="pfContatar">
      <h3 className="flb" id="pfContato">
        Contatar
      </h3>
      <div className="linha">
        {c.whatsapp && (
          <a className="btn sec m" href={'https://wa.me/' + c.whatsapp} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        )}
        {c.discord && (
          <a
            className="btn sec m"
            href={'https://discord.com/users/' + c.discord}
            target="_blank"
            rel="noopener noreferrer"
            title={c.discordNome || undefined}
          >
            Discord
          </a>
        )}
      </div>
    </section>
  )
}

function CorpoPerfil({ id, fechar }: Readonly<{ id: number; fechar: () => void }>) {
  const [p, setP] = useState<Perfil | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    setErro('')
    api<Perfil>('/api/usuarios/' + id + '/perfil')
      .then(setP)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [id])
  useEffect(carrega, [carrega])

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!p) return <CarregandoLista linhas={4} rotulo="Carregando o perfil" />
  return (
    <div className="perfiljan">
      <CartaoDoPerfil p={p} acoes={<Acoes p={p} recarrega={carrega} fechar={fechar} />} />
      {p.contato && (p.contato.whatsapp || p.contato.discord) && <Contatar c={p.contato} />}
      <section className="perfilsec" aria-labelledby="pfCamps">
        <h3 className="flb" id="pfCamps">
          Campanhas
        </h3>
        <Campanhas p={p} fechar={fechar} />
      </section>
    </div>
  )
}

export function abrePerfil(id: number, origem?: Element | null): void {
  janela('Perfil', (fechar) => <CorpoPerfil id={id} fechar={fechar} />, { origem, classe: 'perfilsheet' })
}
