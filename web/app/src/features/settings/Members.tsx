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

type Membro = { usuarioId: number; nome?: string; login: string; papel: 'MESTRE' | 'JOGADOR'; dono?: boolean }
type Convite = {
  id: number
  rotulo?: string
  papel: string
  usos: number
  usosMax: number
  valido: boolean
  token: string
}

function urlDoConvite(c: Convite): string {
  return location.origin + '/?convite=' + encodeURIComponent(c.token)
}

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

function Convites({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const [lista, setLista] = useState<Convite[]>([])
  const [rotulo, setRotulo] = useState('')
  const [papel, setPapel] = useState('JOGADOR')
  const [usos, setUsos] = useState('1')
  const [dias, setDias] = useState('30')
  const [gerando, setGerando] = useState(false)
  const pg = usePaginacao('convites', lista, 10, 'Páginas dos links de convite')

  const carrega = useCallback(() => {
    api<Convite[]>('/api/campanhas/' + cid + '/convites')
      .then((r) => setLista(Array.isArray(r) ? r : []))
      .catch(() => undefined)
  }, [cid])

  useEffect(carrega, [carrega])

  function gera(): void {
    setGerando(true)
    api('/api/campanhas/' + cid + '/convites', {
      method: 'POST',
      body: { papel, rotulo, usos: Number(usos) || 1, dias: Number(dias) || null },
    })
      .then(() => {
        setRotulo('')
        carrega()
        aviso('Link gerado', 'ok')
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setGerando(false))
  }

  function copia(url: string): void {
    navigator.clipboard?.writeText(url).then(
      () => aviso('Link copiado', 'ok'),
      () => aviso('Não consegui copiar. Selecione o link e copie.', 'aviso'),
    )
  }

  function apaga(c: Convite): void {
    api('/api/campanhas/' + cid + '/convites/' + c.id, { method: 'DELETE' })
      .then(carrega)
      .catch(() => aviso('Não consegui apagar o link', 'erro'))
  }

  return (
    <>
      <div className="fld mt-4" data-monta>
        <span className="flb">Convidar</span>
        <div className="form cvform">
          <label>
            Para quem
            <input
              className="inp"
              id="cvRot"
              placeholder="opcional"
              value={rotulo}
              autoComplete="off"
              onChange={(e) => setRotulo(e.target.value)}
            />
          </label>
          <label>
            Papel
            <select id="cvPap" value={papel} onChange={(e) => setPapel(e.target.value)}>
              <option value="JOGADOR">{vmin('jogador')}</option>
              <option value="MESTRE">{vmin('mestre')}</option>
            </select>
          </label>
          <label>
            Quantas pessoas
            <input
              className="inp"
              id="cvUsos"
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              value={usos}
              onChange={(e) => setUsos(e.target.value)}
            />
          </label>
          <label>
            Vale por (dias)
            <input
              className="inp"
              id="cvDias"
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              value={dias}
              onChange={(e) => setDias(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn"
            id="cvGo"
            disabled={gerando}
            aria-busy={gerando || undefined}
            onClick={gera}
          >
            Gerar link
          </button>
        </div>
        <p className="sm muted">Quem ainda não tem conta cria uma na hora.</p>
      </div>
      {lista.length > 0 && (
        <div id="cvList" className="mt-3">
          <span className="flb">Links ativos</span>
          {pg.itens.map((c) => {
            const url = urlDoConvite(c)
            return (
              <div key={c.id} className="npcrow entre">
                <div className="minw0">
                  <b>{c.rotulo || 'convite'}</b>{' '}
                  <span className="muted sm">
                    {c.papel === 'MESTRE' ? vmin('mestre') : vmin('jogador')} · {c.usos}/{c.usosMax}
                    {c.valido ? '' : ' · expirado'}
                  </span>
                  <p className="sm muted quebra">{url}</p>
                </div>
                <div className="linha">
                  <button type="button" className="tbtn" data-cp={url} onClick={() => copia(url)}>
                    Copiar
                  </button>
                  <button type="button" className="tbtn d" data-cvdel={c.id} onClick={() => apaga(c)}>
                    Apagar
                  </button>
                </div>
              </div>
            )
          })}
          {pg.nav}
        </div>
      )}
    </>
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
  const [versao, setVersao] = useState(0)
  return (
    <>
      <Pedidos cid={cid} mudou={() => setVersao((v) => v + 1)} />
      <Pessoas key={versao} cid={cid} />
      <Rolagens cid={cid} />
      <Convites cid={cid} />
    </>
  )
}
