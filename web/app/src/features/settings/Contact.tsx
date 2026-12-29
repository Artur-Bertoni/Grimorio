import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { recarregaSessao, useApp } from '@/shared/state/state'
import { focar } from '@/shared/layers/focus'
import { aviso } from '@/shared/layers/layers'
import { LogoDiscord, LogoGoogle } from '@/shared/ui/icons'
import { FormDaConta } from './account-form'
import type { Telefone } from './phone-field'

const CampoTelefone = lazy(() => import('./phone-field'))

const ROTULOS = { discord: 'Discord', google: 'Google' } as const

type Exibicao = { mostraWhatsapp?: boolean; mostraDiscord?: boolean; mostraGoogle?: boolean }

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

async function gravaExibicao(e: Exibicao): Promise<void> {
  try {
    await api('/api/perfil', { method: 'PUT', body: e })
    await recarregaSessao().catch(() => undefined)
  } catch (err) {
    aviso(mensagemDeErro(err), 'erro')
  }
}

function MostrarNoPerfil({
  id,
  ligado,
  muda,
  children,
}: Readonly<{ id: string; ligado: boolean; muda: (v: boolean) => void; children: ReactNode }>) {
  return (
    <label className="sw">
      <input type="checkbox" role="switch" id={id} checked={ligado} onChange={(e) => muda(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

function TituloDeFora({ logo, nome }: Readonly<{ logo: ReactNode; nome: string }>) {
  return (
    <span className="frotx fora-tit">
      {logo}
      {nome}
    </span>
  )
}

export function ContatoDaConta() {
  const eu = useApp((e) => e.eu)
  const [tel, setTel] = useState<Telefone>({ e164: eu?.telefone ?? '', valido: true })
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState('')

  useEffect(avisoDaVolta, [])

  async function salvaTelefone(): Promise<void> {
    setErro('')
    if (!tel.valido) {
      setErro('Esse número parece incompleto para o país escolhido.')
      requestAnimationFrame(() => focar(document.getElementById('cnTel')))
      return
    }
    setOcupado('tel')
    try {
      const r = await api<{ telefone: string }>('/api/perfil', { method: 'PUT', body: { telefone: tel.e164 } })
      await recarregaSessao().catch(() => undefined)
      aviso(r.telefone ? 'WhatsApp salvo' : 'WhatsApp tirado da conta', 'ok')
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
        <Suspense fallback={null}>
          <CampoTelefone
            guardado={eu?.telefone ?? ''}
            muda={setTel}
            erro={erro || undefined}
            aoEnter={() => {
              salvaTelefone().catch(() => undefined)
            }}
          />
        </Suspense>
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
      {eu?.telefone ? (
        <MostrarNoPerfil
          id="cnMostraTel"
          ligado={eu.mostraWhatsapp !== false}
          muda={(v) => void gravaExibicao({ mostraWhatsapp: v })}
        >
          Mostrar o WhatsApp no perfil
        </MostrarNoPerfil>
      ) : null}
      {(discord || eu?.discordDisponivel) && (
        <div className="cndiscord" id="cnDiscord">
          <TituloDeFora logo={<LogoDiscord />} nome="Discord" />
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
          {discord && (
            <MostrarNoPerfil
              id="cnMostraDiscord"
              ligado={eu?.mostraDiscord !== false}
              muda={(v) => void gravaExibicao({ mostraDiscord: v })}
            >
              Mostrar o Discord no perfil
            </MostrarNoPerfil>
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
              <a className="btn sec m fora-btn" id="cnDiscordLiga" href="/api/discord/ligar">
                <LogoDiscord />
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
      <h3 className="flb fora-tit" id="cnGoogleT">
        <LogoGoogle />
        Google
      </h3>
      <div className="cndiscord" id="cnGoogle">
        {google ? (
          <p className="sm m0">
            Ligado como <b>{google.nome || 'sua conta'}</b>
            {google.email ? <> ({google.email})</> : null}.{' '}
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
        {google && (
          <>
            <MostrarNoPerfil
              id="cnMostraGoogle"
              ligado={!!eu?.mostraGoogle}
              muda={(v) =>
                void gravaExibicao({ mostraGoogle: v }).then(() => {
                  if (v && !google.email) location.href = '/api/google/ligar'
                })
              }
            >
              Mostrar o e-mail do Google no perfil
            </MostrarNoPerfil>
            {eu?.mostraGoogle && !google.email ? (
              <p className="sm m0 muted">
                Ainda não sabemos o e-mail dessa conta Google.{' '}
                <a className="dourado" href="/api/google/ligar" id="cnGoogleEmail">
                  Buscar no Google
                </a>
              </p>
            ) : null}
          </>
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
            <a className="btn sec m fora-btn" id="cnGoogleLiga" href="/api/google/ligar">
              <LogoGoogle />
              Ligar o Google
            </a>
          )}
        </div>
      </div>
    </FormDaConta>
  )
}
