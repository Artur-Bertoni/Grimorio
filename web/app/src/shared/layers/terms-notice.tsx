import { doSite } from '@/shared/i18n/site'
import { t as traduz, localeAgora } from '@/shared/i18n/i18n'
import { useEffect, useState } from 'react'
import { TEXTOS_LEGAIS } from 'virtual:novidades'
import { api, mensagemDeErro } from '@/shared/lib/api'
import { lojaApp, useApp } from '@/shared/state/state'
import { aviso, janela } from './layers'

function inicioDoDia(d: string): number {
  const t = Date.parse(d + 'T00:00:00-03:00')
  return Number.isFinite(t) ? t : 0
}

export function precisaAceitarDeNovo(aceitoEm: number | null | undefined): boolean {
  const limite = Math.max(inicioDoDia(TEXTOS_LEGAIS.privacidade), inicioDoDia(TEXTOS_LEGAIS.termos))
  if (!limite) return false
  return !aceitoEm || aceitoEm < limite
}

function dataBonita(d: string): string {
  const t = inicioDoDia(d)
  return t ? new Date(t).toLocaleDateString(localeAgora(), { timeZone: 'America/Sao_Paulo' }) : ''
}

function Corpo({ feito }: Readonly<{ feito: () => void }>) {
  const [ocupado, setOcupado] = useState(false)
  async function aceita(): Promise<void> {
    setOcupado(true)
    try {
      await api('/api/eu/aceite', { method: 'POST' })
      lojaApp.set((e) => ({ eu: e.eu ? { ...e.eu, termosAceitosEm: Date.now() } : e.eu }))
      feito()
      aviso(traduz('Obrigado! Pode seguir.'), 'ok')
    } catch (e) {
      aviso(mensagemDeErro(e), 'erro')
      setOcupado(false)
    }
  }
  function sai(): void {
    api('/api/logout', { method: 'POST' })
      .catch(() => undefined)
      .finally(() => {
        location.href = doSite('/login')
      })
  }
  return (
    <div className="termosnovos">
      <p>
        {traduz(
          'A política de privacidade e os termos de uso do Grimório mudaram. Leia o que mudou e aceite para continuar usando.',
        )}
      </p>
      <ul className="termoslinks">
        <li>
          <a className="dourado" href={doSite('/privacidade')} target="_blank" rel="noopener">
            {traduz('Política de privacidade')}
          </a>
          <span className="sm muted">
            {' · ' + traduz('atualizada em {{dataBonita}}', { dataBonita: dataBonita(TEXTOS_LEGAIS.privacidade) })}
          </span>
        </li>
        <li>
          <a className="dourado" href={doSite('/termos')} target="_blank" rel="noopener">
            {traduz('Termos de uso')}
          </a>
          <span className="sm muted">
            {' · ' + traduz('atualizados em {{dataBonita}}', { dataBonita: dataBonita(TEXTOS_LEGAIS.termos) })}
          </span>
        </li>
      </ul>
      <div className="linha fim">
        <button type="button" className="btn fant m" id="tnSair" onClick={sai}>
          {traduz('Sair')}
        </button>
        <button type="button" className="btn" id="tnAceito" disabled={ocupado} onClick={() => void aceita()}>
          {traduz('Li e aceito')}
        </button>
      </div>
    </div>
  )
}

export function NovoAceiteDosTermos() {
  const uid = useApp((e) => e.eu?.id ?? null)
  const aceitoEm = useApp((e) => e.eu?.termosAceitosEm)
  const precisa = uid !== null && precisaAceitarDeNovo(aceitoEm)
  useEffect(() => {
    if (!precisa) return
    let fechou = false
    const j = janela(traduz('Atualizamos os termos'), () => <Corpo feito={() => fechaJa()} />, {
      travada: true,
      firme: true,
      classe: 'termossheet',
      foco: '#tnAceito',
    })
    function fechaJa(): void {
      if (fechou) return
      fechou = true
      j.forca()
    }
    return fechaJa
  }, [precisa])
  return null
}
