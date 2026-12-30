import { api } from '@/shared/lib/api'
import { idiomaAgora, idiomaEscolhido, mudaIdioma, type Idioma } from '@/shared/i18n/i18n'
import { lojaApp } from './app-store'
import { gravarLocal, lerLocal } from './store'

/* ---------- IDIOMA DA CONTA ---------- */

const FALTA_GUARDAR = 'grim_idioma_novo'

function guardaNaConta(): void {
  const idioma = idiomaAgora()
  api('/api/perfil', { method: 'PUT', body: { idioma } })
    .then(() => {
      gravarLocal(FALTA_GUARDAR, '')
      lojaApp.set((e) => (e.eu ? { eu: { ...e.eu, idioma } } : e))
    })
    .catch(() => undefined)
}

function contaOFuso(daConta: string | undefined): void {
  const fuso = new Intl.DateTimeFormat().resolvedOptions().timeZone
  if (fuso && fuso !== daConta) api('/api/perfil', { method: 'PUT', body: { fuso } }).catch(() => undefined)
}

export async function acertaIdioma(): Promise<void> {
  const eu = lojaApp.get().eu
  if (!eu) return
  contaOFuso(eu.fuso)
  const daConta = eu.idioma
  const novoAqui = lerLocal(FALTA_GUARDAR) === '1' && !!idiomaEscolhido()
  if (daConta && !novoAqui) await mudaIdioma(daConta)
  else guardaNaConta()
}

export async function escolheIdioma(idioma: Idioma): Promise<boolean> {
  if (!(await mudaIdioma(idioma))) return false
  gravarLocal(FALTA_GUARDAR, '1')
  if (lojaApp.get().eu) guardaNaConta()
  return true
}
