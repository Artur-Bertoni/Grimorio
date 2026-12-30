import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { fecharCamada, janela, lojaCamadas } from '@/shared/layers/layers'
import { LAPIS } from '@/shared/edit/inline'
import { confirmar } from '@/shared/layers/confirm'
import { foraDoApp, navega } from '@/shared/navigation/navigation'
import { lojaApp } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { Insignia, type InsigniaDoPerfil } from '@/shared/ui/badges'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { Selos } from '@/shared/ui/seals'
import { t, porIdioma } from '@/shared/i18n/i18n'
import { MiniMundo } from '@/immersion/preview'
import { IconeAlerta, IconeConversa, LogoDiscord, LogoGmail, LogoGoogle, LogoWhatsapp } from '@/shared/ui/icons'
import { peleLocal, vestePele } from '@/theme/scoped'
import { TEMAS } from '@/theme/themes'
import { abreConquistas } from './achievements'
import { abreDenuncia } from './report'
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
  emComum?: Pessoa[]
  insignias?: InsigniaDoPerfil[]
  falaComAdmin?: boolean
}

export type Contato = { whatsapp?: string; discord?: string; discordNome?: string; email?: string }

const ANO = porIdioma((l) => new Intl.DateTimeFormat(l, { month: 'long', year: 'numeric' }))

