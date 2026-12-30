import { t } from '@/shared/i18n/i18n'
import { Logo } from '@/shared/ui/Logo'
import { abrirSuporte } from './support'
import { som } from '@/motion/sounds'
import { janela } from '@/shared/layers/layers'

let ultimo = 0

export function avisoArmazenamento(): void {
  if (Date.now() - ultimo < 4000) return
  ultimo = Date.now()
  som('min')
  const j = janela(
    t('Armazenamento cheio'),
    () => (
      <div className="cheio">
        <div className="cheioicone">
          <Logo />
        </div>
        <h4>{t('O espaço acabou')}</h4>
        <p>{t('Não dá para enviar arquivos agora. Nada foi perdido.')}</p>
        <div className="addrow">
          <button
            type="button"
            className="btn"
            id="chSup"
            onClick={() => {
              j.fechar()
              abrirSuporte({
                assunto: t('Armazenamento cheio'),
                mensagem: t('Tentei enviar um arquivo e o app avisou que o espaço acabou.'),
              })
            }}
          >
            {t('Falar com o suporte')}
          </button>
          <button type="button" className="btn sec" id="chOk" onClick={() => j.fechar()}>
            {t('Entendi')}
          </button>
        </div>
      </div>
    ),
    { classe: 'cheiosheet', alerta: true, foco: '#chOk' },
  )
}
