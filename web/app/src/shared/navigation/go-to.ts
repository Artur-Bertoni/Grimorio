import { lojaApp } from '@/shared/state/state'
import { lerLocal, gravarLocal } from '@/shared/state/store'
import { piscaNovidade } from '@/shared/lib/news-marks'
import { navega } from './navigation'
import { lerRota, type Rota } from './routes'

const ULTIMA = 'grim_ultima_c'

export function chaveDeNovidade(r: Rota): string {
  if (r.tela !== 'campanha') return r.tela
  return r.view === 'ajustes' ? 'configuracoes' : 'c:' + r.view
}

export function lembraCampanha(r: Rota): void {
  if (r.tela === 'campanha') gravarLocal(ULTIMA, String(r.cid))
}

function seguirComSeletor(hash: string): boolean {
  const m = /^#(\/(?:configuracoes|administracao|campanhas)[^#]*)#(.+)$/.exec(hash)
  if (!m) return false
  const [, caminho = '', seletor = ''] = m
  navega(lerRota('#' + caminho) ?? { tela: 'campanhas' }, { substitui: true })
  piscaNovidade([seletor], true)
  return true
}

export function seguirIr(hash = location.hash): void {
  if (seguirComSeletor(hash)) return
  const m = /^#\/ir\/([^/#]+)((?:\/[^#]*)?)(?:#(.*))?$/.exec(hash)
  if (!m) return
  const [, view = '', resto = '', seletor = ''] = m
  const lista = lojaApp.get().campanhas.filter((c) => !c.arquivada)
  const ultima = Number(lerLocal(ULTIMA))
  const c = lista.find((x) => x.id === ultima) ?? lista[0]
  const rota = c ? lerRota('#/c/' + c.id + '/' + view + resto) : null
  navega(rota ?? { tela: 'campanhas' }, { substitui: true })
  if (!rota) return
  if (seletor) piscaNovidade([seletor], true)
}
