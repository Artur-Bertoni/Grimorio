import { doSite } from '@/shared/i18n/site'
import { frase } from '@/shared/i18n/phrase'
import { t } from '@/shared/i18n/i18n'
import { CHAVE_OFENSAS } from '@/shared/lib/profanity'
import { useApp } from '@/shared/state/state'
import { SenhaDaConta } from './password'
import { PreferenciaLigada } from './switch-pref'
import { DuasEtapas } from './TwoFactor'

export function Privacidade() {
  const logado = useApp((e) => !!e.eu)
  const admin = useApp((e) => e.eu?.admin === true)
  return (
    <>
      {logado && <SenhaDaConta />}
      {admin && <DuasEtapas />}
      {logado && (
        <section className="fld form" aria-labelledby="pvConversasT" data-monta>
          <h3 className="flb" id="pvConversasT">
            {t('Conversas')}
          </h3>
          <PreferenciaLigada
            id="pvOfensas"
            chave={CHAVE_OFENSAS}
            padrao={false}
            rotulo={t('Cobrir palavras ofensivas')}
            dica={t('Nas conversas e nos grupos, elas aparecem com asteriscos. Só você vê assim.')}
          />
        </section>
      )}
      <section className="fld form" aria-labelledby="pvUsoT" data-monta>
        <h3 className="flb" id="pvUsoT">
          {t('Contagem de uso')}
        </h3>
        <PreferenciaLigada
          id="pvMetricas"
          chave="grim_metricas"
          rotulo={t('Contar meu uso de forma anônima')}
          dica={t('Ajuda a equipe do Grimório a saber o que é mais usado. Ninguém é identificado.')}
        />
      </section>
      <p className="sm muted mt-4" data-monta>
        {frase(t('Veja a <1>política de privacidade</1> e os <2>termos de uso</2>.'), [
          (x) => (
            <a className="dourado" href={doSite('/privacidade')} target="_blank" rel="noopener">
              {x}
            </a>
          ),
          (x) => (
            <a className="dourado" href={doSite('/termos')} target="_blank" rel="noopener">
              {x}
            </a>
          ),
        ])}
      </p>
    </>
  )
}
