import { t } from '@/shared/i18n/i18n'
import { janela } from './layers'

type Opcoes = { titulo?: string; detalhe?: string; sim?: string; nao?: string; perigo?: boolean }

export function confirmar(texto: string, o: Opcoes = {}): Promise<boolean> {
  return new Promise((fim) => {
    let feito = false
    const responde = (v: boolean) => {
      if (feito) return
      feito = true
      fim(v)
    }
    const j = janela(
      o.titulo ?? t('Confirmar'),
      () => (
        <>
          <p className="lead confirmatx">{texto}</p>
          {o.detalhe && <p className="sm muted">{o.detalhe}</p>}
          <div className="formft">
            <button
              type="button"
              className="btn sec"
              data-nao
              onClick={() => {
                responde(false)
                j.fechar()
              }}
            >
              {o.nao ?? t('Cancelar')}
            </button>
            <span className="esp" />
            <button
              type="button"
              className={'btn' + (o.perigo === false ? '' : ' dang')}
              data-sim
              onClick={() => {
                responde(true)
                j.fechar()
              }}
            >
              {o.sim ?? t('Confirmar')}
            </button>
          </div>
        </>
      ),
      { alerta: true, classe: 'confirma', foco: '[data-nao]', aoFechar: () => responde(false) },
    )
  })
}
