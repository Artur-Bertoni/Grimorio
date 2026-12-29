import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'

const HORA = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const DIA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })

function quando(ms: number): string {
  const d = new Date(ms)
  return d.toDateString() === new Date().toDateString() ? HORA.format(d) : DIA.format(d) + ', ' + HORA.format(d)
}

type Msg = { id: number; de: number; texto: string; em: number; nome?: string; convite?: unknown }
type Conv = { mensagens: Msg[]; mais: boolean; carregando: boolean; erro: string }

type Props = {
  chave: number
  titulo: string
  cabeca: ReactNode
  c: Conv | undefined
  eu: number | undefined
  comNomes?: boolean
  vazio: string
  enviar: (texto: string) => Promise<boolean>
  anteriores: () => void
  tentar: () => void
  podeEscrever?: boolean
  semEscrever?: string
  especial?: (m: Msg, minha: boolean) => ReactNode
}

export function Chat({
  chave,
  titulo,
  cabeca,
  c,
  eu,
  comNomes,
  vazio,
  enviar,
  anteriores,
  tentar,
  podeEscrever = true,
  semEscrever,
  especial,
}: Readonly<Props>) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const rolo = useRef<HTMLOListElement>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  const total = c?.mensagens.length ?? 0
  const ultima = c?.mensagens[total - 1]?.id

  useLayoutEffect(() => {
    const r = rolo.current
    if (r) r.scrollTop = r.scrollHeight
  }, [ultima])

  useEffect(() => {
    campo.current?.focus()
  }, [chave])

  function envia(): void {
    const t = texto.trim()
    if (!t || enviando) return
    setEnviando(true)
    enviar(t)
      .then((ok) => {
        if (ok) setTexto('')
      })
      .catch(() => undefined)
      .finally(() => {
        setEnviando(false)
        campo.current?.focus()
      })
  }

  function tecla(e: KeyboardEvent<HTMLTextAreaElement>): void {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      envia()
    }
  }

  return (
    <div className="sclchat">
      <div className="sclchcab">{cabeca}</div>
      {c?.mais && (
        <button type="button" className="btn fant m sclantes" disabled={c.carregando} onClick={anteriores}>
          Mensagens anteriores
        </button>
      )}
      {c?.erro && <ErroAoCarregar texto={c.erro} tentar={tentar} />}
      {!c || (c.carregando && !total) ? (
        <CarregandoLista linhas={3} rotulo="Carregando a conversa" />
      ) : (
        <ol className="sclmsgs" ref={rolo} aria-label={'Mensagens de ' + titulo} aria-live="polite">
          {total === 0 && <li className="muted sm sclvazio">{vazio}</li>}
          {c.mensagens.map((m, i) => {
            const minha = m.de === eu
            const mostraNome = comNomes && !minha && c.mensagens[i - 1]?.de !== m.de
            const fora = especial?.(m, minha)
            if (fora)
              return (
                <li key={m.id} className={'sclmsg especial' + (minha ? ' minha' : '')}>
                  {fora}
                  <time className="sclhora" dateTime={new Date(m.em).toISOString()}>
                    {quando(m.em)}
                  </time>
                </li>
              )
            return (
              <li key={m.id} className={'sclmsg' + (minha ? ' minha' : '')}>
                <span className={mostraNome ? 'sclautor' : 'sr-only'}>
                  {minha ? 'Você' : (m.nome ?? titulo)}
                  {mostraNome ? '' : ': '}
                </span>
                <span className="scltexto">{m.texto}</span>
                <time className="sclhora" dateTime={new Date(m.em).toISOString()}>
                  {quando(m.em)}
                </time>
              </li>
            )
          })}
        </ol>
      )}
      {!podeEscrever && <p className="muted sm sclsemescrever">{semEscrever}</p>}
      <form
        hidden={!podeEscrever}
        className="sclcompor"
        onSubmit={(e) => {
          e.preventDefault()
          envia()
        }}
      >
        <label className="sr-only" htmlFor="sclTexto">
          Mensagem para {titulo}
        </label>
        <textarea
          id="sclTexto"
          ref={campo}
          className="inp"
          rows={2}
          maxLength={2000}
          value={texto}
          placeholder="Escreva uma mensagem"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={tecla}
        />
        <button type="submit" className="btn m" disabled={enviando || !texto.trim()}>
          Enviar
        </button>
      </form>
    </div>
  )
}
