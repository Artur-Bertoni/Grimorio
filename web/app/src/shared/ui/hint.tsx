import { t as traduz } from '@/shared/i18n/i18n'
import { useRef } from 'react'

const ICONE = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
    <circle cx="8" cy="8" r="6.2" />
    <path d="M8 7.3v3.9" />
    <circle cx="8" cy="4.9" r=".55" fill="currentColor" stroke="none" />
  </svg>
)

function encaixa(botao: HTMLElement, tip: HTMLElement): void {
  const m = 8
  tip.style.maxWidth = Math.min(320, innerWidth - 2 * m) + 'px'
  tip.style.left = '0px'
  tip.style.top = '0px'
  const base = tip.getBoundingClientRect()
  const r = botao.getBoundingClientRect()
  const w = tip.offsetWidth
  const h = tip.offsetHeight
  const x = Math.max(m, Math.min(r.left - 8, innerWidth - w - m))
  let y = r.bottom + 4
  if (y + h > innerHeight - m && r.top - 4 - h >= m) y = r.top - 4 - h
  tip.style.left = x - base.left + 'px'
  tip.style.top = y - base.top + 'px'
}

export function Dica({ id, rotulo, texto }: Readonly<{ id: string; rotulo: string; texto: string }>) {
  const tip = useRef<HTMLSpanElement>(null)
  const mostra = (e: { currentTarget: HTMLElement }) => {
    const t = tip.current
    if (!t) return
    t.style.display = 'block'
    encaixa(e.currentTarget, t)
    t.style.display = ''
  }
  return (
    <span className="dicab">
      <button
        type="button"
        className="dicai"
        aria-label={traduz('Ajuda: {{rotulo}}', { rotulo })}
        aria-describedby={id}
        onPointerEnter={mostra}
        onFocus={mostra}
      >
        {ICONE}
      </button>
      <span ref={tip} className="dicatip" role="tooltip" id={id}>
        {texto}
      </span>
    </span>
  )
}
