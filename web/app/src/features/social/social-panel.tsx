import { useEffect, useState, type ReactNode } from 'react'
import { janela } from '@/shared/layers/layers'
import { api } from '@/shared/lib/api'
import { useApp } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { Chat } from './chat-view'
import { CartaoDoConvite } from './invite-card'
import { abreDetalhesDoGrupo, abreNovoGrupo } from './group-window'
import { abrePerfil } from './profile-window'
import {
  abreConversa,
  abreGrupo,
  anterioresDoGrupo,
  carregaGrupos,
  enviaNoGrupo,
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
} from './social-state'

/* ---------- LISTA ---------- */

function EuNoTopo() {
  const eu = useApp((e) => e.eu)
  if (!eu) return null
  return (
    <button type="button" className="sclme" id="sclEu" onClick={(e) => abrePerfil(eu.id, e.currentTarget)}>
      <Avatar p={{ id: eu.id, nome: eu.nome || eu.login, foto: eu.foto }} tam="g" />
      <span className="scltx">
        <b>{eu.nome || eu.login}</b>
        <span className="muted sm">@{eu.login}</span>
        <span className="sm sclver">Ver o seu perfil ›</span>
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
        Adicionar pelo login
      </label>
      <input
        id="sclLogin"
        className="inp"
        value={login}
        autoComplete="off"
        spellCheck={false}
        placeholder="login de quem você quer adicionar"
        aria-describedby="sclAchadasD"
        onChange={(e) => setLogin(e.target.value)}
      />
      <p className="sr-only" id="sclAchadasD">
        Escreva 3 letras ou mais para ver as contas mais parecidas.
      </p>
      {achadas !== null && (
        <ul className="sclul sclachadas" aria-label="Contas encontradas" aria-live="polite">
          {achadas.length === 0 && <li className="muted sm">Nenhuma conta com esse login.</li>}
          {achadas.map((p) => (
            <li key={p.id} className={'scllin' + (escolhida?.id === p.id ? ' escolhida' : '')}>
              <Avatar p={p} />
              <span className="sclnome">
                <b>{p.nome}</b>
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
                  Adicionar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {escolhida && (
        <div className="sclnota">
          <label className="flb" htmlFor="sclNota">
            {'Uma nota para ' + escolhida.nome + ' (opcional)'}
          </label>
          <textarea
            id="sclNota"
            className="inp"
            rows={2}
            maxLength={300}
            value={nota}
            placeholder="Ex.: sou o mestre da mesa de sábado"
            onChange={(e) => setNota(e.target.value)}
          />
          <div className="linha">
            <button type="submit" className="btn m" id="sclEnvia" disabled={ocupado}>
              Enviar o pedido
            </button>
            <button type="button" className="btn fant m" onClick={() => setEscolhida(null)}>
              Cancelar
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
        aria-label={'Perfil de ' + p.nome}
        title="Ver o perfil"
        onClick={(e) => abrePerfil(p.id, e.currentTarget)}
      >
        <Avatar p={p} online={p.online} />
      </button>
      {abre ? (
        <button type="button" className="sclnome" onClick={abre} data-amigo={p.id}>
          <b>{p.nome}</b>
          <span className="muted sm">{rotulo ?? '@' + p.login}</span>
          {!!p.naoLidas && (
            <span className="sclbadge" aria-label={p.naoLidas + ' mensagens novas'}>
              {p.naoLidas}
            </span>
          )}
        </button>
      ) : (
        <span className="sclnome">
          <b>{p.nome}</b>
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
          Grupos
        </h3>
        <button type="button" className="btn sec m" id="sclNovoGrupo" onClick={(e) => abreNovoGrupo(e.currentTarget)}>
          Novo grupo
        </button>
      </div>
      {grupos.length ? (
        <ul className="sclul" id="sclGrupos">
          {grupos.map((g) => (
            <li key={g.id} className="scllin">
              <button
                type="button"
                className="sclfoto"
                aria-label={'Detalhes de ' + g.nome}
                title="Pessoas e ajustes do grupo"
                onClick={(e) => abreDetalhesDoGrupo(g.id, e.currentTarget)}
              >
                <Avatar p={g} url={urlDoGrupo(g)} />
              </button>
              <button type="button" className="sclnome" onClick={() => void abreGrupo(g.id)} data-grupo={g.id}>
                <b>{g.nome}</b>
                <span className="muted sm">{g.membros} pessoas</span>
                {!!g.naoLidas && (
                  <span className="sclbadge" aria-label={g.naoLidas + ' mensagens novas'}>
                    {g.naoLidas}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted sm">Converse com várias pessoas de uma vez: amigos e quem divide mesa com você.</p>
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
      {!carregado && !erro && <CarregandoLista linhas={3} rotulo="Carregando os amigos" />}
      {recebidos.length > 0 && (
        <section aria-labelledby="sclRec">
          <h3 className="flb" id="sclRec">
            Pedidos de amizade
          </h3>
          <ul className="sclul">
            {recebidos.map((p) => (
              <Linha key={p.id} p={p} nota={p.nota}>
                <span className="sclacs">
                  <button type="button" className="btn m" onClick={() => void aceitaAmizade(p.id)}>
                    Aceitar
                  </button>
                  <button
                    type="button"
                    className="btn fant m"
                    onClick={() => void desfazAmizade(p.id, 'Pedido recusado')}
                  >
                    Recusar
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
            Amigos
          </h3>
          {amigos.length ? (
            <ul className="sclul">
              {amigos.map((a) => (
                <Linha
                  key={a.id}
                  p={a}
                  abre={() => void abreConversa(a.id)}
                  rotulo={a.online ? 'online agora' : undefined}
                />
              ))}
            </ul>
          ) : (
            <p className="muted sm">Adicione alguém pelo login ou pelo perfil de quem joga com você.</p>
          )}
        </section>
      )}
      {carregado && outras.length > 0 && (
        <section aria-labelledby="sclOut">
          <h3 className="flb" id="sclOut">
            Outras conversas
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
            Esperando resposta
          </h3>
          <ul className="sclul">
            {enviados.map((p) => (
              <Linha key={p.id} p={p}>
                <button
                  type="button"
                  className="btn fant m"
                  onClick={() => void desfazAmizade(p.id, 'Pedido cancelado')}
                >
                  Cancelar
                </button>
              </Linha>
            ))}
          </ul>
        </section>
      )}
      {bloqueados.length > 0 && (
        <details className="sclbloq">
          <summary>Bloqueados ({bloqueados.length})</summary>
          <ul className="sclul">
            {bloqueados.map((p) => (
              <Linha key={p.id} p={p}>
                <button type="button" className="btn fant m" onClick={() => void desbloqueia(p.id)}>
                  Desbloquear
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

function Conversa({ uid }: Readonly<{ uid: number }>) {
  const amigo = useSocial((e) => e.amigos.find((a) => a.id === uid) ?? e.outras.find((a) => a.id === uid))
  const c = useSocial((e) => e.conversas[uid])
  const eu = useApp((e) => e.eu?.id)
  const nome = amigo?.nome ?? 'Conversa'
  return (
    <Chat
      chave={uid}
      titulo={nome}
      c={c}
      eu={eu}
      vazio="Comece a conversa."
      enviar={(t) => enviaMensagem(uid, t)}
      anteriores={() => void carregaAnteriores(uid)}
      tentar={() => void abreConversa(uid)}
      podeEscrever={c?.podeEscrever ?? true}
      semEscrever="Vocês poderão conversar quando dividirem uma mesa ou forem amigos."
      especial={(m, minha) => (m.convite ? <CartaoDoConvite c={m.convite as ConviteNaConversa} minha={minha} /> : null)}
      cabeca={
        <>
          <button type="button" className="backb" id="sclVolta" onClick={() => void abreConversa(null)}>
            ‹ Amigos
          </button>
          {amigo && (
            <button
              type="button"
              className="sclfoto"
              aria-label={'Perfil de ' + nome}
              title="Ver o perfil"
              onClick={(e) => abrePerfil(uid, e.currentTarget)}
            >
              <Avatar p={amigo} online={'online' in amigo && amigo.online} />
            </button>
          )}
          <b className="sclchnome">{nome}</b>
        </>
      }
    />
  )
}

function ConversaDoGrupo({ gid }: Readonly<{ gid: number }>) {
  const g = useSocial((e) => e.grupos.find((x) => x.id === gid))
  const c = useSocial((e) => e.conversasG[gid])
  const eu = useApp((e) => e.eu?.id)
  const nome = g?.nome ?? 'Grupo'
  return (
    <Chat
      chave={-gid}
      titulo={nome}
      c={c}
      eu={eu}
      comNomes
      vazio="Comece a conversa do grupo."
      enviar={(t) => enviaNoGrupo(gid, t)}
      anteriores={() => void anterioresDoGrupo(gid)}
      tentar={() => void abreGrupo(gid)}
      cabeca={
        <>
          <button type="button" className="backb" id="sclVolta" onClick={() => void abreGrupo(null)}>
            ‹ Amigos
          </button>
          {g && (
            <button
              type="button"
              className="sclfoto"
              id="grpDetalhe"
              aria-label={'Detalhes de ' + nome}
              title="Pessoas e ajustes do grupo"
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

export function abrePainelSocial(origem: Element | null, comAmigo: number | null = null): void {
  void abreConversa(comAmigo)
  janela('Amigos', () => <Painel />, { origem, classe: 'lateral', fundo: 'ov-lateral' })
}
