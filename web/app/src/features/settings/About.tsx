import { doSite } from '@/shared/i18n/site'
import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { abreInstalar } from '@/features/install/install-window'
export function Sobre() {
  return (
    <>
      <p className="lead" data-monta>
        {t('Um painel de mesa de RPG grátis, sem anúncios e para qualquer sistema.')}
      </p>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Apoie o Grimório')}</span>
        <p className="sm muted">
          {t(
            'Um Pix de qualquer valor ou um apoio mensal ajuda a manter o Grimório no ar e grátis para todas as mesas.',
          )}
        </p>
        <div className="addrow">
          <a className="btn m" href={doSite('/sobre#apoie')} target="_blank" rel="noopener">
            {t('Apoiar o Grimório')}
          </a>
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Instalar o app')}</span>
        <p className="sm muted">
          {t('Abra o Grimório direto da tela inicial do celular ou da barra de tarefas do computador.')}
        </p>
        <div className="addrow">
          <button type="button" className="btn sec m" id="sbInstalar" onClick={(e) => abreInstalar(e.currentTarget)}>
            {t('Como instalar')}
          </button>
        </div>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Guias para mestres')}</span>
        <p className="sm muted">
          {frase(t('Dicas para preparar sessões e organizar a campanha. <1>Ler os guias</1>'), [
            (x) => (
              <a className="dourado" href={doSite('/guias/')} target="_blank" rel="noopener">
                {x}
              </a>
            ),
          ])}
        </p>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('O site')}</span>
        <p className="sm muted">
          <a className="dourado" href={doSite('/')}>
            {t('Página inicial')}
          </a>
          {' · '}
          <a className="dourado" href={doSite('/novidades')} target="_blank" rel="noopener">
            {t('Novidades')}
          </a>
          {' · '}
          <a className="dourado" href={doSite('/sobre')} target="_blank" rel="noopener">
            {t('Sobre o projeto')}
          </a>
          {' · '}
          <a className="dourado" href={doSite('/privacidade')} target="_blank" rel="noopener">
            {t('Política de privacidade')}
          </a>
          {' · '}
          <a className="dourado" href={doSite('/termos')} target="_blank" rel="noopener">
            {t('Termos de uso')}
          </a>
        </p>
      </div>
    </>
  )
}
