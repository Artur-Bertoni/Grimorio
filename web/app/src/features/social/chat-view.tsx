import { horaCurta } from '@/shared/i18n/format'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { CarregandoLista } from '@/shared/ui/loading'
import { ErroAoCarregar } from '@/shared/ui/load-error'
import { BotaoMais } from '@/shared/ui/item-menu'
import { IconeEmoji } from '@/shared/ui/icons'
import { cobreOfensas, cobrindoOfensas } from '@/shared/lib/profanity'
import { t, porIdioma } from '@/shared/i18n/i18n'
import { EscolheEmoji } from './emoji-picker'
import { soEmoji } from './emojis'

const PRAZO_DE_EDICAO = 15 * 60 * 1000
const MAX_TEXTO = 2000
const PERTO_DO_FIM = 80

const DIA = porIdioma((l) => new Intl.DateTimeFormat(l, { day: '2-digit', month: 'short' }))

function quando(ms: number): string {
  const d = new Date(ms)
  return d.toDateString() === new Date().toDateString() ? horaCurta(d) : DIA().format(d) + ', ' + horaCurta(d)
}

type Msg = { id: number; de: number; texto: string; em: number; nome?: string; editada?: boolean; convite?: unknown }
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
  editar: (id: number, texto: string) => Promise<boolean>
  denunciar: (m: Msg, origem: Element) => void
  anteriores: () => void
  tentar: () => void
  podeEscrever?: boolean
  semEscrever?: string
  especial?: (m: Msg, minha: boolean) => ReactNode
}

/* ---------- A LISTA ABRE E FICA NAS MAIS RECENTES ---------- */

function useFimDaConversa(chave: number, primeira: number | undefined, ultima: number | undefined) {
  const rolo = useRef<HTMLOListElement>(null)
  const noFim = useRef(true)
  const antes = useRef<{ chave: number; primeira?: number; ultima?: number; altura: number }>({ chave, altura: 0 })

  useLayoutEffect(() => {
    const r = rolo.current
    if (!r) return
    const a = antes.current
    if (a.chave === chave && a.ultima === ultima && a.primeira !== primeira) r.scrollTop += r.scrollHeight - a.altura
    else {
      r.scrollTop = r.scrollHeight
      noFim.current = true
    }
    antes.current = { chave, primeira, ultima, altura: r.scrollHeight }
  }, [chave, primeira, ultima])

  useEffect(() => {
    const r = rolo.current
    if (!r) return
    const ve = new ResizeObserver(() => {
      if (noFim.current) r.scrollTop = r.scrollHeight
      antes.current.altura = r.scrollHeight
    })
    ve.observe(r)
    for (const li of r.children) ve.observe(li)
    return () => ve.disconnect()
  }, [chave, primeira, ultima])

  return {
    rolo,
    aoRolar: () => {
      const r = rolo.current
      if (r) noFim.current = r.scrollHeight - r.scrollTop - r.clientHeight < PERTO_DO_FIM
    },
  }
}

/* ---------- A CONVERSA ---------- */

