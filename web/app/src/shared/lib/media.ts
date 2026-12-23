import { lojaApp } from '@/shared/state/app-store'

let ultimaCampanha: number | null = null

function campanhaDaMidia(): number | null {
  const cid = lojaApp.get().cid
  if (cid !== null) ultimaCampanha = cid
  return cid ?? ultimaCampanha
}

function midiaBase(cid: number | null = campanhaDaMidia()): string {
  return cid === null ? '' : '/midia/c' + cid + '/'
}

const REDUZ: Record<string, string> = { mini: '?mini=1', mapa: '?mapa=1' }

export function IMG(caminho: string | null | undefined, tam?: 'mini' | 'mapa', cid?: number | null): string {
  const x = String(caminho ?? '')
  if (!x) return ''
  if (/^(https?:|data:|blob:|\/)/i.test(x)) return x
  const rel = x.replace(/^\.?\//, '')
  const reduz = rel.startsWith('img/') && tam ? (REDUZ[tam] ?? '') : ''
  return midiaBase(cid === undefined ? campanhaDaMidia() : cid) + rel + reduz
}
