import { t } from '@/shared/i18n/i18n'
import { aviso, avisoAcao } from '@/shared/layers/layers'
import { lojaGuia, restauraGuia } from './guide'
import { lojaApp, trocaMesa } from './state'

export function comDesfazer(msg: string, fn: () => void): void {
  const { cid, guia } = lojaGuia.get()
  const { cid: cidMesa, mesaBruta } = lojaApp.get()
  fn()
  avisoAcao(msg, t('Desfazer'), () => {
    let feito = false
    if (guia) feito = restauraGuia(cid, guia)
    if (mesaBruta && lojaApp.get().cid === cidMesa && lojaApp.get().mesaBruta !== mesaBruta) {
      trocaMesa(mesaBruta)
      feito = true
    }
    if (feito) aviso(t('Desfeito'), 'ok')
  })
}
