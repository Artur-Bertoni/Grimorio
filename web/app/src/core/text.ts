export function norm(s: unknown): string {
  return String(s ?? '').toLowerCase().normalize('NFD').replaceAll(/[̀-ͯ]/g, '')
}

export function txt(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : ''
}

export function plural(n: number, um: string, varios: string): string {
  return n + ' ' + (n === 1 ? um : varios)
}

export function juntaLista(l: string[]): string {
  if (l.length < 2) return l[0] ?? ''
  return l.slice(0, -1).join(', ') + ' e ' + l.at(-1)
}

export function inicial(nome: string | null | undefined): string {
  return (nome || '?').trim().charAt(0).toUpperCase() || '?'
}
