import { frase } from '@/shared/i18n/phrase'
import { useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { aviso, avisoAcao } from '@/shared/layers/layers'
import { navega } from '@/shared/navigation/navigation'
import { t } from '@/shared/i18n/i18n'
import { recarregaSessao, useApp } from '@/shared/state/state'
import { desligaPush, estadoPush, ligaPush, type EstadoPush } from '@/features/social/push'

const DICA_PUSH: Record<EstadoPush, string> = {
  get 'sem-suporte'() {
    return t('Este navegador não mostra notificações. No iPhone, instale o Grimório na tela de início primeiro.')
  },
  get negado() {
    return t('As notificações estão bloqueadas para este site. Libere nas permissões do navegador e volte aqui.')
  },
  get ligado() {
    return t('Pedidos para entrar nas suas campanhas, pedidos de amizade e mensagens chegam mesmo com o site fechado.')
  },
  get desligado() {
    return t('Pedidos para entrar nas suas campanhas, pedidos de amizade e mensagens chegam mesmo com o site fechado.')
  },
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
              if (novo === 'ligado') aviso(t('Notificações ligadas neste aparelho'), 'ok')
              else if (novo === 'negado') aviso(t('O navegador bloqueou as notificações.'), 'aviso')
              else if (!liga) aviso(t('Notificações desligadas neste aparelho'), 'ok')
            })
            .catch(() => aviso(t('Não consegui ligar as notificações agora.'), 'erro'))
            .finally(() => setOcupado(false))
        }}
      />
      <span>{t('Notificações neste aparelho')}</span>
      <span className="dica" id="pvPushD">
        {DICA_PUSH[estado]}
      </span>
    </label>
  )
}

type Tipo = { k: string; rot: string; email?: boolean }

const TIPOS: Tipo[] = [
  {
    k: 'pedido',
    get rot() {
      return t('Pedidos para entrar nas suas campanhas')
    },
    email: true,
  },
  {
    k: 'decidido',
    get rot() {
      return t('Resposta aos seus pedidos de entrada')
    },
    email: true,
  },
  {
    k: 'sessao',
    get rot() {
      return t('Datas das sessões: marcada, remarcada e chegando')
    },
    email: true,
  },
  {
    k: 'amizade',
    get rot() {
      return t('Pedidos de amizade')
    },
  },
  {
    k: 'mensagem',
    get rot() {
      return t('Mensagens de amigos')
    },
  },
  {
    k: 'grupo',
    get rot() {
      return t('Mensagens nos grupos')
    },
  },
  {
    k: 'festa',
    get rot() {
      return t('Datas festivas e os temas que abrem com elas')
    },
    email: true,
  },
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

  function semEmail(): void {
    const falta = eu?.email ? t('Confirme o seu e-mail para receber por ele.') : t('Sua conta ainda não tem e-mail.')
    avisoAcao(
      falta,
      eu?.email ? t('Confirmar o e-mail') : t('Adicionar um e-mail'),
      () => navega({ tela: 'configuracoes', sub: 'conta' }),
      { tipo: 'aviso', duracao: 9000 },
    )
  }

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
        <h3 className="flb">{t('Neste aparelho')}</h3>
        <NesteAparelho />
      </div>
      <div className="fld form" data-monta>
        <h3 className="flb" id="ntTiposT">
          {t('O que avisar')}
        </h3>
        <ul className="ntlista">
          {TIPOS.map((tipo) => (
            <li key={tipo.k} className="ntlinha" data-nt={tipo.k}>
              <span className="ntrot">{tipo.rot}</span>
              <span className="ntchaves">
                <Chave
                  id={'nt-push-' + tipo.k}
                  ligado={escolhas['push.' + tipo.k] !== false}
                  rotulo={t('Notificação')}
                  contexto={tipo.rot}
                  muda={(v) => muda('push.' + tipo.k, v)}
                />
                {tipo.email && (
                  <Chave
                    id={'nt-email-' + tipo.k}
                    ligado={temEmail && escolhas['email.' + tipo.k] !== false}
                    rotulo={t('E-mail')}
                    contexto={tipo.rot}
                    desligado={semEnvio}
                    muda={(v) => (temEmail ? muda('email.' + tipo.k, v) : semEmail())}
                  />
                )}
              </span>
            </li>
          ))}
        </ul>
        {!semEnvio && !temEmail && (
          <p className="sm muted m0">
            {frase(t('Para receber por e-mail, ponha um e-mail confirmado em <1>Conta</1>.'), [
              (x) => (
                <a className="dourado" href="#/configuracoes/conta">
                  {x}
                </a>
              ),
            ])}
          </p>
        )}
      </div>
    </>
  )
}
