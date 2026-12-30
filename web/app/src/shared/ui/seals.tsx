import type { ReactNode } from 'react'
import { t } from '@/shared/i18n/i18n'

/* ---------- SELOS ---------- */

export type Selo = 'admin' | 'apoio'

export const SELOS: readonly Selo[] = ['admin', 'apoio']

export function nomeDoSelo(s: Selo): string {
  return s === 'admin' ? t('Administração') : t('Apoiador')
}

const TRACOS: Record<Selo, ReactNode> = {
  admin: (
    <>
      <path d="M12 2.6 4.4 5.3v6.1c0 4.7 3.1 8.3 7.6 10 4.5-1.7 7.6-5.3 7.6-10V5.3z" />
      <path d="m12 7 4 2.4v4.7L12 16.5 8 14.1V9.4zM12 7l-2.3 5.1h4.6zM8 9.4l1.7 2.7L8 14.1M16 9.4l-1.7 2.7 1.7 2M9.7 12.1 12 16.5l2.3-4.4" />
    </>
  ),
  apoio: (
    <>
      <path d="M12 21C6.6 17.3 3.6 14 3.6 10.2A4.5 4.5 0 0 1 12 8a4.5 4.5 0 0 1 8.4 2.2C20.4 14 17.4 17.3 12 21z" />
      <path d="M12 17.4c-1.7-.7-2.6-1.8-2.6-3.2 0-1.7 1.7-2.3 2-4.3 1.9.9 3.2 2.4 3.2 4.3 0 1.4-.9 2.5-2.6 3.2zM12 5V2.6M7.7 5.3 6.6 3.4M16.3 5.3l1.1-1.9" />
    </>
  ),
}

export function IconeSelo({ s }: Readonly<{ s: Selo }>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {TRACOS[s]}
    </svg>
  )
}

export function Selos({ selos, curto }: Readonly<{ selos: readonly Selo[] | undefined; curto?: boolean }>) {
  const l = SELOS.filter((s) => selos?.includes(s))
  if (!l.length) return null
  return (
    <span className="selos">
      {l.map((s) => (
        <span key={s} className={'selo selo-' + s + (curto ? ' curto' : '')} title={curto ? nomeDoSelo(s) : undefined}>
          <IconeSelo s={s} />
          <span className={curto ? 'sr-only' : ''}>{nomeDoSelo(s)}</span>
        </span>
      ))}
    </span>
  )
}
