import { doSite } from '@/shared/i18n/site'
import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useState } from 'react'
import { navega } from '@/shared/navigation/navigation'
import { Campo } from '@/shared/ui/page'
import { api, ErroApi, mensagemDeErro } from '@/shared/lib/api'
import { recarregaSessao, useApp, useVocab } from '@/shared/state/state'
import { confirmar } from '@/shared/layers/confirm'
import { focar } from '@/shared/layers/focus'
import { aviso } from '@/shared/layers/layers'
import { formulario } from '@/shared/forms/form'
import { ConquistasDaConta } from '@/features/social/achievements'
import { ContatoDaConta, GoogleDaConta } from './Contact'
import { FormDaConta } from './account-form'
import { ColunaComPrevia } from './column-preview'
import { campoDaSenhaAtual } from './password'
import { PerfilDaConta, PreviaDoPerfil, usePerfilProprio } from './Profile'

function pareceEmail(em: string): boolean {
  const a = em.indexOf('@')
  if (a < 1 || em.includes('@', a + 1) || /\s/.test(em)) return false
  return em.slice(a + 2, -1).includes('.')
}

type Erros = Record<string, string>

function sair(): void {
  api('/api/logout', { method: 'POST' })
    .catch(() => undefined)
    .finally(() => {
      location.href = doSite('/login')
    })
}

