import { useEffect, useRef, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { api } from '@/shared/lib/api'
import { paginaInicial } from '@/shared/state/pages'
import { focar } from '@/shared/layers/focus'
import { aviso } from '@/shared/layers/layers'
import { dataHora, emLista, falhou, useCarga } from './common'

type Mensagem = {
  id: number
  assunto: string
  autor?: string
  em?: number | string
  enviado?: boolean
  resolvido?: boolean
  contato?: string
  mensagem?: string
  contexto?: string
  erro?: string
}

type Ver = 'abertas' | 'todas'

export function MensagensDeSuporte() {
  const { dado, erro, recarrega } = useCarga<Mensagem[]>('/api/admin/suporte', emLista)
  const [todas, setTodas] = useState<Mensagem[] | null>(null)
  const [ver, setVer] = useState<Ver | null>(null)
  const [foco, setFoco] = useState(false)
  const chips = useRef<HTMLFieldSetElement>(null)

  useEffect(() => {
    if (dado) setTodas(dado)
  }, [dado])

  const l = todas ?? []
  const abertas = l.filter((x) => !x.resolvido)
  const visao: Ver = ver ?? (abertas.length || !l.length ? 'abertas' : 'todas')
  const lista = visao === 'abertas' ? abertas : l
  const pg = usePaginacao('sis:chamados', lista, 10, 'Páginas das mensagens')

  useEffect(() => {
    if (!foco) return
    setFoco(false)
    focar(chips.current?.querySelector<HTMLElement>('[data-sisver="' + visao + '"]') ?? null)
  }, [foco, visao])

  function mostra(v: Ver): void {
    setVer(v)
    paginaInicial('sis:chamados')
  }

  async function resolve(x: Mensagem): Promise<void> {
    const res = !x.resolvido
    try {
      await api('/api/admin/suporte/' + x.id, { method: 'PUT', body: { resolvido: res } })
      setTodas((t) => (t ?? []).map((m) => (m.id === x.id ? { ...m, resolvido: res } : m)))
      setVer(visao)
      setFoco(true)
      aviso(res ? 'Marcada como resolvida' : 'Reaberta', 'ok')
    } catch (e) {
      falhou(e)
    }
  }

  if (erro && !todas) return <ErroAoCarregar texto={'Não consegui ler as mensagens: ' + erro} tentar={recarrega} />
  if (!todas) return <CarregandoLista />
  return (
    <>
      <p className="lead" data-monta>
        Mensagens enviadas pelo Suporte.
      </p>
      <fieldset className="fchips m0" ref={chips} data-monta>
        <legend className="sr-only">Quais mensagens mostrar</legend>
        <button
          type="button"
          className="fchip"
          data-sisver="abertas"
          aria-pressed={visao === 'abertas'}
          onClick={() => mostra('abertas')}
        >
          Abertas ({abertas.length})
        </button>
        <button
          type="button"
          className="fchip"
          data-sisver="todas"
          aria-pressed={visao === 'todas'}
          onClick={() => mostra('todas')}
        >
          Todas ({l.length})
        </button>
      </fieldset>
      <div id="sisSup" className="suplist mt-3" data-monta>
        {pg.itens.map((x) => (
          <article key={x.id} className={'supit' + (x.resolvido ? ' feito' : '')}>
            <header>
              <b>{x.assunto}</b>
              <span className="muted sm">
                {x.autor} · {dataHora(x.em)}
              </span>
              <span className={'chip' + (x.enviado ? ' ok' : '')}>{x.enviado ? 'enviado' : 'só registrado'}</span>
              {x.resolvido && <span className="chip">resolvida</span>}
            </header>
            {x.contato && <p className="sm">Responder para: {x.contato}</p>}
            <p>{x.mensagem}</p>
            {x.contexto && <p className="sm muted">{x.contexto}</p>}
            {x.erro && <p className="sm perigo-tx">{x.erro}</p>}
            <div className="addrow">
              <button
                type="button"
                className="tbtn"
                data-supres={x.id}
                onClick={() => {
                  void resolve(x)
                }}
              >
                {x.resolvido ? 'Reabrir' : 'Marcar como resolvida'}
              </button>
            </div>
          </article>
        ))}
        {!lista.length && (
          <p className="empty">{visao === 'abertas' ? 'Nenhuma mensagem em aberto.' : 'Nenhuma mensagem ainda.'}</p>
        )}
        {pg.nav}
      </div>
    </>
  )
}
