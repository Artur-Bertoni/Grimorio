import { useCallback, useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso, janela } from '@/shared/layers/layers'
import { confirmar } from '@/shared/layers/confirm'
import { vocabAgora, useVocab } from '@/shared/state/state'
import { Avatar, type Pessoa } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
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
        aviso('Convite enviado para ' + p.nome + ' na conversa', 'ok')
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
  if (membros?.has(p.id)) return <span className="chip">{'Já está na ' + vmin('mesa')}</span>
  if (enviados.has(p.id)) return <span className="chip g">Convite enviado</span>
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
      Convidar
    </button>
  )
}

function Amigos({ c }: Readonly<{ c: ReturnType<typeof useConvidados> }>) {
  const carregado = useSocial((e) => e.carregado)
  const amigos = useSocial((e) => e.amigos)
  useEffect(() => {
    if (!carregado) carregaAmigos().catch(() => undefined)
  }, [carregado])
  if (!carregado) return <CarregandoLista linhas={2} rotulo="Carregando os amigos" />
  if (!amigos.length) return <p className="muted sm">Seus amigos aparecem aqui.</p>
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
        Login de quem você quer convidar
      </label>
      <input
        id="cnvLogin"
        className="inp"
        value={login}
        autoComplete="off"
        spellCheck={false}
        placeholder="login de quem você quer convidar"
        onChange={(e) => setLogin(e.target.value)}
      />
      {achadas !== null && (
        <ul className="sclul cnvlista" aria-label="Contas encontradas" aria-live="polite">
          {achadas.length === 0 && <li className="muted sm">Nenhuma conta com esse login.</li>}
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

function Link({ cid }: Readonly<{ cid: number }>) {
  const [token, setToken] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const url = token ? location.origin + '/?convite=' + encodeURIComponent(token) : ''

  function pega(novo: boolean): void {
    setOcupado(true)
    api<{ token: string }>('/api/campanhas/' + cid + '/link', { method: novo ? 'POST' : 'GET' })
      .then((r) => {
        setToken(r.token)
        if (novo) aviso('Link novo pronto. O anterior não abre mais.', 'ok')
      })
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(false))
  }

  async function outro(): Promise<void> {
    const sim = await confirmar('Quem tiver o link de agora não conseguirá mais abri-lo.', {
      titulo: 'Gerar outro link?',
      sim: 'Gerar outro',
    })
    if (sim) pega(true)
  }

  function copia(): void {
    navigator.clipboard?.writeText(url).then(
      () => aviso('Link copiado', 'ok'),
      () => aviso('Não consegui copiar. Selecione o link e copie.', 'aviso'),
    )
  }

  if (!token)
    return (
      <div className="linha">
        <button
          type="button"
          className="btn sec m"
          id="cnvLink"
          disabled={ocupado}
          aria-busy={ocupado || undefined}
          onClick={() => pega(false)}
        >
          Mostrar o link
        </button>
      </div>
    )
  return (
    <>
      <label className="sr-only" htmlFor="cnvUrl">
        Link de convite
      </label>
      <input id="cnvUrl" className="inp" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      <div className="linha">
        <button type="button" className="btn sec m" id="cnvCopia" onClick={copia}>
          Copiar o link
        </button>
        <button type="button" className="btn fant m" disabled={ocupado} onClick={() => void outro()}>
          Gerar outro link
        </button>
      </div>
    </>
  )
}

function Corpo({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const c = useConvidados(cid)
  return (
    <div className="cnvjan">
      <section className="cnvparte" aria-labelledby="cnvAmT">
        <h3 className="flb" id="cnvAmT">
          Amigos
        </h3>
        <Amigos c={c} />
      </section>
      <section className="cnvparte" aria-labelledby="cnvLoT">
        <h3 className="flb" id="cnvLoT">
          Pelo login
        </h3>
        <PeloLogin c={c} />
      </section>
      <section className="cnvparte" aria-labelledby="cnvLiT">
        <h3 className="flb" id="cnvLiT">
          Por um link
        </h3>
        <p className="muted sm m0">
          {'Quem abrir o link vê a ' + vmin('campanha') + ' e pede para entrar. Você aceita ou recusa cada pedido.'}
        </p>
        <Link cid={cid} />
      </section>
      <p className="muted sm m0">
        {'O convite chega na conversa com você, com o botão para entrar como ' + vmin('jogador') + '.'}
      </p>
    </div>
  )
}

export function abreAdicionarJogadores(cid: number, origem?: Element | null): void {
  janela('Adicionar ' + vocabAgora().vmin('jogadores'), () => <Corpo cid={cid} />, { origem, classe: 'cnvsheet' })
}