export function Conta({ cid, mestre }: Readonly<{ cid: number | null; mestre: boolean }>) {
  const { V, vmin } = useVocab()
  const eu = useApp((e) => e.eu)
  const [nome, setNome] = useState(eu?.nome ?? '')
  const [email, setEmail] = useState(eu?.email ?? '')
  const [senhaEmail, setSenhaEmail] = useState('')
  const [erros, setErros] = useState<Erros>({})
  const [ocupado, setOcupado] = useState('')
  const perfil = usePerfilProprio()

  function reenvia(): void {
    setOcupado('confirma')
    api('/api/perfil/email/confirmar', { method: 'POST' })
      .then(() => aviso(t('Mandamos o link de novo. Confira a caixa de entrada.'), 'ok'))
      .catch((e: unknown) => aviso(mensagemDeErro(e), 'erro'))
      .finally(() => setOcupado(''))
  }

  function erro(id: string, msg: string): void {
    setErros({ [id]: msg })
    requestAnimationFrame(() => focar(document.getElementById(id)))
  }

  const trocaEmail = email.trim().toLowerCase() !== (eu?.email ?? '').toLowerCase()
  const semSenha = eu?.semSenha === true

  async function grava(
    qual: string,
    corpo: Record<string, string>,
    ok: string,
    campo: string | ((e: unknown) => string),
  ): Promise<void> {
    setErros({})
    setOcupado(qual)
    try {
      await api('/api/perfil', { method: 'PUT', body: corpo })
      await recarregaSessao().catch(() => undefined)
      aviso(ok, 'ok')
      if (qual === 'email') setSenhaEmail('')
    } catch (e) {
      if (qual === 'nome') aviso(mensagemDeErro(e), 'erro')
      else erro(typeof campo === 'string' ? campo : campo(e), mensagemDeErro(e))
    } finally {
      setOcupado('')
    }
  }

  function salvaNome(): void {
    const n = nome.trim()
    if (!n) {
      erro('cnNome', t('Escreva um nome.'))
      return
    }
    grava('nome', { nome: n }, t('Nome salvo'), 'cnNome').catch(() => undefined)
  }

  function salvaEmail(): void {
    const em = email.trim()
    if (em && !pareceEmail(em)) {
      erro('cnEmail', t('Esse e-mail parece errado.'))
      return
    }
    if (trocaEmail && !semSenha && !senhaEmail) {
      erro('cnEmailSenha', t('Escreva a senha atual.'))
      return
    }
    grava('email', { email: em, senhaAtual: senhaEmail }, em ? t('E-mail salvo') : t('E-mail tirado da conta'), (e) =>
      e instanceof ErroApi && e.status === 403 ? 'cnEmailSenha' : 'cnEmail',
    ).catch(() => undefined)
  }

  function trocaLogin(origem: Element): void {
    formulario(
      t('Alterar o login'),
      [
        {
          k: 'login',
          rot: t('Login novo'),
          obrig: true,
          larg: 'g',
          auto: 'username',
          dica: t(
            'De 3 a 40 caracteres: letras, números, ponto, hífen ou sublinhado. Seus amigos passam a te achar por ele.',
          ),
          valida: (v) =>
            /^[a-z0-9._-]{3,40}$/i.test(String(v ?? '').trim())
              ? ''
              : t('Use de 3 a 40 letras, números, ponto, hífen ou sublinhado.'),
        },
        ...(semSenha ? [] : [campoDaSenhaAtual()]),
      ],
      { login: eu?.login ?? '', atual: '' },
      {
        espera: true,
        origem,
        rotSalvar: t('Trocar o login'),
        rotOcupado: t('Trocando…'),
        salvar: async (c) => {
          await api('/api/perfil/login', {
            method: 'PUT',
            body: { login: String(c.login).trim(), senhaAtual: c.atual },
          })
          await recarregaSessao().catch(() => undefined)
          aviso(t('Login trocado'), 'ok')
        },
      },
    )
  }

  async function saiDaCampanha(): Promise<void> {
    if (cid === null) return
    const sim = await confirmar(t('Você perde o acesso até receber outro convite.'), {
      titulo: t('Sair desta {{x}}?', { x: V('campanha').toLowerCase() }),
      sim: t('Sair'),
    })
    if (!sim) return
    try {
      await api('/api/campanhas/' + cid + '/sair', { method: 'POST' })
      navega({ tela: 'campanhas' })
      recarregaSessao().catch(() => undefined)
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
    }
  }

  const botao = (qual: string, rotulo: string, faz: () => void, id: string) => (
    <div className="linha">
      <button
        type="button"
        className="btn sec m"
        id={id}
        disabled={ocupado === qual}
        aria-busy={ocupado === qual || undefined}
        onClick={faz}
      >
        {rotulo}
      </button>
    </div>
  )

  return (
    <ColunaComPrevia
      rotulo={t('Como os outros veem você')}
      previa={
        <>
          <PreviaDoPerfil r={perfil.r} />
          <ConquistasDaConta />
        </>
      }
    >
      <section className="fld form" aria-labelledby="cnNomeT" data-monta>
        <h3 className="flb" id="cnNomeT">
          {t('Nome na mesa')}
        </h3>
        <div className="linha" id="cnLogin">
          <p className="sm muted m0">
            {frase(t('Login <1>{{login}}</1>', { login: eu?.login ?? '?' }), [(x) => <b className="dourado">{x}</b>])}
          </p>
          <button type="button" className="btn fant m" id="cnTrocaLogin" onClick={(e) => trocaLogin(e.currentTarget)}>
            {t('Alterar o login')}
          </button>
        </div>
        <div className="fgrid">
          <Campo
            id="cnNome"
            className="fc fc-m"
            rotulo={t('Como a mesa te vê')}
            valor={nome}
            auto="name"
            erro={erros.cnNome}
            muda={setNome}
            aoEnter={salvaNome}
          />
        </div>
        {botao('nome', t('Salvar o nome'), salvaNome, 'cnNomeOk')}
      </section>
      <PerfilDaConta r={perfil.r} setR={perfil.setR} />
      <ContatoDaConta />
      <GoogleDaConta />
      <FormDaConta titulo="cnEmailT">
        <h3 className="flb" id="cnEmailT">
          {t('E-mail')}
        </h3>
        <div className="fgrid">
          <Campo
            id="cnEmail"
            className="fc fc-m"
            rotulo={t('E-mail')}
            tipo="email"
            auto="email"
            sensivel
            valor={email}
            dica={t(
              'Para recuperar a senha e receber os pedidos de entrada nas suas campanhas abertas. Ninguém da mesa vê.',
            )}
            erro={erros.cnEmail}
            muda={setEmail}
            aoEnter={salvaEmail}
          />
          {trocaEmail && !semSenha && (
            <Campo
              id="cnEmailSenha"
              className="fc fc-p"
              rotulo={t('Senha atual')}
              tipo="password"
              auto="current-password"
              valor={senhaEmail}
              erro={erros.cnEmailSenha}
              muda={setSenhaEmail}
              aoEnter={salvaEmail}
            />
          )}
        </div>
        {eu?.email && !trocaEmail && eu.envioEmail && (
          <p className="sm m0 cnconfirma" id="cnConfirma">
            {eu.emailConfirmado ? (
              <span className="chip g">{t('Confirmado')}</span>
            ) : (
              <>
                {frase(t('<1>falta confirmar</1> Abra o link que mandamos para esse e-mail.'), [
                  (x) => <span className="chip">{x}</span>,
                ])}{' '}
                <button type="button" className="btn fant m" disabled={ocupado === 'confirma'} onClick={reenvia}>
                  {t('Mandar de novo')}
                </button>
              </>
            )}
          </p>
        )}
        {botao('email', t('Salvar o e-mail'), salvaEmail, 'cnEmailOk')}
      </FormDaConta>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Sair')}</span>
        <div className="addrow">
          {cid !== null && !mestre && (
            <button
              type="button"
              className="btn sec"
              id="mSaiCamp"
              onClick={() => {
                saiDaCampanha().catch(() => undefined)
              }}
            >
              {t('Sair desta {{campanha}}', { campanha: vmin('campanha') })}
            </button>
          )}
          <button type="button" className="btn sec" id="mSair" onClick={sair}>
            {t('Sair da conta')}
          </button>
        </div>
      </div>
    </ColunaComPrevia>
  )
}
