import { useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso } from '@/shared/layers/layers'
import { recarregaSessao, useApp } from '@/shared/state/state'
import { desligaPush, estadoPush, ligaPush, type EstadoPush } from '@/features/social/push'

const DICA_PUSH: Record<EstadoPush, string> = {
  'sem-suporte': 'Este navegador não mostra notificações. No iPhone, instale o Grimório na tela de início primeiro.',
  negado: 'As notificações estão bloqueadas para este site. Libere nas permissões do navegador e volte aqui.',
  ligado: 'Pedidos para entrar nas suas campanhas, pedidos de amizade e mensagens chegam mesmo com o site fechado.',
  desligado: 'Pedidos para entrar nas suas campanhas, pedidos de amizade e mensagens chegam mesmo com o site fechado.',
}

function NesteAparelho() {
  const [estado, setEstado] = useState<EstadoPush | null>(null)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    estadoPush()
      .then(setEstado)
      .catch(() => setEstado('sem-suporte'))
  }, [])
  if (!estado) return null
  return (
    <label className="sw">
      <input
        type="checkbox"
        role="switch"
        id="pvPush"
        checked={estado === 'ligado'}
        disabled={ocupado || estado === 'sem-suporte' || estado === 'negado'}
        aria-describedby="pvPushD"
        onChange={(e) => {
          const liga = e.target.checked
          const faz = liga ? ligaPush : desligaPush
          setOcupado(true)
          faz()
            .then((novo) => {
              setEstado(novo)
              if (novo === 'ligado') aviso('Notificações ligadas neste aparelho', 'ok')
              else if (novo === 'negado') aviso('O navegador bloqueou as notificações.', 'aviso')
              else if (!liga) aviso('Notificações desligadas neste aparelho', 'ok')
            })
            .catch(() => aviso('Não consegui ligar as notificações agora.', 'erro'))
            .finally(() => setOcupado(false))
        }}
      />
      <span>Notificações neste aparelho</span>
      <span className="dica" id="pvPushD">
        {DICA_PUSH[estado]}
      </span>
    </label>
  )
}

type Tipo = { k: string; rot: string; email?: boolean }

const TIPOS: Tipo[] = [
  { k: 'pedido', rot: 'Pedidos para entrar nas suas campanhas', email: true },
  { k: 'decidido', rot: 'Resposta aos seus pedidos de entrada', email: true },
  { k: 'amizade', rot: 'Pedidos de amizade' },
  { k: 'mensagem', rot: 'Mensagens de amigos' },
  { k: 'grupo', rot: 'Mensagens nos grupos' },
]

function Chave({
  id,
  ligado,
  rotulo,
  contexto,
  desligado,
  muda,
}: Readonly<{
  id: string
  ligado: boolean
  rotulo: string
  contexto: string
  desligado?: boolean
  muda: (v: boolean) => void
}>) {
  return (
    <label className="sw">
      <input
        type="checkbox"
        role="switch"
        id={id}
        checked={ligado && !desligado}
        disabled={desligado}
        onChange={(e) => muda(e.target.checked)}
      />
      <span>
        {rotulo}
        <span className="sr-only"> · {contexto}</span>
      </span>
    </label>
  )
}

export function Notificacoes() {
  const eu = useApp((e) => e.eu)
  const [escolhas, setEscolhas] = useState<Record<string, boolean>>(() => eu?.notificacoes ?? {})
  const temEmail = !!eu?.email && (eu.emailConfirmado || !eu.envioEmail)
  const semEnvio = !eu?.envioEmail

  function muda(chave: string, v: boolean): void {
    const antes = escolhas
    setEscolhas((x) => ({ ...x, [chave]: v }))
    api('/api/perfil', { method: 'PUT', body: { notificacoes: { [chave]: v } } })
      .then(() => recarregaSessao())
      .catch((e: unknown) => {
        setEscolhas(antes)
        aviso(mensagemDeErro(e), 'erro')
      })
  }

  return (
    <>
      <div className="fld form" data-monta>
        <h3 className="flb">Neste aparelho</h3>
        <NesteAparelho />
      </div>
      <div className="fld form" data-monta>
        <h3 className="flb" id="ntTiposT">
          O que avisar
        </h3>
        <ul className="ntlista">
          {TIPOS.map((t) => (
            <li key={t.k} className="ntlinha" data-nt={t.k}>
              <span className="ntrot">{t.rot}</span>
              <span className="ntchaves">
                <Chave
                  id={'nt-push-' + t.k}
                  ligado={escolhas['push.' + t.k] !== false}
                  rotulo="Notificação"
                  contexto={t.rot}
                  muda={(v) => muda('push.' + t.k, v)}
                />
                {t.email && (
                  <Chave
                    id={'nt-email-' + t.k}
                    ligado={escolhas['email.' + t.k] !== false}
                    rotulo="E-mail"
                    contexto={t.rot}
                    desligado={!temEmail || semEnvio}
                    muda={(v) => muda('email.' + t.k, v)}
                  />
                )}
              </span>
            </li>
          ))}
        </ul>
        {!semEnvio && !temEmail && (
          <p className="sm muted m0">
            Para receber por e-mail, ponha um e-mail confirmado em{' '}
            <a className="dourado" href="#/configuracoes/conta">
              Conta
            </a>
            .
          </p>
        )}
      </div>
    </>
  )
}
