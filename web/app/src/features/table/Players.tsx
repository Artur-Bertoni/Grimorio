import { t } from '@/shared/i18n/i18n'
import { useCallback, useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { useApp, useVocab } from '@/shared/state/state'
import { Avatar } from '@/shared/ui/avatar'
import { Selos, type Selo } from '@/shared/ui/seals'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { BotaoCompartilhar } from '@/features/campaigns/share-window'
import { abrePerfil } from '@/features/social/profile-window'
import { abreAdicionarJogadores } from './add-players'

type Membro = {
  usuarioId: number
  login: string
  nome: string
  papel: 'MESTRE' | 'JOGADOR'
  dono: boolean
  foto?: string | null
  selos?: Selo[]
}

export function Jogadores({ cid }: Readonly<{ cid: number }>) {
  const { vmin } = useVocab()
  const eu = useApp((e) => e.eu?.id)
  const mestre = useApp((e) => e.campanhas.find((c) => c.id === cid)?.papel === 'MESTRE')
  const aberta = useApp((e) => !!e.campanhas.find((c) => c.id === cid)?.publica)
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
  if (!lista)
    return <CarregandoLista linhas={3} rotulo={t('Carregando os {{jogadores}}', { jogadores: vmin('jogadores') })} />
  return (
    <>
      {(mestre || aberta) && (
        <div className="linha jogacoes">
          {mestre && (
            <button
              type="button"
              className="btn sec m"
              id="jgAdiciona"
              onClick={(e) => abreAdicionarJogadores(cid, e.currentTarget)}
            >
              {t('Adicionar {{jogadores}}', { jogadores: vmin('jogadores') })}
            </button>
          )}
          <BotaoCompartilhar cid={cid} id="jgCompartilha" />
        </div>
      )}
      <ul className="jogadores" aria-label={t('Quem está na {{mesa}}', { mesa: vmin('mesa') })}>
        {lista.map((m) => (
          <li key={m.usuarioId} data-monta>
            <button
              type="button"
              className="jogcard"
              data-jogador={m.usuarioId}
              onClick={(e) => abrePerfil(m.usuarioId, e.currentTarget)}
            >
              <Avatar p={{ id: m.usuarioId, nome: m.nome || m.login, foto: m.foto, selos: m.selos }} tam="g" />
              <span className="jogtx">
                <span className="nomeselo">
                  <b>{m.nome || m.login}</b>
                  <Selos selos={m.selos} curto />
                </span>
                <span className="muted sm">@{m.login}</span>
                <span className="chips">
                  <span className={'chip' + (m.papel === 'MESTRE' ? ' g' : '')}>
                    {m.papel === 'MESTRE' ? vmin('mestre') : vmin('jogador')}
                  </span>
                  {m.usuarioId === eu && <span className="chip">{t('Você')}</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