export function CartaoDoPerfil({
  p,
  acoes,
  escolher,
}: Readonly<{
  p: Omit<Perfil, 'campanhas' | 'amizade' | 'eu' | 'todas' | 'desde'> & { desde?: number }
  acoes?: ReactNode
  escolher?: (origem: Element) => void
}>) {
  const insignias = p.insignias ?? []
  return (
    <div className="perfilcab">
      <Avatar p={p} tam="g" />
      <div className="perfilid">
        <b className="perfilnome">{p.nome}</b>
        <Selos selos={p.selos} />
        {p.login && <span className="muted sm">@{p.login}</span>}
        {p.desde ? (
          <span className="muted sm">{t('No Grimório desde {{ANO}}', { ANO: ANO().format(p.desde) })}</span>
        ) : null}
        {(insignias.length > 0 || escolher) && (
          <div className="perfilinsl">
            {insignias.length > 0 ? (
              <ul className="perfilins" aria-label={t('Insígnias')}>
                {insignias.map((i) => (
                  <li key={i.id}>
                    <Insignia id={i.id} nivel={i.nivel} tam="p" />
                  </li>
                ))}
              </ul>
            ) : (
              <span className="sm muted">{t('Nenhuma insígnia escolhida')}</span>
            )}
            {escolher && (
              <button
                type="button"
                className="edb ico"
                id="pfConquistas"
                title={t('Conquistas e insígnias')}
                aria-label={t('Conquistas e insígnias')}
                onClick={(e) => escolher(e.currentTarget)}
              >
                {LAPIS}
              </button>
            )}
          </div>
        )}
      </div>
      {acoes}
      {p.bio ? <p className="perfilbio">{p.bio}</p> : null}
      {p.sistemas.length > 0 && (
        <div className="perfilsis">
          <span className="flb">{t('Sistemas que conhece')}</span>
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
        : { tela: 'campanha', cid: c.id, view: 'diario', sub: '', extra: '' },
    )
    return
  }
  if (foraDoApp()) {
    navega({ tela: 'campanhas', sub: 'descobrir' })
    return
  }
  import('@/features/campaigns/discover-window').then((m) => m.abreCampanhaPublica(c.id, origem)).catch(() => undefined)
}

function Campanhas({ p, fechar }: Readonly<{ p: Perfil; fechar: () => void }>) {
  if (!p.campanhas.length) {
    return (
      <p className="muted sm">
        {p.eu ? t('Quem não joga com você não vê nenhuma campanha.') : t('Nenhuma campanha para mostrar.')}
      </p>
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
            <span className="muted sm">{c.sistema || t('sem sistema definido')}</span>
            <span className="chips">
              <span className={'chip' + (c.papel === 'MESTRE' ? ' g' : '')}>
                {c.papel === 'MESTRE' ? t('mestra') : t('joga')}
              </span>
              {c.comum && <span className="chip">{t('em comum')}</span>}
              {c.publica && !c.comum && <span className="chip">{t('aberta a jogadores')}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Acoes({ p, recarrega }: Readonly<{ p: Perfil; recarrega: () => void }>) {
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
      <button
        type="button"
        className="edb ico perfillapis"
        id="pfEditar"
        title={t('Editar o perfil')}
        aria-label={t('Editar o perfil')}
        onClick={() => {
          for (const c of lojaCamadas.get().lista) if (c.tipo === 'janela') fecharCamada(c.id, true)
          navega({ tela: 'configuracoes', sub: 'conta' })
        }}
      >
        {LAPIS}
      </button>
    )
  }
  async function bloqueiaComConfirmacao(): Promise<void> {
    const sim = await confirmar(
      t('{{nome}} não poderá mais pedir amizade nem mandar mensagens para você.', { nome: p.nome }),
      {
        titulo: t('Bloquear {{nome}}?', { nome: p.nome }),
        sim: t('Bloquear'),
        perigo: true,
      },
    )
    if (sim) await bloqueia(p.id)
  }
  return (
    <div className="linha perfilacoes">
      {p.amizade === 'nenhuma' && (
        <button type="button" className="btn m" disabled={ocupado} onClick={() => faz(() => pedeAmizade({ id: p.id }))}>
          {t('Adicionar como amigo')}
        </button>
      )}
      {p.amizade === 'recebido' && (
        <button type="button" className="btn m" disabled={ocupado} onClick={() => faz(() => aceitaAmizade(p.id))}>
          {t('Aceitar a amizade')}
        </button>
      )}
      {p.amizade === 'enviado' && (
        <button
          type="button"
          className="btn sec m"
          disabled={ocupado}
          onClick={() => faz(() => desfazAmizade(p.id, t('Pedido cancelado')))}
        >
          {t('Cancelar o pedido')}
        </button>
      )}
      {p.amizade === 'amigo' && (
        <button
          type="button"
          className="btn fant m"
          disabled={ocupado}
          onClick={() => faz(() => desfazAmizade(p.id, t('Amizade desfeita')))}
        >
          {t('Desfazer a amizade')}
        </button>
      )}
      {p.amizade === 'bloqueado' ? (
        <button type="button" className="btn sec m" disabled={ocupado} onClick={() => faz(() => desbloqueia(p.id))}>
          {t('Desbloquear')}
        </button>
      ) : (
        <button type="button" className="btn dang m" disabled={ocupado} onClick={() => faz(bloqueiaComConfirmacao)}>
          {t('Bloquear')}
        </button>
      )}
      <button
        type="button"
        className="tbtn ico pfdenuncia"
        id="pfDenuncia"
        title={t('Denunciar')}
        aria-label={t('Denunciar {{nome}}', { nome: p.nome })}
        onClick={(e) => abreDenuncia(p, { conversa: p.amizade === 'amigo' }, e.currentTarget)}
      >
        <IconeAlerta />
      </button>
    </div>
  )
}

export function temContato(c: Contato | undefined): c is Contato {
  return !!(c && (c.whatsapp || c.discord || c.email))
}

function ItemDeContato({
  href,
  externo,
  title,
  children,
}: Readonly<{ href: string; externo?: boolean; title?: string; children: ReactNode }>) {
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

const GMAIL = /@(gmail|googlemail)\.com$/i

function EmComum({ p }: Readonly<{ p: Perfil }>) {
  const lista = p.emComum ?? []
  if (!lista.length) return null
  return (
    <section className="perfilsec" aria-labelledby="pfComum">
      <h3 className="flb" id="pfComum">
        {lista.length === 1 ? t('1 amigo em comum') : t('{{n}} amigos em comum', { n: lista.length })}
      </h3>
      <ul className="perfilcomum">
        {lista.map((a) => (
          <li key={a.id}>
            <button type="button" className="perfilamigo" onClick={(e) => abrePerfil(a.id, e.currentTarget)}>
              <Avatar p={a} tam="p" />
              <span>{a.nome}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Contatar({ c, previa }: Readonly<{ c: Contato; previa?: boolean }>) {
  const idTit = previa ? 'pvContato' : 'pfContato'
  return (
    <section className="perfilsec" aria-labelledby={idTit} id={previa ? undefined : 'pfContatar'}>
      <h3 className="flb" id={idTit}>
        {t('Contatar')}
      </h3>
      <div className="linha">
        {c.whatsapp && (
          <ItemDeContato href={'https://wa.me/' + c.whatsapp} externo>
            <LogoWhatsapp />
            {t('WhatsApp')}
          </ItemDeContato>
        )}
        {c.discord && (
          <ItemDeContato href={'https://discord.com/users/' + c.discord} externo title={c.discordNome || undefined}>
            <LogoDiscord />
            Discord
          </ItemDeContato>
        )}
        {c.email && (
          <ItemDeContato href={'mailto:' + c.email} title={c.email}>
            {GMAIL.test(c.email) ? <LogoGmail /> : <LogoGoogle />}
            {GMAIL.test(c.email) ? 'Gmail' : t('E-mail')}
          </ItemDeContato>
        )}
      </div>
    </section>
  )
}

export function FundoDoMundo({ tema, vivo = true }: Readonly<{ tema: string | undefined; vivo?: boolean }>) {
  const id = tema && TEMAS[tema] ? tema : (document.documentElement.dataset.tema ?? '')
  return (
    <div className="fundomundo" aria-hidden="true">
      <MiniMundo tema={id} vivo={vivo} />
    </div>
  )
}

export function useVestePele<T extends HTMLElement>(tema: string | undefined, acima?: string) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const proprio = ref.current
    const el = proprio && acima ? proprio.closest<HTMLElement>(acima) : proprio
    if (!el || !proprio) return
    const id = tema && TEMAS[tema] ? tema : (document.documentElement.dataset.tema ?? '')
    proprio.dataset.pt = id
    proprio.dataset.pe = TEMAS[id]?.estilo ?? ''
    const solta = vestePele(el, peleLocal(tema))
    return () => {
      solta()
      delete proprio.dataset.pt
      delete proprio.dataset.pe
    }
  }, [tema, acima])
  return ref
}

function CaixaDeConversa({ p, fechar }: Readonly<{ p: Perfil; fechar: () => void }>) {
  return (
    <button
      type="button"
      className="pfconversa"
      id="pfConversa"
      onClick={() => {
        fechar()
        import('./social-panel').then((m) => m.abrePainelSocial(null, p.id, p)).catch(() => undefined)
      }}
    >
      <IconeConversa />
      <span>{t('Mandar uma mensagem para {{nome}}…', { nome: p.nome })}</span>
    </button>
  )
}

function CorpoPerfil({ id, fechar }: Readonly<{ id: number; fechar: () => void }>) {
  const [p, setP] = useState<Perfil | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    setErro('')
    api<Perfil>('/api/usuarios/' + id + '/perfil' + (id === lojaApp.get().eu?.id ? '?comoOutros=true' : ''))
      .then(setP)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [id])
  useEffect(carrega, [carrega])

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!p) return <CarregandoLista linhas={4} rotulo={t('Carregando o perfil')} />
  return <PerfilAberto p={p} carrega={carrega} fechar={fechar} />
}

function PerfilAberto({ p, carrega, fechar }: Readonly<{ p: Perfil; carrega: () => void; fechar: () => void }>) {
  const ref = useVestePele<HTMLDivElement>(p.tema, '.sheet')
  return (
    <div className="perfiljan" ref={ref}>
      <FundoDoMundo tema={p.tema} />
      {p.eu && <p className="sm muted m0 perfilaviso">{t('É assim que os outros veem o seu perfil.')}</p>}
      <CartaoDoPerfil
        p={p}
        acoes={<Acoes p={p} recarrega={carrega} />}
        escolher={p.eu ? (origem) => abreConquistas(origem, carrega) : undefined}
      />
      {(p.amizade === 'amigo' || p.falaComAdmin) && <CaixaDeConversa p={p} fechar={fechar} />}
      {temContato(p.contato) && <Contatar c={p.contato} />}
      <EmComum p={p} />
      <section className="perfilsec" aria-labelledby="pfCamps">
        <h3 className="flb" id="pfCamps">
          {t('Campanhas')}
        </h3>
        <Campanhas p={p} fechar={fechar} />
      </section>
    </div>
  )
}

export function abrePerfil(id: number, origem?: Element | null): void {
  const meu = id === lojaApp.get().eu?.id
  janela(meu ? t('Seu perfil') : t('Perfil'), (fechar) => <CorpoPerfil id={id} fechar={fechar} />, {
    origem,
    classe: 'perfilsheet',
  })
}
