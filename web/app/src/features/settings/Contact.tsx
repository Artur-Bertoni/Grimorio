import { useEffect, useState } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { recarregaSessao, useApp } from '@/shared/state/state'
import { focar } from '@/shared/layers/focus'
import { aviso } from '@/shared/layers/layers'
import { Campo } from '@/shared/ui/page'
import { FormDaConta } from './account-form'

const ROTULOS = { discord: 'Discord', google: 'Google' } as const

function voltas(r: string): Record<string, [string, 'ok' | 'erro' | 'aviso']> {
  return {
    ligado: [r + ' ligado à conta.', 'ok'],
    'em-uso': ['Esse ' + r + ' já está ligado a outra conta.', 'erro'],
    cancelado: ['Você cancelou no ' + r + '. Nada mudou.', 'aviso'],
    vencido: ['O pedido demorou demais. Tente de novo.', 'erro'],
    erro: ['O ' + r + ' não respondeu. Tente de novo.', 'erro'],
    fora: ['Entrar com o ' + r + ' não está disponível agora.', 'aviso'],
  }
}

function avisoDaVolta(): void {
  const p = new URLSearchParams(location.search)
  for (const [nome, r] of Object.entries(ROTULOS)) {
    const v = p.get(nome)
    if (!v) continue
    p.delete(nome)
    const q = p.toString()
    history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash)
    const m = voltas(r)[v]
    if (m) aviso(m[0], m[1])
  }
}

async function desligaFora(nome: keyof typeof ROTULOS): Promise<void> {
  try {
    await api('/api/' + nome, { method: 'DELETE' })
    await recarregaSessao().catch(() => undefined)
    aviso(ROTULOS[nome] + ' desligado da conta.', 'ok')
  } catch (e) {
    aviso(mensagemDeErro(e), 'erro')
  }
}

export function ContatoDaConta() {
  const eu = useApp((e) => e.eu)
  const [telefone, setTelefone] = useState(eu?.telefone ?? '')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState('')

  useEffect(avisoDaVolta, [])

  async function salvaTelefone(): Promise<void> {
    setErro('')
    setOcupado('tel')
    try {
      const r = await api<{ telefone: string }>('/api/perfil', { method: 'PUT', body: { telefone: telefone.trim() } })
      setTelefone(r.telefone)
      await recarregaSessao().catch(() => undefined)
      aviso(r.telefone ? 'Telefone salvo' : 'Telefone tirado da conta', 'ok')
    } catch (e) {
      setErro(mensagemDeErro(e))
      requestAnimationFrame(() => focar(document.getElementById('cnTel')))
    } finally {
      setOcupado('')
    }
  }

  async function desliga(): Promise<void> {
    setOcupado('discord')
    await desligaFora('discord')
    setOcupado('')
  }

  const discord = eu?.discord
  return (
    <FormDaConta titulo="cnContatoT">
      <h3 className="flb" id="cnContatoT">
        Contato
      </h3>
      <p className="sm muted m0">Só amigos e quem divide mesa com você veem, para chamar fora do Grimório.</p>
      <div className="fgrid">
        <Campo
          id="cnTel"
          className="fc fc-m"
          rotulo="WhatsApp"
          tipo="tel"
          auto="tel"
          valor={telefone}
          dica="Com DDD, como 11 91234-5678. De fora do Brasil, comece com + e o código do país."
          erro={erro || undefined}
          muda={setTelefone}
          aoEnter={() => {
            salvaTelefone().catch(() => undefined)
          }}
        />
      </div>
      <div className="linha">
        <button
          type="button"
          className="btn sec m"
          id="cnTelOk"
          disabled={ocupado === 'tel'}
          aria-busy={ocupado === 'tel' || undefined}
          onClick={() => {
            salvaTelefone().catch(() => undefined)
          }}
        >
          Salvar o WhatsApp
        </button>
      </div>
      {(discord || eu?.discordDisponivel) && (
        <div className="cndiscord" id="cnDiscord">
          <span className="frotx">Discord</span>
          {discord ? (
            <p className="sm m0">
              Ligado como <b>{discord.nome || 'sua conta'}</b>.{' '}
              {eu?.semSenha
                ? 'Para desligar, crie uma senha antes: é ela que vai abrir a conta.'
                : 'Você também entra no Grimório por ele.'}
            </p>
          ) : (
            <p className="sm m0 muted">Ligue para entrar com o Discord e para a mesa chamar você por lá.</p>
          )}
          <div className="linha">
            {discord ? (
              <button
                type="button"
                className="btn sec m"
                id="cnDiscordSai"
                disabled={eu?.semSenha || ocupado === 'discord'}
                onClick={() => {
                  desliga().catch(() => undefined)
                }}
              >
                Desligar o Discord
              </button>
            ) : (
              <a className="btn sec m" id="cnDiscordLiga" href="/api/discord/ligar">
                Ligar o Discord
              </a>
            )}
          </div>
        </div>
      )}
    </FormDaConta>
  )
}

export function GoogleDaConta() {
  const eu = useApp((e) => e.eu)
  const [ocupado, setOcupado] = useState(false)
  const google = eu?.google
  if (!google && !eu?.googleDisponivel) return null
  return (
    <FormDaConta titulo="cnGoogleT">
      <h3 className="flb" id="cnGoogleT">
        Google
      </h3>
      <div className="cndiscord" id="cnGoogle">
        {google ? (
          <p className="sm m0">
            Ligado como <b>{google.nome || 'sua conta'}</b>.{' '}
            {eu?.semSenha
              ? 'Para desligar, crie uma senha antes: é ela que vai abrir a conta.'
              : 'Você também entra no Grimório por ele.'}
          </p>
        ) : (
          <p className="sm m0 muted">
            Ligue para entrar com o Google, sem digitar a senha. Se a conta ainda não tem e-mail, ela passa a usar o do
            Google.
          </p>
        )}
        <div className="linha">
          {google ? (
            <button
              type="button"
              className="btn sec m"
              id="cnGoogleSai"
              disabled={eu?.semSenha || ocupado}
              onClick={() => {
                setOcupado(true)
                void desligaFora('google').finally(() => setOcupado(false))
              }}
            >
              Desligar o Google
            </button>
          ) : (
            <a className="btn sec m" id="cnGoogleLiga" href="/api/google/ligar">
              Ligar o Google
            </a>
          )}
        </div>
      </div>
    </FormDaConta>
  )
}
