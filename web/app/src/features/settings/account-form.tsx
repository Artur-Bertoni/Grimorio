import type { ReactNode } from 'react'
import { useApp } from '@/shared/state/state'

export function FormDaConta({ titulo, children }: Readonly<{ titulo: string; children: ReactNode }>) {
  const login = useApp((e) => e.eu?.login ?? '')
  return (
    <form className="fld form" aria-labelledby={titulo} data-monta noValidate onSubmit={(e) => e.preventDefault()}>
      <input type="text" name="username" autoComplete="username" value={login} readOnly hidden />
      {children}
    </form>
  )
}
