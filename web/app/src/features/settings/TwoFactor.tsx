import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useState } from 'react'
import { Campo } from '@/shared/ui/page'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { recarregaSessao, useApp } from '@/shared/state/state'
import { focar } from '@/shared/layers/focus'
import { aviso } from '@/shared/layers/layers'
import { FormDaConta } from './account-form'

type Preparo = { segredo: string; uri: string; qr: string }

function grupos(segredo: string): string {
  return segredo.replace(/(.{4})/g, '$1 ').trim()
}

export function DuasEtapas() {
  const ligada = useApp((e) => e.eu?.duasEtapas === true)
  const [preparo, setPreparo] = useState<Preparo | null>(null)
  const [codigo, setCodigo] = useState('')
  const [senha, setSenha] = useState('')
  const [erros, setErros] = useState<Record<string, string>>({})
  const [ocupado, setOcupado] = useState(false)

  function erro(id: string, msg: string): void {
    setErros({ [id]: msg })
    requestAnimationFrame(() => focar(document.getElementById(id)))
  }

  async function faz(passo: () => Promise<void>): Promise<void> {
    setErros({})
    setOcupado(true)
    try {
      await passo()
    } finally {
      setOcupado(false)
    }
  }

  function comecar(): void {
    faz(async () => {
      try {
        setPreparo(await api<Preparo>('/api/admin/duas-etapas/iniciar', { method: 'POST' }))
        setCodigo('')
        requestAnimationFrame(() => focar(document.getElementById('deCodigo')))
      } catch (e) {
        aviso(mensagemDeErro(e), 'erro')
      }
    }).catch(() => undefined)
  }

  function confirmar(): void {
    if (!/^\d{6}$/.test(codigo.replace(/\s/g, ''))) {
      erro('deCodigo', t('Escreva os 6 números que o app mostra.'))
      return
    }
    faz(async () => {
      try {
        await api('/api/admin/duas-etapas/confirmar', { method: 'POST', body: { codigo } })
        setPreparo(null)
        setCodigo('')
        await recarregaSessao().catch(() => undefined)
        aviso(t('Duas etapas ligadas'), 'ok')
      } catch (e) {
        erro('deCodigo', mensagemDeErro(e))
      }
    }).catch(() => undefined)
  }

  function desligar(): void {
    if (!senha) {
      erro('deSenha', t('Escreva a senha atual.'))
      return
    }
    if (!/^\d{6}$/.test(codigo.replace(/\s/g, ''))) {
      erro('deCodigo2', t('Escreva os 6 números que o app mostra.'))
      return
    }
    faz(async () => {
      try {
        await api('/api/admin/duas-etapas/desligar', { method: 'POST', body: { senha, codigo } })
        setSenha('')
        setCodigo('')
        await recarregaSessao().catch(() => undefined)
        aviso(t('Duas etapas desligadas'), 'ok')
      } catch (e) {
        erro('deSenha', mensagemDeErro(e))
      }
    }).catch(() => undefined)
  }

  if (ligada) {
    return (
      <FormDaConta titulo="deT">
        <h3 className="flb" id="deT">
          {t('Verificação em duas etapas')}
        </h3>
        <p className="sm muted">
          {t('Ligada: para entrar, além da senha, a conta pede o código do app autenticador.')}
        </p>
        <div className="fgrid">
          <Campo
            id="deSenha"
            className="fc fc-p"
            rotulo={t('Senha atual')}
            tipo="password"
            auto="current-password"
            valor={senha}
            erro={erros.deSenha}
            muda={setSenha}
          />
          <Campo
            id="deCodigo2"
            className="fc fc-p"
            rotulo={t('Código do app')}
            auto="one-time-code"
            max={8}
            valor={codigo}
            erro={erros.deCodigo2}
            muda={setCodigo}
            aoEnter={desligar}
          />
        </div>
        <div className="linha">
          <button
            type="button"
            className="btn dang m"
            id="deDesliga"
            disabled={ocupado}
            aria-busy={ocupado || undefined}
            onClick={desligar}
          >
            {t('Desligar as duas etapas')}
          </button>
        </div>
      </FormDaConta>
    )
  }

  return (
    <section className="fld form" aria-labelledby="deT" data-monta>
      <h3 className="flb" id="deT">
        {t('Verificação em duas etapas')}
      </h3>
      <p className="sm muted">{t('Além da senha, a conta passa a pedir o código de um app autenticador ao entrar.')}</p>
      {preparo ? (
        <>
          <ol className="sm passos2e">
            <li>{t('No app autenticador, leia o QR ou escreva a chave.')}</li>
            <li>{t('Escreva abaixo o código de 6 números que ele mostrar.')}</li>
          </ol>
          <img
            className="qr2e"
            src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(preparo.qr)}
            alt={t('QR para o app autenticador')}
          />
          <p className="sm">
            {frase(t('Chave: <1>{{grupos}}</1>', { grupos: grupos(preparo.segredo) }), [
              (x) => <code className="quebra chave2e">{x}</code>,
            ])}
          </p>
          <div className="fgrid">
            <Campo
              id="deCodigo"
              className="fc fc-p"
              rotulo={t('Código do app')}
              auto="one-time-code"
              max={8}
              valor={codigo}
              erro={erros.deCodigo}
              muda={setCodigo}
              aoEnter={confirmar}
            />
          </div>
          <div className="linha">
            <button
              type="button"
              className="btn sec m"
              id="deConfirma"
              disabled={ocupado}
              aria-busy={ocupado || undefined}
              onClick={confirmar}
            >
              {t('Confirmar')}
            </button>
            <button
              type="button"
              className="btn fant m"
              id="deCancela"
              onClick={() => {
                setPreparo(null)
                setErros({})
              }}
            >
              {t('Cancelar')}
            </button>
          </div>
        </>
      ) : (
        <div className="linha">
          <button
            type="button"
            className="btn sec m"
            id="deLiga"
            disabled={ocupado}
            aria-busy={ocupado || undefined}
            onClick={comecar}
          >
            {t('Ligar as duas etapas')}
          </button>
        </div>
      )}
    </section>
  )
}