export function Chat({
  chave,
  titulo,
  cabeca,
  c,
  eu,
  comNomes,
  vazio,
  enviar,
  editar,
  denunciar,
  anteriores,
  tentar,
  podeEscrever = true,
  semEscrever,
  especial,
}: Readonly<Props>) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [editando, setEditando] = useState<number | null>(null)
  const [emojis, setEmojis] = useState(false)
  const cobre = cobrindoOfensas()
  const campo = useRef<HTMLTextAreaElement>(null)
  const total = c?.mensagens.length ?? 0
  const { rolo, aoRolar } = useFimDaConversa(chave, c?.mensagens[0]?.id, c?.mensagens[total - 1]?.id)

  useEffect(() => {
    setEditando(null)
    setEmojis(false)
    campo.current?.focus()
  }, [chave])

  function abreEmojis(): void {
    if (!emojis && matchMedia('(hover: none)').matches) campo.current?.blur()
    setEmojis(!emojis)
  }

  function poeEmoji(simbolo: string): void {
    const de = campo.current?.selectionStart ?? texto.length
    const ate = campo.current?.selectionEnd ?? de
    const novo = texto.slice(0, de) + simbolo + texto.slice(ate)
    if (novo.length > MAX_TEXTO) return
    setTexto(novo)
    requestAnimationFrame(() => campo.current?.setSelectionRange(de + simbolo.length, de + simbolo.length))
  }

  function comecaAEditar(m: Msg): void {
    setEditando(m.id)
    setTexto(m.texto)
    requestAnimationFrame(() => campo.current?.focus())
  }

  function deixaDeEditar(): void {
    setEditando(null)
    setTexto('')
    campo.current?.focus()
  }

  function envia(): void {
    const tx = texto.trim()
    if (!tx || enviando) return
    setEnviando(true)
    const pedido = editando === null ? enviar(tx) : editar(editando, tx)
    pedido
      .then((ok) => {
        if (!ok) return
        setTexto('')
        setEditando(null)
        setEmojis(false)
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
    } else if (e.key === 'Escape' && editando !== null) {
      e.preventDefault()
      e.stopPropagation()
      deixaDeEditar()
    }
  }

  return (
    <div className="sclchat">
      <div className="sclchcab">{cabeca}</div>
      {c?.mais && (
        <button type="button" className="btn fant m sclantes" disabled={c.carregando} onClick={anteriores}>
          {t('Mensagens anteriores')}
        </button>
      )}
      {c?.erro && <ErroAoCarregar texto={c.erro} tentar={tentar} />}
      {!c || (c.carregando && !total) ? (
        <CarregandoLista linhas={3} rotulo={t('Carregando a conversa')} />
      ) : (
        <ol
          className="sclmsgs"
          ref={rolo}
          onScroll={aoRolar}
          aria-label={t('Mensagens de {{titulo}}', { titulo })}
          aria-live="polite"
        >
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
              <li key={m.id} className={'sclmsg' + (minha ? ' minha' : '') + (editando === m.id ? ' editando' : '')}>
                <span className={mostraNome ? 'sclautor' : 'sr-only'}>
                  {minha ? t('Você') : (m.nome ?? titulo)}
                  {mostraNome ? '' : ': '}
                </span>
                <span className={'scltexto' + (soEmoji(m.texto) ? ' soemoji' : '')}>
                  {cobre ? cobreOfensas(m.texto) : m.texto}
                </span>
                <span className="sclpe">
                  <BotaoMais
                    nome={t('mensagem de {{quando}}', { quando: quando(m.em) })}
                    className="sclmais"
                    data-msg={m.id}
                    acoes={[
                      minha &&
                        Date.now() - m.em < PRAZO_DE_EDICAO && { rotulo: t('Editar'), faz: () => comecaAEditar(m) },
                      !minha && {
                        rotulo: t('Denunciar'),
                        perigo: true,
                        faz: (ancora: HTMLElement) => denunciar(m, ancora),
                      },
                    ]}
                  />
                  <time className="sclhora" dateTime={new Date(m.em).toISOString()}>
                    {(m.editada ? t('Editada') + ' · ' : '') + quando(m.em)}
                  </time>
                </span>
              </li>
            )
          })}
        </ol>
      )}
      {!podeEscrever && <p className="muted sm sclsemescrever">{semEscrever}</p>}
      {emojis && podeEscrever && (
        <EscolheEmoji
          usa={poeEmoji}
          fecha={() => {
            setEmojis(false)
            campo.current?.focus()
          }}
        />
      )}
      <form
        hidden={!podeEscrever}
        className="sclcompor"
        onSubmit={(e) => {
          e.preventDefault()
          envia()
        }}
      >
        {editando !== null && (
          <output className="scleditando">
            <span>{t('Editando a mensagem')}</span>
            <button type="button" className="btn fant p" id="sclNaoEdita" onClick={deixaDeEditar}>
              {t('Cancelar')}
            </button>
          </output>
        )}
        <label className="sr-only" htmlFor="sclTexto">
          {t('Mensagem para {{titulo}}', { titulo })}
        </label>
        <textarea
          id="sclTexto"
          ref={campo}
          className="inp"
          rows={2}
          maxLength={MAX_TEXTO}
          value={texto}
          placeholder={t('Escreva uma mensagem')}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={tecla}
        />
        <button
          type="button"
          className="btn fant m ico"
          id="sclEmoji"
          aria-label={t('Emojis')}
          title={t('Emojis')}
          aria-expanded={emojis}
          aria-controls={emojis ? 'sclEmojis' : undefined}
          onPointerDown={(e) => e.preventDefault()}
          onClick={abreEmojis}
        >
          <IconeEmoji />
        </button>
        <button type="submit" className="btn m" disabled={enviando || !texto.trim()}>
          {editando === null ? t('Enviar') : t('Salvar')}
        </button>
      </form>
    </div>
  )
}
