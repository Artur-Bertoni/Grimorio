import { useIsPresent } from 'motion/react'
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import type { Direcao } from '@/shared/navigation/routes'
import { Troca } from './stage'
import { carregaGuia, useGuia, type Guia } from '@/shared/state/guide'
import { carregaCatalogo } from '@/shared/state/catalog'
import { campanhaAtual, useApp } from '@/shared/state/state'
import { focar } from '@/shared/layers/focus'
import { Cabeca } from './page'

const PARADA: Direcao = { tipo: 'nenhuma' }

function Falhou({ erro, cid }: Readonly<{ erro: string; cid: number }>) {
  const antigo = erro.includes('formato antigo')
  function tenta(): void {
    const c = campanhaAtual()
    carregaGuia(cid, { nome: c?.nome ?? '', sistema: c?.sistema ?? '' }).catch(() => undefined)
  }
  return (
    <div className="panel estado-erro" data-monta>
      <span className="eyebrow">Algo deu errado</span>
      <h1 className="page" tabIndex={-1}>
        {antigo ? 'Esta campanha está num formato antigo' : 'Não consegui abrir a campanha'}
      </h1>
      {antigo ? (
        <p className="lead">Ela não pode ser aberta nesta versão do Grimório. Nada foi perdido.</p>
      ) : (
        <p className="lead">Nada foi perdido. Tente de novo em instantes.</p>
      )}
      {erro && !antigo && <p className="sm muted">Motivo: {erro}</p>}
      {!antigo && (
        <div className="addrow">
          <button type="button" className="btn" onClick={tenta}>
            Tentar de novo
          </button>
        </div>
      )}
    </div>
  )
}

const LINHAS = ['l1', 'l2', 'l3', 'l4']

export function EsqueletoLista({ titulo, eyebrow }: Readonly<{ titulo: string; eyebrow?: string }>) {
  const nome = useApp((e) => (e.cid === null ? '' : (e.campanhas.find((c) => c.id === e.cid)?.nome ?? '')))
  return (
    <>
      <Cabeca eyebrow={eyebrow ?? nome} titulo={titulo} />
      <div className="esqlista" aria-hidden="true">
        {LINHAS.map((id) => (
          <div key={id} className="caixa esqueleto baixo" data-monta />
        ))}
      </div>
    </>
  )
}

const GuiaDaTela = createContext<Guia | null>(null)

export function useGuiaDaTela(): Guia {
  const g = useContext(GuiaDaTela)
  if (!g) throw new Error('Tela sem guia')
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
