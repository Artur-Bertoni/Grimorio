import { t as traduz } from '@/shared/i18n/i18n'
import { useEffect, useRef, useState } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { usePaginacao } from '@/shared/ui/pagination'
import { api } from '@/shared/lib/api'
import { paginaInicial } from '@/shared/state/pages'
import { focar } from '@/shared/layers/focus'
import { aviso } from '@/shared/layers/layers'
import { abreDenunciaRecebida, CasosFormais } from './moderation'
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
  denuncia?: number | null
}

type Ver = 'abertas' | 'denuncias' | 'todas'

const VAZIO: Record<Ver, string> = {
  get abertas() {
    return traduz('Nenhuma mensagem em aberto.')
  },
  get denuncias() {
    return traduz('Nenhuma denúncia.')
  },
  get todas() {
    return traduz('Nenhuma mensagem ainda.')
  },
}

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
  const denuncias = l.filter((x) => x.denuncia)
  const lista = { abertas, denuncias, todas: l }[visao]
  const pg = usePaginacao('sis:chamados', lista, 10, traduz('Páginas das mensagens'))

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
      aviso(res ? traduz('Marcada como resolvida') : traduz('Reaberta'), 'ok')
    } catch (e) {
      falhou(e)
    }
  }

  if (erro && !todas)
    return <ErroAoCarregar texto={traduz('Não consegui ler as mensagens: {{erro}}', { erro })} tentar={recarrega} />
  if (!todas) return <CarregandoLista />
  return (
    <>
      <p className="lead" data-monta>
        {traduz('Mensagens enviadas pelo Suporte e denúncias de perfis e conversas.')}
      </p>
      <fieldset className="fchips m0" ref={chips} data-monta>
        <legend className="sr-only">{traduz('Quais mensagens mostrar')}</legend>
        <button
          type="button"
          className="fchip"
          data-sisver="abertas"
          aria-pressed={visao === 'abertas'}
          onClick={() => mostra('abertas')}
        >
          {traduz('Abertas ({{n}})', { n: abertas.length })}
        </button>
        <button
          type="button"
          className="fchip"
          data-sisver="denuncias"
          aria-pressed={visao === 'denuncias'}
          onClick={() => mostra('denuncias')}
        >
          {traduz('Denúncias ({{n}})', { n: denuncias.length })}
        </button>
        <button
          type="button"
          className="fchip"
          data-sisver="todas"
          aria-pressed={visao === 'todas'}
          onClick={() => mostra('todas')}
        >
          {traduz('Todas ({{n}})', { n: l.length })}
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
              <span className={'chip' + (x.enviado ? ' ok' : '')}>
                {x.enviado ? traduz('enviado') : traduz('só registrado')}
              </span>
              {x.resolvido && <span className="chip">{traduz('resolvida')}</span>}
            </header>
            {x.contato && <p className="sm">{traduz('Responder para: {{contato}}', { contato: x.contato })}</p>}
            <p>{x.mensagem}</p>
            {x.contexto && <p className="sm muted">{x.contexto}</p>}
            {x.erro && <p className="sm perigo-tx">{x.erro}</p>}
            <div className="addrow">
              {!!x.denuncia && (
                <button
                  type="button"
                  className="btn sec m"
                  data-supden={x.denuncia}
                  onClick={(e) => abreDenunciaRecebida(x.denuncia ?? 0, e.currentTarget)}
                >
                  {traduz('Ver a denúncia')}
                </button>
              )}
              <button
                type="button"
                className="tbtn"
                data-supres={x.id}
                onClick={() => {
                  void resolve(x)
                }}
              >
                {x.resolvido ? traduz('Reabrir') : traduz('Marcar como resolvida')}
              </button>
            </div>
          </article>
        ))}
        {!lista.length && <p className="empty">{VAZIO[visao]}</p>}
        {pg.nav}
      </div>
      <CasosFormais />
    </>
  )
}
