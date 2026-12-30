import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect, useState, type ReactNode } from 'react'
import { janela } from '@/shared/layers/layers'
import { api } from '@/shared/lib/api'
import { useApp } from '@/shared/state/state'
import { Selos } from '@/shared/ui/seals'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { Chat } from './chat-view'
import { CartaoDoConvite } from './invite-card'
import { abreDetalhesDoGrupo, abreNovoGrupo } from './group-window'
import { abrePerfil } from './profile-window'
import { abreDenuncia } from './report'
import {
  abreConversa,
  abreGrupo,
  anterioresDoGrupo,
  carregaGrupos,
  enviaNoGrupo,
  editaMensagem,
  editaNoGrupo,
  urlDoGrupo,
  type ConviteNaConversa,
  aceitaAmizade,
  carregaAmigos,
  carregaAnteriores,
  desbloqueia,
  desfazAmizade,
  enviaMensagem,
  lojaSocial,
  pedeAmizade,
  useSocial,
  type Amigo,
  mensagensNovas,
  quantasPessoas,
} from './social-state'

/* ---------- LISTA ---------- */

function NomeComSelo({ p }: Readonly<{ p: Pick<Pessoa, 'nome' | 'selos'> }>) {
  return (
    <span className="nomeselo">
      <b>{p.nome}</b>
      <Selos selos={p.selos} curto />
    </span>
  )
}

function EuNoTopo() {
  const eu = useApp((e) => e.eu)
  if (!eu) return null
  return (
    <button type="button" className="sclme" id="sclEu" onClick={(e) => abrePerfil(eu.id, e.currentTarget)}>
      <Avatar p={{ id: eu.id, nome: eu.nome || eu.login, foto: eu.foto, selos: eu.selos }} tam="g" />
      <span className="scltx">
        <NomeComSelo p={{ nome: eu.nome || eu.login, selos: eu.selos }} />
        <span className="muted sm">@{eu.login}</span>
        <span className="sm sclver">{traduz('Ver o seu perfil ›')}</span>
      </span>
    </button>
  )
}

type Achada = Pessoa & { exato?: boolean }

