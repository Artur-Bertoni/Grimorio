import { useRef, useState, type KeyboardEvent } from 'react'
import { t, useIdioma } from '@/shared/i18n/i18n'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { GRUPOS, comRecente, emojiDe, nomeDoEmoji, procuraEmojis, type Emoji } from './emojis'

/* ---------- RECENTES ---------- */

const CHAVE = 'grim_emojis'

const lerRecentes = (): string[] => lerLocal(CHAVE).split(' ').filter(Boolean)

/* ---------- A ESCOLHA ---------- */

const TECLAS = new Set(['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'])

function destino(lista: HTMLElement[], i: number, tecla: string): number {
  if (tecla === 'Home') return 0
  if (tecla === 'End') return lista.length - 1
  if (tecla === 'ArrowRight') return i + 1
  if (tecla === 'ArrowLeft') return i - 1
  const topo = lista[0]?.offsetTop
  const colunas = Math.max(1, lista.filter((b) => b.offsetTop === topo).length)
  return tecla === 'ArrowDown' ? i + colunas : i - colunas
}

export function EscolheEmoji({ usa, fecha }: Readonly<{ usa: (simbolo: string) => void; fecha: () => void }>) {
  const idioma = useIdioma()
  const [recentes] = useState(lerRecentes)
  const [grupo, setGrupo] = useState(recentes.length ? 'recentes' : 'caras')
  const [q, setQ] = useState('')
  const [foco, setFoco] = useState(0)
  const grade = useRef<HTMLDivElement>(null)

  const achados = q.trim() ? procuraEmojis(q, idioma) : null
  const doGrupo: readonly Emoji[] =
    grupo === 'recentes'
      ? recentes.map(emojiDe).filter((e) => e !== undefined)
      : (GRUPOS.find((g) => g.id === grupo)?.lista ?? [])
  const lista = achados ?? doGrupo

  function escolhe(simbolo: string): void {
    gravarLocal(CHAVE, comRecente(lerRecentes(), simbolo).join(' '))
    usa(simbolo)
  }

  function anda(e: KeyboardEvent<HTMLDivElement>): void {
    if (!TECLAS.has(e.key) || !grade.current) return
    e.preventDefault()
    const botoes = [...grade.current.querySelectorAll<HTMLElement>('button')]
    const i = botoes.indexOf(document.activeElement as HTMLElement)
    const novo = Math.max(0, Math.min(botoes.length - 1, destino(botoes, i, e.key)))
    setFoco(novo)
    botoes[novo]?.focus()
  }

  function troca(id: string): void {
    setGrupo(id)
    setQ('')
    setFoco(0)
    grade.current?.scrollTo({ top: 0 })
  }

  const abas = [
    ...(recentes.length ? [{ id: 'recentes', capa: '🕘', nome: t('Usados há pouco') }] : []),
    ...GRUPOS.map((g) => ({ id: g.id, capa: g.capa, nome: g.nomes[idioma] })),
  ]

  return (
    <section // NOSONAR
      className="sclemo"
      id="sclEmojis"
      aria-label={t('Emojis')}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        e.stopPropagation()
        fecha()
      }}
    >
      <input
        type="search"
        className="inp"
        id="sclEmoBusca"
        value={q}
        placeholder={t('Buscar emoji')}
        aria-label={t('Buscar emoji')}
        onChange={(e) => {
          setQ(e.target.value)
          setFoco(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && achados?.[0]) escolhe(achados[0][0])
        }}
      />
      <fieldset className="sclemoabas" aria-label={t('Tipos de emoji')}>
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            className="sclemoaba"
            aria-pressed={!achados && grupo === a.id}
            aria-label={a.nome}
            title={a.nome}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => troca(a.id)}
          >
            {a.capa}
          </button>
        ))}
      </fieldset>
      {lista.length ? (
        <div
          className="sclemograde"
          ref={grade}
          role="toolbar"
          tabIndex={-1}
          aria-label={achados ? t('Emojis encontrados') : abas.find((a) => a.id === grupo)?.nome}
          onKeyDown={anda}
        >
          {lista.map((e, i) => (
            <button
              key={e[0]}
              type="button"
              className="sclemoji"
              tabIndex={i === Math.min(foco, lista.length - 1) ? 0 : -1}
              aria-label={nomeDoEmoji(e, idioma)}
              title={nomeDoEmoji(e, idioma)}
              data-emoji={e[0]}
              onPointerDown={(ev) => ev.preventDefault()}
              onClick={() => escolhe(e[0])}
            >
              {e[0]}
            </button>
          ))}
        </div>
      ) : (
        <output className="muted sm sclemonada">{t('Nenhum emoji com esse nome.')}</output>
      )}
    </section>
  )
}
