import { t as traduz } from '@/shared/i18n/i18n'
import { useIsPresent } from 'motion/react'
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import type { Direcao } from '@/shared/navigation/routes'
import { Troca } from './stage'
import { MSG_FORMATO_ANTIGO, carregaGuia, useGuia, type Guia } from '@/shared/state/guide'
import { carregaCatalogo } from '@/shared/state/catalog'
import { campanhaAtual, useApp } from '@/shared/state/state'
import { focar } from '@/shared/layers/focus'
import { CarregandoLista } from './loading'
import { Cabeca } from './page'

const PARADA: Direcao = { tipo: 'nenhuma' }

function Falhou({ erro, cid }: Readonly<{ erro: string; cid: number }>) {
  const antigo = erro === MSG_FORMATO_ANTIGO()
  function tenta(): void {
    const c = campanhaAtual()
    carregaGuia(cid, { nome: c?.nome ?? '', sistema: c?.sistema ?? '' }).catch(() => undefined)
  }
  return (
    <div className="panel estado-erro" data-monta>
      <span className="eyebrow">{traduz('Algo deu errado')}</span>
      <h1 className="page" tabIndex={-1}>
        {antigo ? traduz('Esta campanha está num formato antigo') : traduz('Não consegui abrir a campanha')}
      </h1>
      {antigo ? (
        <p className="lead">{traduz('Ela não pode ser aberta nesta versão do Grimório. Nada foi perdido.')}</p>
      ) : (
        <p className="lead">{traduz('Nada foi perdido. Tente de novo em instantes.')}</p>
      )}
      {erro && !antigo && <p className="sm muted">{traduz('Motivo: {{erro}}', { erro })}</p>}
      {!antigo && (
        <div className="addrow">
          <button type="button" className="btn" onClick={tenta}>
            {traduz('Tentar de novo')}
          </button>
        </div>
      )}
    </div>
  )
}

export function EsqueletoLista({ titulo, eyebrow }: Readonly<{ titulo: string; eyebrow?: string }>) {
  const nome = useApp((e) => (e.cid === null ? '' : (e.campanhas.find((c) => c.id === e.cid)?.nome ?? '')))
  return (
    <>
      <Cabeca eyebrow={eyebrow ?? nome} titulo={titulo} />
      <CarregandoLista />
    </>
  )
}

const GuiaDaTela = createContext<Guia | null>(null)

export function useGuiaDaTela(): Guia {
  const g = useContext(GuiaDaTela)
  if (!g) throw new Error(traduz('Tela sem guia'))
  return g
}

type Props = { cid: number; esqueleto: ReactNode; children: ReactNode }

export function ComGuia({ cid, esqueleto, children }: Readonly<Props>) {
  const presente = useIsPresent()
  const viva = useGuia((e) => (e.cid === cid ? e : null))
  const guardada = useRef(viva)
  if (presente) guardada.current = viva
  const estado = presente ? viva : guardada.current
  const fase = estado?.fase ?? 'carregando'

  useEffect(() => {
    carregaCatalogo(cid).catch(() => undefined)
  }, [cid])

  let chave = 'esqueleto'
  let corpo: ReactNode = esqueleto
  if (fase === 'pronto' && estado?.guia) {
    chave = 'pronta'
    corpo = <GuiaDaTela value={estado.guia}>{children}</GuiaDaTela>
  } else if (fase === 'erro') {
    chave = 'erro'
    corpo = <Falhou erro={estado?.erro ?? ''} cid={cid} />
  }

  const primeira = useRef(true)
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    const t = requestAnimationFrame(() => {
      const a = document.activeElement
      if (a && a !== document.body && !a.closest('[aria-hidden="true"],[inert]')) return
      if (document.querySelector('#layer .ov')) return
      focar(document.querySelector('#view .tela:not([aria-hidden]) .parte:not([aria-hidden]) h1'))
    })
    return () => cancelAnimationFrame(t)
  }, [chave])

  return (
    <Troca chave={chave} dir={PARADA} modo="parte">
      {corpo}
    </Troca>
  )
}
