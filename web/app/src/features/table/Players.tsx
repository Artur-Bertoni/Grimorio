import { useCallback, useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { useApp, useVocab } from '@/shared/state/state'
import { Avatar } from '@/shared/ui/avatar'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { abrePerfil } from '@/features/social/profile-window'
import { abreAdicionarJogadores } from './add-players'

type Membro = {
  usuarioId: number
  login: string
  nome: string
  papel: 'MESTRE' | 'JOGADOR'
  dono: boolean
  foto?: string | null
}

export function Jogadores({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const eu = useApp((e) => e.eu?.id)
  const mestre = useApp((e) => e.campanhas.find((c) => c.id === cid)?.papel === 'MESTRE')
  const [lista, setLista] = useState<Membro[] | null>(null)
  const [erro, setErro] = useState('')
  const carrega = useCallback(() => {
    setErro('')
    api<Membro[]>('/api/campanhas/' + cid + '/membros')
      .then(setLista)
      .catch((e: unknown) => setErro(mensagemDeErro(e)))
  }, [cid])
  useEffect(carrega, [carrega])

  if (erro) return <ErroAoCarregar texto={erro} tentar={carrega} />
  if (!lista) return <CarregandoLista linhas={3} rotulo={'Carregando os ' + vmin('jogadores')} />
  return (
    <>
      {mestre && (
        <div className="linha jogacoes">
          <button
            type="button"
            className="btn sec m"
            id="jgAdiciona"
            onClick={(e) => abreAdicionarJogadores(cid, e.currentTarget)}
          >
            {'Adicionar ' + vmin('jogadores')}
          </button>
        </div>
      )}
      <ul className="jogadores" aria-label={'Quem está na ' + vmin('mesa')}>
        {lista.map((m) => (
          <li key={m.usuarioId} data-monta>
            <button
              type="button"
              className="jogcard"
              data-jogador={m.usuarioId}
              onClick={(e) => abrePerfil(m.usuarioId, e.currentTarget)}
            >
              <Avatar p={{ id: m.usuarioId, nome: m.nome || m.login, foto: m.foto }} tam="g" />
              <span className="jogtx">
                <b>{m.nome || m.login}</b>
                <span className="muted sm">@{m.login}</span>
                <span className="chips">
                  <span className={'chip' + (m.papel === 'MESTRE' ? ' g' : '')}>
                    {m.papel === 'MESTRE' ? vmin('mestre') : vmin('jogador')}
                  </span>
                  {m.usuarioId === eu && <span className="chip">você</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
