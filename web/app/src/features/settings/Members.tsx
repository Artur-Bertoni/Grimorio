import { useCallback, useEffect, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { lojaApp, recarregaSessao, useApp, useVocab } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { abrePerfil } from '@/features/social/profile-window'
import { ouvePendencias } from '@/features/social/social-state'
import { confirmar } from '@/shared/layers/confirm'
import { aviso } from '@/shared/layers/layers'
import { abreAdicionarJogadores } from '@/features/table/add-players'

type Membro = { usuarioId: number; nome?: string; login: string; papel: 'MESTRE' | 'JOGADOR'; dono?: boolean }
function Pessoas({ cid }: Readonly<{ cid: number }>) {
  const { V, vmin } = useVocab()
  const [lista, setLista] = useState<Membro[] | null>(null)
  const [falhou, setFalhou] = useState(false)
  const pg = usePaginacao('membros', lista ?? [], 20, 'Páginas de quem está na mesa')

  const carrega = useCallback(() => {
    api<Membro[]>('/api/campanhas/' + cid + '/membros')
      .then((r) => {
        setLista(Array.isArray(r) ? r : [])
        setFalhou(false)
      })
      .catch(() => setFalhou(true))
  }, [cid])

  useEffect(carrega, [carrega])

  function trocaPapel(m: Membro): void {
    api('/api/campanhas/' + cid + '/membros/' + m.usuarioId, {
      method: 'PUT',
      body: { papel: m.papel === 'MESTRE' ? 'JOGADOR' : 'MESTRE' },
    })
      .then(carrega)
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
  }

  async function tira(m: Membro): Promise<void> {
    const sim = await confirmar('Ela perde o acesso até receber outro convite.', {
      titulo: 'Tirar essa pessoa da ' + V('campanha').toLowerCase() + '?',
      sim: 'Tirar',
    })
    if (!sim) return
    try {
      await api('/api/campanhas/' + cid + '/membros/' + m.usuarioId, { method: 'DELETE' })
      carrega()
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  if (falhou && !lista)
    return (
      <ErroAoCarregar
        texto="Não consegui listar."
        tentar={() => {
          setFalhou(false)
          carrega()
        }}
      />
    )
  if (!lista) return <CarregandoLista />
  return (
    <div id="mbList">
      {pg.itens.map((m) => (
        <div key={m.usuarioId} className="npcrow entre">
          <div>
            <b>{m.nome || m.login}</b>{' '}
            <span className="muted sm">
              {m.login} · {m.papel === 'MESTRE' ? vmin('mestre') : vmin('jogador')}
              {m.dono ? ' · dono' : ''}
            </span>
          </div>
          {!m.dono && (
            <div className="linha">
              <button type="button" className="tbtn" data-pap={m.usuarioId} onClick={() => trocaPapel(m)}>
                Tornar {m.papel === 'MESTRE' ? vmin('jogador') : vmin('mestre')}
              </button>
              <button
                type="button"
                className="tbtn d"
                data-rm={m.usuarioId}
                onClick={() => {
                  tira(m).catch(() => undefined)
                }}
              >
                Tirar
              </button>
            </div>
          )}
        </div>
      ))}
      {lista.length < 2 && <p className="empty">Só você por enquanto.</p>}
      {pg.nav}
    </div>
  )
}

function Rolagens({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const abertas = useApp((e) => e.campanhas.find((c) => c.id === cid)?.rolagensAbertas !== false)

  function escolhe(ab: boolean): void {
    if (ab === abertas) return
    api('/api/campanhas/' + cid, { method: 'PUT', body: { rolagensAbertas: ab } })
      .then(() => {
        lojaApp.set((e) => ({ campanhas: e.campanhas.map((c) => (c.id === cid ? { ...c, rolagensAbertas: ab } : c)) }))
        aviso(ab ? 'Rolagens abertas para a mesa' : 'Rolagens só para quem rolou e o ' + vmin('mestre'), 'ok')
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
  }

  return (
    <div className="fld mt-4" data-monta>
      <span className="flb">Rolagens dos {vmin('jogadores')}</span>
      <div className="fchips m0">
        <button type="button" className="fchip" data-rol="1" aria-pressed={abertas} onClick={() => escolhe(true)}>
          Abertas para a mesa
        </button>
        <button type="button" className="fchip" data-rol="0" aria-pressed={!abertas} onClick={() => escolhe(false)}>
          Só quem rolou e o {vmin('mestre')}
        </button>
      </div>
      <p className="sm muted">As suas, você escolhe na hora de rolar.</p>
    </div>
  )
}

function Convidar({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  return (
    <section className="fld" aria-labelledby="mbConvT" data-monta>
      <h3 className="flb" id="mbConvT">
        Convidar
      </h3>
      <p className="sm muted m0">
        {'Chame amigos, alguém pelo login ou mande um link. Todo convite é para entrar como ' + vmin('jogador') + '.'}
      </p>
      <div className="linha">
        <button
          type="button"
          className="btn sec m"
          id="mbAdiciona"
          onClick={(e) => abreAdicionarJogadores(cid, e.currentTarget)}
        >
          {'Adicionar ' + vmin('jogadores')}
        </button>
      </div>
    </section>
  )
}

type Pedido = { id: number; usuario: Pessoa; mensagem: string; em: number }

const QUANDO = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' })

function Pedidos({ cid, mudou }: Readonly<{ cid: number; mudou: () => void }>) {
  const { vmin } = useVocab()
  const [lista, setLista] = useState<Pedido[]>([])
  const [ocupado, setOcupado] = useState(0)
  const carrega = useCallback(() => {
    api<Pedido[]>('/api/campanhas/' + cid + '/pedidos')
      .then(setLista)
      .catch(() => undefined)
  }, [cid])
  useEffect(carrega, [carrega])
  useEffect(() => ouvePendencias(carrega), [carrega])

  function decide(p: Pedido, aceitar: boolean): void {
    setOcupado(p.id)
    api('/api/campanhas/' + cid + '/pedidos/' + p.id + (aceitar ? '/aceitar' : '/recusar'), { method: 'POST' })
      .then(() => {
        aviso(aceitar ? p.usuario.nome + ' entrou na ' + vmin('mesa') : 'Pedido recusado', 'ok')
        carrega()
        if (aceitar) {
          mudou()
          recarregaSessao().catch(() => undefined)
        }
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(0))
  }

  if (!lista.length) return null
  return (
    <section className="fld" aria-labelledby="mbPedT" data-monta>
      <h3 className="flb" id="mbPedT">
        Pedidos para entrar ({lista.length})
      </h3>
      <ul className="sclul" id="mbPedidos">
        {lista.map((p) => (
          <li key={p.id} className="npcrow entre pdlinha">
            <button
              type="button"
              className="pdfoto"
              aria-label={'Perfil de ' + p.usuario.nome}
              onClick={(e) => abrePerfil(p.usuario.id, e.currentTarget)}
            >
              <Avatar p={p.usuario} />
            </button>
            <div className="pdtx">
              <b>{p.usuario.nome}</b> <span className="muted sm">{QUANDO.format(p.em)}</span>
              {p.mensagem && <p className="pdmsg m0">“{p.mensagem}”</p>}
            </div>
            <div className="linha">
              <button
                type="button"
                className="btn sec m"
                data-aceita={p.id}
                disabled={ocupado === p.id}
                onClick={() => decide(p, true)}
              >
                Aceitar
              </button>
              <button
                type="button"
                className="btn fant m"
                data-recusa={p.id}
                disabled={ocupado === p.id}
                onClick={() => decide(p, false)}
              >
                Recusar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Membros({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const [versao, setVersao] = useState(0)
  return (
    <>
      <Pedidos cid={cid} mudou={() => setVersao((v) => v + 1)} />
      <section className="fld" aria-labelledby="mbPesT" data-monta>
        <h3 className="flb" id="mbPesT">
          Quem está na {vmin('campanha')}
        </h3>
        <Pessoas key={versao} cid={cid} />
      </section>
      <Rolagens cid={cid} />
      <Convidar cid={cid} />
    </>
  )
}
