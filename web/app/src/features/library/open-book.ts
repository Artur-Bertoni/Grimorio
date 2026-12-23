import { navega } from '@/shared/navigation/navigation'
import { lojaApp } from '@/shared/state/app-store'

export type OpcoesPdf = { origem?: Element | null; voltar?: () => void }

export function abrirPdf(abrev: string, pagina: number, o: OpcoesPdf = {}): void {
  import('./pdf-reader').then((m) => m.abrePdf(abrev, pagina, o)).catch(() => undefined)
}

export function abrirArquivos(aba = 'livros'): void {
  const cid = lojaApp.get().cid
  if (cid !== null) navega({ tela: 'campanha', cid, view: 'biblioteca', sub: aba, extra: '' })
}