function Adicionar() {
  const [login, setLogin] = useState('')
  const [achadas, setAchadas] = useState<Achada[] | null>(null)
  const [escolhida, setEscolhida] = useState<Achada | null>(null)
  const [nota, setNota] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const termo = login.trim()

  useEffect(() => {
    setEscolhida(null)
    if (termo.length < 3) {
      setAchadas(null)
      return
    }
    let vivo = true
    const t = setTimeout(() => {
      api<{ contas: Achada[] }>('/api/usuarios/busca?q=' + encodeURIComponent(termo))
        .then((r) => {
          if (vivo) setAchadas(r.contas)
        })
        .catch(() => {
          if (vivo) setAchadas([])
        })
    }, 300)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [termo])

  function envia(): void {
    if (!escolhida || ocupado) return
    setOcupado(true)
    pedeAmizade({ id: escolhida.id, nota: nota.trim() || undefined })
      .then((ok) => {
        if (!ok) return
        setLogin('')
        setNota('')
        setEscolhida(null)
        setAchadas(null)
      })
      .catch(() => undefined)
      .finally(() => setOcupado(false))
  }

  return (
    <form
      className="scladd"
      onSubmit={(e) => {
        e.preventDefault()
        if (escolhida) envia()
        else {
          const exata = achadas?.find((x) => x.exato)
          if (exata) setEscolhida(exata)
        }
      }}
    >
      <label className="flb" htmlFor="sclLogin">
        {traduz('Adicionar pelo login')}
      </label>
      <input
        id="sclLogin"
        className="inp"
        value={login}
        autoComplete="off"
        spellCheck={false}
        placeholder={traduz('login de quem você quer adicionar')}
        aria-describedby="sclAchadasD"
        onChange={(e) => setLogin(e.target.value)}
      />
      <p className="sr-only" id="sclAchadasD">
        {traduz('Escreva 3 letras ou mais para ver as contas mais parecidas.')}
      </p>
      {achadas !== null && (
        <ul className="sclul sclachadas" aria-label={traduz('Contas encontradas')} aria-live="polite">
          {achadas.length === 0 && <li className="muted sm">{traduz('Nenhuma conta com esse login.')}</li>}
          {achadas.map((p) => (
            <li key={p.id} className={'scllin' + (escolhida?.id === p.id ? ' escolhida' : '')}>
              <Avatar p={p} />
              <span className="sclnome">
                <NomeComSelo p={p} />
                <span className="muted sm">@{p.login}</span>
              </span>
              {escolhida?.id !== p.id && (
                <button
                  type="button"
                  className="btn sec m"
                  data-achada={p.id}
                  onClick={() => {
                    setNota('')
                    setEscolhida(p)
                  }}
                >
                  {traduz('Adicionar')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {escolhida && (
        <div className="sclnota">
          <label className="flb" htmlFor="sclNota">
            {traduz('Uma nota para {{nome}} (opcional)', { nome: escolhida.nome })}
          </label>
          <textarea
            id="sclNota"
            className="inp"
            rows={2}
            maxLength={300}
            value={nota}
            placeholder={traduz('Ex.: sou o mestre da mesa de sábado')}
            onChange={(e) => setNota(e.target.value)}
          />
          <div className="linha">
            <button type="submit" className="btn m" id="sclEnvia" disabled={ocupado}>
              {traduz('Enviar o pedido')}
            </button>
            <button type="button" className="btn fant m" onClick={() => setEscolhida(null)}>
              {traduz('Cancelar')}
            </button>
          </div>
        </div>
      )}
    </form>
  )
}

function Linha({
  p,
  children,
  abre,
  rotulo,
  nota,
}: Readonly<{ p: Pessoa & Partial<Amigo>; children?: ReactNode; abre?: () => void; rotulo?: string; nota?: string }>) {
  return (
    <li className="scllin">
      <button
        type="button"
        className="sclfoto"
        aria-label={traduz('Perfil de {{nome}}', { nome: p.nome })}
        title={traduz('Ver o perfil')}
        onClick={(e) => abrePerfil(p.id, e.currentTarget)}
      >
        <Avatar p={p} online={p.online} />
      </button>
      {abre ? (
        <button type="button" className="sclnome" onClick={abre} data-amigo={p.id}>
          <NomeComSelo p={p} />
          <span className="muted sm">{rotulo ?? '@' + p.login}</span>
          {!!p.naoLidas && (
            <span className="sclbadge" aria-label={mensagensNovas(p.naoLidas)}>
              {p.naoLidas}
            </span>
          )}
        </button>
      ) : (
        <span className="sclnome">
          <NomeComSelo p={p} />
          <span className="muted sm">@{p.login}</span>
          {nota && <span className="sclnotatxt">{'“' + nota + '”'}</span>}
        </span>
      )}
      {children}
    </li>
  )
}

function Grupos() {
  const grupos = useSocial((e) => e.grupos)
  return (
    <section aria-labelledby="sclGr">
      <div className="linha sclgrcab">
        <h3 className="flb" id="sclGr">
          {traduz('Grupos')}
        </h3>
        <button type="button" className="btn sec m" id="sclNovoGrupo" onClick={(e) => abreNovoGrupo(e.currentTarget)}>
          {traduz('Novo grupo')}
        </button>
      </div>
      {grupos.length ? (
        <ul className="sclul" id="sclGrupos">
          {grupos.map((g) => (
            <li key={g.id} className="scllin">
              <button
                type="button"
                className="sclfoto"
                aria-label={traduz('Detalhes de {{nome}}', { nome: g.nome })}
                title={traduz('Pessoas e ajustes do grupo')}
                onClick={(e) => abreDetalhesDoGrupo(g.id, e.currentTarget)}
              >
                <Avatar p={g} url={urlDoGrupo(g)} />
              </button>
              <button type="button" className="sclnome" onClick={() => void abreGrupo(g.id)} data-grupo={g.id}>
                <b>{g.nome}</b>
                <span className="muted sm">{quantasPessoas(g.membros)}</span>
                {!!g.naoLidas && (
                  <span className="sclbadge" aria-label={mensagensNovas(g.naoLidas)}>
                    {g.naoLidas}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted sm">
          {traduz('Converse com várias pessoas de uma vez: amigos e quem divide mesa com você.')}
        </p>
      )}
    </section>
  )
}

function Lista() {
  const { carregado, erro, amigos, outras, recebidos, enviados, bloqueados } = useSocial((e) => e)
  return (
    <div className="scllista">
      <EuNoTopo />
      <Adicionar />
      {erro && !carregado && <ErroAoCarregar texto={erro} tentar={() => void carregaAmigos()} />}
      {!carregado && !erro && <CarregandoLista linhas={3} rotulo={traduz('Carregando os amigos')} />}
      {recebidos.length > 0 && (
        <section aria-labelledby="sclRec">
          <h3 className="flb" id="sclRec">
            {traduz('Pedidos de amizade')}
          </h3>
          <ul className="sclul">
            {recebidos.map((p) => (
              <Linha key={p.id} p={p} nota={p.nota}>
                <span className="sclacs">
                  <button type="button" className="btn m" onClick={() => void aceitaAmizade(p.id)}>
                    {traduz('Aceitar')}
                  </button>
                  <button
                    type="button"
                    className="btn fant m"
                    onClick={() => void desfazAmizade(p.id, traduz('Pedido recusado'))}
                  >
                    {traduz('Recusar')}
                  </button>
                </span>
              </Linha>
            ))}
          </ul>
        </section>
      )}
      {carregado && (
        <section aria-labelledby="sclAm">
          <h3 className="flb" id="sclAm">
            {traduz('Amigos')}
          </h3>
          {amigos.length ? (
            <ul className="sclul">
              {amigos.map((a) => (
                <Linha
                  key={a.id}
                  p={a}
                  abre={() => void abreConversa(a.id)}
                  rotulo={a.online ? traduz('Online agora') : undefined}
                />
              ))}
            </ul>
          ) : (
            <p className="muted sm">{traduz('Adicione alguém pelo login ou pelo perfil de quem joga com você.')}</p>
          )}
        </section>
      )}
      {carregado && outras.length > 0 && (
        <section aria-labelledby="sclOut">
          <h3 className="flb" id="sclOut">
            {traduz('Outras conversas')}
          </h3>
          <ul className="sclul">
            {outras.map((a) => (
              <Linha key={a.id} p={a} abre={() => void abreConversa(a.id)} />
            ))}
          </ul>
        </section>
      )}
      {carregado && <Grupos />}
      {enviados.length > 0 && (
        <section aria-labelledby="sclEnv">
          <h3 className="flb" id="sclEnv">
            {traduz('Esperando resposta')}
          </h3>
          <ul className="sclul">
            {enviados.map((p) => (
              <Linha key={p.id} p={p}>
                <button
                  type="button"
                  className="btn fant m"
                  onClick={() => void desfazAmizade(p.id, traduz('Pedido cancelado'))}
                >
                  {traduz('Cancelar')}
                </button>
              </Linha>
            ))}
          </ul>
        </section>
      )}
      {bloqueados.length > 0 && (
        <details className="sclbloq">
          <summary>{traduz('Bloqueados ({{n}})', { n: bloqueados.length })}</summary>
          <ul className="sclul">
            {bloqueados.map((p) => (
              <Linha key={p.id} p={p}>
                <button type="button" className="btn fant m" onClick={() => void desbloqueia(p.id)}>
                  {traduz('Desbloquear')}
                </button>
              </Linha>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

/* ---------- CONVERSA ---------- */

function conviteDaMensagem(m: { convite?: unknown }, minha: boolean): ReactNode {
  return m.convite ? <CartaoDoConvite c={m.convite as ConviteNaConversa} minha={minha} /> : null
}

function Conversa({ uid }: Readonly<{ uid: number }>) {
  const amigo = useSocial<(Pessoa & Partial<Amigo>) | null | undefined>(
    (e) =>
      e.amigos.find((a) => a.id === uid) ??
      e.outras.find((a) => a.id === uid) ??
      (e.avulsa?.id === uid ? e.avulsa : null),
  )
  const c = useSocial((e) => e.conversas[uid])
  const eu = useApp((e) => e.eu?.id)
  const nome = amigo?.nome ?? traduz('Conversa')
  return (
    <Chat
      chave={uid}
      titulo={nome}
      c={c}
      eu={eu}
      vazio={traduz('Comece a conversa.')}
      enviar={(tx) => enviaMensagem(uid, tx)}
      editar={(id, tx) => editaMensagem(uid, id, tx)}
      denunciar={(m, origem) => abreDenuncia({ id: uid, nome }, { mensagem: m.id }, origem)}
      anteriores={() => void carregaAnteriores(uid)}
      tentar={() => void abreConversa(uid)}
      podeEscrever={c?.podeEscrever ?? true}
      semEscrever={traduz('Vocês poderão conversar quando dividirem uma mesa ou forem amigos.')}
      especial={conviteDaMensagem}
      cabeca={
        <>
          <button type="button" className="backb" id="sclVolta" onClick={() => void abreConversa(null)}>
            {traduz('‹ Amigos')}
          </button>
          {amigo && (
            <button
              type="button"
              className="sclfoto"
              aria-label={traduz('Perfil de {{nome}}', { nome })}
              title={traduz('Ver o perfil')}
              onClick={(e) => abrePerfil(uid, e.currentTarget)}
            >
              <Avatar p={amigo} online={amigo.online} />
            </button>
          )}
          <b className="sclchnome">{nome}</b>
          <Selos selos={amigo?.selos} curto />
        </>
      }
    />
  )
}

function ConversaDoGrupo({ gid }: Readonly<{ gid: number }>) {
  const g = useSocial((e) => e.grupos.find((x) => x.id === gid))
  const c = useSocial((e) => e.conversasG[gid])
  const eu = useApp((e) => e.eu?.id)
  const nome = g?.nome ?? traduz('Grupo')
  return (
    <Chat
      chave={-gid}
      titulo={nome}
      c={c}
      eu={eu}
      comNomes
      vazio={traduz('Comece a conversa do grupo.')}
      enviar={(tx) => enviaNoGrupo(gid, tx)}
      editar={(id, tx) => editaNoGrupo(gid, id, tx)}
      denunciar={(m, origem) => abreDenuncia({ id: m.de, nome: m.nome ?? '' }, { grupo: gid, mensagem: m.id }, origem)}
      anteriores={() => void anterioresDoGrupo(gid)}
      tentar={() => void abreGrupo(gid)}
      cabeca={
        <>
          <button type="button" className="backb" id="sclVolta" onClick={() => void abreGrupo(null)}>
            {traduz('‹ Amigos')}
          </button>
          {g && (
            <button
              type="button"
              className="sclfoto"
              id="grpDetalhe"
              aria-label={traduz('Detalhes de {{nome}}', { nome })}
              title={traduz('Pessoas e ajustes do grupo')}
              onClick={(e) => abreDetalhesDoGrupo(gid, e.currentTarget)}
            >
              <Avatar p={g} url={urlDoGrupo(g)} />
            </button>
          )}
          <b className="sclchnome">{nome}</b>
        </>
      }
    />
  )
}

function Painel() {
  const aberta = useSocial((e) => e.aberta)
  const grupo = useSocial((e) => e.grupoAberto)
  useEffect(() => {
    carregaAmigos().catch(() => undefined)
    carregaGrupos().catch(() => undefined)
    return () => lojaSocial.set({ aberta: null, grupoAberto: null })
  }, [])
  if (grupo !== null) return <ConversaDoGrupo gid={grupo} />
  return aberta === null ? <Lista /> : <Conversa uid={aberta} />
}

export function abrePainelSocial(origem: Element | null, comAmigo: number | null = null, quem?: Pessoa): void {
  if (quem) lojaSocial.set({ avulsa: quem })
  void abreConversa(comAmigo)
  janela(traduz('Amigos'), () => <Painel />, { origem, classe: 'lateral', fundo: 'ov-lateral' })
}
