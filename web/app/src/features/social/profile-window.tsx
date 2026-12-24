import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { janela } from '@/shared/layers/layers'
import { confirmar } from '@/shared/layers/confirm'
import { navega } from '@/shared/navigation/navigation'
import { lojaApp } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { IconeEmail, LogoDiscord, LogoWhatsapp } from '@/shared/ui/icons'
import { peleLocal, vestePele } from '@/theme/scoped'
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
  contato?: Contato
  tema?: string
}

export type Contato = { whatsapp?: string; discord?: string; discordNome?: string; email?: string }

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

export function temContato(c: Contato | undefined): c is Contato {
  return !!(c && (c.whatsapp || c.discord || c.email))
}

function ItemDeContato({
  href,
  previa,
  externo,
  title,
  children,
}: Readonly<{ href: string; previa?: boolean; externo?: boolean; title?: string; children: ReactNode }>) {
  if (previa) return <span className="btn sec m fora-btn">{children}</span>
  return (
    <a
      className="btn sec m fora-btn"
      href={href}
      title={title}
      target={externo ? '_blank' : undefined}
      rel={externo ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  )
}

export function Contatar({ c, previa }: Readonly<{ c: Contato; previa?: boolean }>) {
  const t = previa ? 'pvContato' : 'pfContato'
  return (
    <section className="perfilsec" aria-labelledby={t} id={previa ? undefined : 'pfContatar'}>
      <h3 className="flb" id={t}>
        Contatar
      </h3>
      <div className="linha">
        {c.whatsapp && (
          <ItemDeContato href={'https://wa.me/' + c.whatsapp} previa={previa} externo>
            <LogoWhatsapp />
            WhatsApp
          </ItemDeContato>
        )}
        {c.discord && (
          <ItemDeContato
            href={'https://discord.com/users/' + c.discord}
            previa={previa}
            externo
            title={c.discordNome || undefined}
          >
            <LogoDiscord />
            Discord
          </ItemDeContato>
        )}
        {c.email && (
          <ItemDeContato href={'mailto:' + c.email} previa={previa} title={c.email}>
            <IconeEmail />
            E-mail
          </ItemDeContato>
        )}
      </div>
    </section>
  )
}

export function useVestePele<T extends HTMLElement>(tema: string | undefined, acima?: string) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current && acima ? ref.current.closest<HTMLElement>(acima) : ref.current
    if (!el) return
    return vestePele(el, peleLocal(tema))
  }, [tema, acima])
  return ref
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
  const ref = useVestePele<HTMLDivElement>(p?.tema, '.sheet')

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!p) return <CarregandoLista linhas={4} rotulo="Carregando o perfil" />
  return (
    <div className="perfiljan" ref={ref}>
      <CartaoDoPerfil p={p} acoes={<Acoes p={p} recarrega={carrega} fechar={fechar} />} />
      {temContato(p.contato) && <Contatar c={p.contato} />}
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
