import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect, useRef, type CSSProperties } from 'react'
import { criaLoja, useLoja, type Loja } from '@/shared/state/store'
import { som } from '@/motion/sounds'
import { focar } from './focus'
import { anunciar, janela, mudaJanela } from './layers'

type TipoFim = 'ok' | 'erro' | 'aviso'

type Estado = { texto: string; fr: number | null; fim: { msg: string; tipo: TipoFim; erros: string[] } | null }

type Tarefa = {
  passo: (texto: string | null, fracao: number | null) => void
  envio: (texto: string, depois?: string) => (fracao: number) => void
  fim: (msg: string, tipo?: TipoFim, erros?: string[] | null, depois?: () => void) => void
}

const TITULO_DO_FIM: Record<TipoFim, string> = {
  get ok() {
    return traduz('Pronto')
  },
  get erro() {
    return traduz('Não deu certo')
  },
  get aviso() {
    return traduz('Terminou, com falhas')
  },
}

let ativas = 0

addEventListener('beforeunload', (e) => {
  if (ativas > 0) e.preventDefault()
})

function CorpoTarefa({ loja, titulo, fechar }: Readonly<{ loja: Loja<Estado>; titulo: string; fechar: () => void }>) {
  const { texto, fr, fim } = useLoja(loja, (e) => e)
  const ok = useRef<HTMLButtonElement>(null)
  const pct = fr === null ? null : Math.max(0, Math.min(100, Math.round(fr * 100)))

  useEffect(() => {
    if (fim) focar(ok.current)
  }, [fim])

  if (fim) {
    return (
      <div className="tarefa" data-fim>
        <p className="tarefafim">{fim.msg}</p>
        {fim.erros.length > 0 && (
          <ul className="sm muted tarefaerros">
            {fim.erros.map((e, i) => (
              <li key={e + i}>{e}</li>
            ))}
          </ul>
        )}
        <div className="formft">
          <span className="esp" />
          <button ref={ok} type="button" className="btn" data-ok onClick={fechar}>
            {traduz('Ok')}
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="tarefa">
      <div data-andando>
        <p className="tarefatx" aria-live="polite">
          {texto}
        </p>
        <div
          className="tarefatrilho"
          data-indef={pct === null ? '' : undefined}
          style={{ '--pc': pct ?? 0 } as CSSProperties}
        >
          {pct === null ? (
            <progress className="tarefabar" max={100} aria-label={titulo} data-bar tabIndex={-1} />
          ) : (
            <progress className="tarefabar" max={100} value={pct} aria-label={titulo} data-bar tabIndex={-1} />
          )}
          <span className="tarefaponta" aria-hidden="true" />
        </div>
        <p className="sm muted tarefapct">{pct === null ? '' : pct + '%'}</p>
        <p className="sm muted m0">{traduz('Espere terminar antes de sair desta tela ou fechar a página.')}</p>
      </div>
    </div>
  )
}

export function tarefaLonga(titulo: string, texto = traduz('Começando…')): Tarefa {
  const loja = criaLoja<Estado>({ texto, fr: null, fim: null })
  ativas += 1
  let acabou = false
  const j = janela(titulo, (fechar) => <CorpoTarefa loja={loja} titulo={titulo} fechar={fechar} />, {
    travada: true,
    firme: true,
    classe: 'tarefasheet',
    foco: '[data-bar]',
  })
  const h: Tarefa = {
    passo(t, fracao) {
      if (acabou) return
      loja.set((e) => ({ texto: t ?? e.texto, fr: fracao }))
    },
    envio(t, depois) {
      return (fracao) => {
        if (fracao >= 1) h.passo(depois ?? traduz('Arquivo enviado. Processando…'), null)
        else h.passo(t, fracao)
      }
    },
    fim(msg, tipoPedido, erros, depois) {
      const tipo = tipoPedido ?? 'ok'
      if (acabou) return
      acabou = true
      ativas -= 1
      loja.set({ fim: { msg, tipo, erros: erros ?? [] } })
      mudaJanela(j.id, { titulo: TITULO_DO_FIM[tipo], o: { travada: false, firme: false, aoFechar: depois } })
      anunciar(msg, tipo === 'erro')
      som(tipo === 'erro' ? 'fecha' : 'abre')
    },
  }
  return h
}
