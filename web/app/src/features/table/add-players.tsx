import { t as traduz } from '@/shared/i18n/i18n'
import { useCallback, useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso, janela } from '@/shared/layers/layers'
import { confirmar } from '@/shared/layers/confirm'
import { useApp, useVocab, vocabAgora } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { BotaoCompartilhar } from '@/features/campaigns/share-window'
import { carregaAmigos, useSocial } from '@/features/social/social-state'

type Achada = Pessoa & { exato?: boolean }

function useConvidados(cid: number) {
  const [membros, setMembros] = useState<Set<number> | null>(null)
  const [enviados, setEnviados] = useState<Set<number>>(new Set())
  useEffect(() => {
    api<{ usuarioId: number }[]>('/api/campanhas/' + cid + '/membros')
      .then((l) => setMembros(new Set(l.map((m) => m.usuarioId))))
      .catch(() => setMembros(new Set()))
  }, [cid])
  const convida = useCallback(
    async (p: Pessoa): Promise<void> => {
      try {
        await api('/api/campanhas/' + cid + '/convidar', { method: 'POST', body: { id: p.id } })
        setEnviados((s) => new Set(s).add(p.id))
        aviso(traduz('Convite enviado para {{nome}} na conversa', { nome: p.nome }), 'ok')
      } catch (e) {
        aviso(mensagemDeErro(e), 'erro')
      }
    },
    [cid],
  )
  return { membros, enviados, convida }
}

function BotaoConvidar({
  p,
  membros,
  enviados,
  convida,
}: Readonly<{
  p: Pessoa
  membros: Set<number> | null
  enviados: Set<number>
  convida: (p: Pessoa) => Promise<void>
}>) {
  const { vmin } = useVocab()
  const [ocupado, setOcupado] = useState(false)
  if (membros?.has(p.id)) return <span className="chip">{traduz('Já está na {{mesa}}', { mesa: vmin('mesa') })}</span>
  if (enviados.has(p.id)) return <span className="chip g">{traduz('Convite enviado')}</span>
  return (
    <button
      type="button"
      className="btn sec m"
      data-convida={p.id}
      disabled={ocupado}
      aria-busy={ocupado || undefined}
      onClick={() => {
        setOcupado(true)
        convida(p)
          .catch(() => undefined)
          .finally(() => setOcupado(false))
      }}
    >
      {traduz('Convidar')}
    </button>
  )
}

function Amigos({ c }: Readonly<{ c: ReturnType<typeof useConvidados> }>) {
  const carregado = useSocial((e) => e.carregado)
  const amigos = useSocial((e) => e.amigos)
  useEffect(() => {
    if (!carregado) carregaAmigos().catch(() => undefined)
  }, [carregado])
  if (!carregado) return <CarregandoLista linhas={2} rotulo={traduz('Carregando os amigos')} />
  if (!amigos.length) return <p className="muted sm">{traduz('Seus amigos aparecem aqui.')}</p>
  return (
    <ul className="sclul cnvlista">
      {amigos.map((p) => (
        <li key={p.id} className="scllin">
          <Avatar p={p} />
          <span className="sclnome">
            <b>{p.nome}</b>
            <span className="muted sm">@{p.login}</span>
          </span>
          <BotaoConvidar p={p} {...c} />
        </li>
      ))}
    </ul>
  )
}

function PeloLogin({ c }: Readonly<{ c: ReturnType<typeof useConvidados> }>) {
  const [login, setLogin] = useState('')
  const [achadas, setAchadas] = useState<Achada[] | null>(null)
  const termo = login.trim()
  useEffect(() => {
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
  return (
    <>
      <label className="sr-only" htmlFor="cnvLogin">
        {traduz('Login de quem você quer convidar')}
      </label>
      <input
        id="cnvLogin"
        className="inp"
        value={login}
        autoComplete="off"
        spellCheck={false}
        placeholder={traduz('login de quem você quer convidar')}
        onChange={(e) => setLogin(e.target.value)}
      />
      {achadas !== null && (
        <ul className="sclul cnvlista" aria-label={traduz('Contas encontradas')} aria-live="polite">
          {achadas.length === 0 && <li className="muted sm">{traduz('Nenhuma conta com esse login.')}</li>}
          {achadas.map((p) => (
            <li key={p.id} className="scllin">
              <Avatar p={p} />
              <span className="sclnome">
                <b>{p.nome}</b>
                <span className="muted sm">@{p.login}</span>
              </span>
              <BotaoConvidar p={p} {...c} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function OutroLink({ cid }: Readonly<{ cid: number }>) {
  const [ocupado, setOcupado] = useState(false)

  async function gera(): Promise<void> {
    const sim = await confirmar(traduz('Quem tiver o link de agora não conseguirá mais abri-lo.'), {
      titulo: traduz('Gerar outro link?'),
      sim: traduz('Gerar outro'),
    })
    if (!sim) return
    setOcupado(true)
    api('/api/campanhas/' + cid + '/link', { method: 'POST' })
      .then(() => aviso(traduz('Link novo pronto. O anterior não abre mais.'), 'ok'))
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(false))
  }

  return (
    <button
      type="button"
      className="btn fant m"
      id="cnvOutro"
      disabled={ocupado}
      aria-busy={ocupado || undefined}
      onClick={() => void gera()}
    >
      {traduz('Gerar outro link')}
    </button>
  )
}

function Corpo({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const c = useConvidados(cid)
  const aberta = useApp((e) => !!e.campanhas.find((x) => x.id === cid)?.publica)
  return (
    <div className="cnvjan">
      <section className="cnvparte" aria-labelledby="cnvAmT">
        <h3 className="flb" id="cnvAmT">
          {traduz('Amigos')}
        </h3>
        <Amigos c={c} />
      </section>
      <section className="cnvparte" aria-labelledby="cnvLoT">
        <h3 className="flb" id="cnvLoT">
          {traduz('Pelo login')}
        </h3>
        <PeloLogin c={c} />
      </section>
      <section className="cnvparte" aria-labelledby="cnvLiT">
        <h3 className="flb" id="cnvLiT">
          {traduz('Nas redes ou por um link')}
        </h3>
        <p className="muted sm m0">
          {traduz('Quem abrir o link vê a {{campanha}} e pede para entrar. Você aceita ou recusa cada pedido.', {
            campanha: vmin('campanha'),
          })}
        </p>
        <div className="linha">
          <BotaoCompartilhar cid={cid} id="cnvCompartilha" />
          {!aberta && <OutroLink cid={cid} />}
        </div>
      </section>
      <p className="muted sm m0">
        {traduz('O convite chega na conversa com você, com o botão para entrar como {{jogador}}.', {
          jogador: vmin('jogador'),
        })}
      </p>
    </div>
  )
}

export function abreAdicionarJogadores(cid: number, origem?: Element | null): void {
  janela(traduz('Adicionar {{jogadores}}', { jogadores: vocabAgora().vmin('jogadores') }), () => <Corpo cid={cid} />, {
    origem,
    classe: 'cnvsheet',
  })
}
