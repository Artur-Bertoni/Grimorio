import { diaEHora } from '@/shared/i18n/format'
import { t } from '@/shared/i18n/i18n'
import { janela } from './layers'

type EscolhaCopia = 'recupera' | 'descarta' | 'depois'

export function perguntaCopia(em: number, mudouDepois: boolean): Promise<EscolhaCopia> {
  return new Promise((fim) => {
    let feito = false
    const responde = (v: EscolhaCopia) => {
      if (feito) return
      feito = true
      fim(v)
    }
    const quando = diaEHora(em)
    const j = janela(
      t('Mudanças não salvas'),
      () => (
        <>
          <p className="lead confirmatx">
            {t(
              'As mudanças que você fez nesta campanha em {{quando}} não chegaram a ser salvas. Elas ficaram guardadas neste aparelho.',
              { quando },
            )}
          </p>
          {mudouDepois && (
            <p className="sm muted">
              {t('A campanha mudou depois disso. Recuperar troca a versão de agora por esta.')}
            </p>
          )}
          <div className="formft">
            <button
              type="button"
              className="btn sec"
              data-descarta
              onClick={() => {
                responde('descarta')
                j.fechar()
              }}
            >
              {t('Descartar')}
            </button>
            <span className="esp" />
            <button
              type="button"
              className="btn"
              data-recupera
              onClick={() => {
                responde('recupera')
                j.fechar()
              }}
            >
              {t('Recuperar')}
            </button>
          </div>
        </>
      ),
      { alerta: true, classe: 'confirma', foco: '[data-recupera]', aoFechar: () => responde('depois') },
    )
  })
}
