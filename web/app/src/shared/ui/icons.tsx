import type { ReactNode } from 'react'

const TRACOS: Record<string, ReactNode> = {
  jogadores: (
    <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9v-1.5A4.5 4.5 0 0 1 7.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20m1-16.3a3.5 3.5 0 0 1 0 6.6m3 9.7v-1.5a4.5 4.5 0 0 0-3-4.2" />
  ),
  home: (
    <path d="M4 19.5V8.8a1 1 0 0 1 .5-.9l7-4a1 1 0 0 1 1 0l7 4a1 1 0 0 1 .5.9v10.7a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z" />
  ),
  sessoes: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <path d="M3.5 9h17M8 3v3M16 3v3M7.5 13h3M7.5 16h6" />
    </>
  ),
  elenco: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <circle cx="17" cy="9.5" r="2.4" />
      <path d="M15.8 14.6c2.4-.3 4.3 1.2 4.7 4.4" />
    </>
  ),
  biblioteca: (
    <>
      <path d="M4.5 4.5h4v15h-4zM10.5 4.5h4v15h-4z" />
      <path d="m16.2 5.4 3.6-1 3 14.3-3.6 1z" transform="translate(-1.8 .4)" />
    </>
  ),
  mesa: (
    <>
      <ellipse cx="12" cy="10" rx="8.5" ry="4" />
      <path d="M3.5 10v2.5c0 2.2 3.8 4 8.5 4s8.5-1.8 8.5-4V10M7 16v4M17 16v4" />
    </>
  ),
  resumos: (
    <>
      <path d="M6 3.5h9l3.5 3.5v13.5H6z" />
      <path d="M14.5 3.5V7.5h4M9 11h6M9 14h6M9 17h4" />
    </>
  ),
  ev: (
    <>
      <circle cx="10.5" cy="10.5" r="5.5" />
      <path d="m14.6 14.6 5.4 5.4" />
    </>
  ),
  quem: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.7-3.8 3.6-6 7-6s6.3 2.2 7 6" />
    </>
  ),
  regras: (
    <>
      <path d="M4 5.5c2.8-1.3 5.5-1.3 8 .5 2.5-1.8 5.2-1.8 8-.5v13c-2.8-1.3-5.5-1.3-8 .5-2.5-1.8-5.2-1.8-8-.5z" />
      <path d="M12 6v13" />
    </>
  ),
  fichas: (
    <>
      <rect x="4.5" y="3.5" width="15" height="17" rx="1.5" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  notas: (
    <>
      <path d="M14.5 4.5 19.5 9.5 9 20H4v-5z" />
      <path d="m12.5 6.5 5 5" />
    </>
  ),
  mapa: (
    <>
      <path d="M3.5 6.5 9 4.5l6 2 5.5-2v13L15 19.5l-6-2-5.5 2z" />
      <path d="M9 4.5v13M15 6.5v13" />
    </>
  ),
  mural: <path d="M4.5 5.5h15v10h-9l-4.5 4v-4h-1.5z" />,
}

export function IconeAba({ nome }: Readonly<{ nome: string }>) {
  if (nome === 'mais') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="12" r="1.8" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="19" cy="12" r="1.8" />
      </svg>
    )
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {TRACOS[nome] ?? TRACOS.mural}
    </svg>
  )
}

export function IconeAmigos() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9v-1.5A4.5 4.5 0 0 1 7.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20m1-16.3a3.5 3.5 0 0 1 0 6.6m3 9.7v-1.5a4.5 4.5 0 0 0-3-4.2" />
    </svg>
  )
}

export function IconeEngrenagem() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function IconeMais() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="3" cy="8" r="1.5" />
      <circle cx="8" cy="8" r="1.5" />
      <circle cx="13" cy="8" r="1.5" />
    </svg>
  )
}

export function D20({ className }: Readonly<{ className?: string }>) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth=".8"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75z" />
      <path d="M7 8.5h10l-5 8.7z" />
      <path d="M12 1.5 7 8.5M12 1.5l5 7M2.9 6.75 7 8.5M21.1 6.75 17 8.5M2.9 17.25 7 8.5M2.9 17.25l9.1-.05M21.1 17.25 17 8.5M21.1 17.25l-9.1-.05M12 22.5v-5.3" />
    </svg>
  )
}

export function IconeDados() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75z" />
      <path d="M7 8.5h10l-5 8.7z" />
    </svg>
  )
}

export function IconeRolagens() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2.5 4h11M2.5 8h11M2.5 12h7" />
    </svg>
  )
}

export function IconeBusca() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5 14 14" />
    </svg>
  )
}

export function IconeTrilha() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M6 12.5V3.2l7-1.4v9" />
      <circle cx="4.2" cy="12.6" r="1.9" />
      <circle cx="11.2" cy="10.9" r="1.9" />
    </svg>
  )
}

export function IconeTocar({ tocando }: Readonly<{ tocando: boolean }>) {
  return tocando ? (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">
      <rect x="4" y="3" width="3" height="10" />
      <rect x="9" y="3" width="3" height="10" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">
      <path d="M4 3l9 5-9 5z" />
    </svg>
  )
}

export function IconeParar() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">
      <rect x="4" y="4" width="8" height="8" />
    </svg>
  )
}

export function IconeRepetir() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M3 7.2V6a2.2 2.2 0 0 1 2.2-2.2h5.6M13 8.8V10a2.2 2.2 0 0 1-2.2 2.2H5.2" />
      <path d="M9.2 1.8 11.2 3.8 9.2 5.8M6.8 10.2 4.8 12.2 6.8 14.2" />
    </svg>
  )
}
