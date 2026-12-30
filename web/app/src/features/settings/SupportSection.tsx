import { doSite } from '@/shared/i18n/site'
import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useState } from 'react'
import { Formulario } from '@/shared/forms/form'
import { ASSUNTOS, camposSuporte, enviaSuporte, type PedidoSuporte } from '@/features/support/support'

const VAZIO: PedidoSuporte = { assunto: ASSUNTOS[0], mensagem: '', contato: '' }

export function Suporte() {
  const [n, setN] = useState(0)
  return (
    <>
      <p className="lead" data-monta>
        {t('Conte o que aconteceu.')}
      </p>
      <div className="colunaform" data-monta>
        <Formulario
          key={n}
          campos={camposSuporte()}
          valor={VAZIO}
          fechar={() => setN((x) => x + 1)}
          o={{
            rotSalvar: t('Enviar'),
            rotOcupado: t('Enviando…'),
            espera: true,
            naPagina: true,
            intro: (
              <>
                {frase(t('Quer ajudar a manter o Grimório no ar? <1>Apoie o projeto</1>.'), [
                  (x) => (
                    <a href={doSite('/sobre#apoie')} target="_blank" rel="noopener">
                      {x}
                    </a>
                  ),
                ])}
              </>
            ),
            salvar: enviaSuporte,
          }}
        />
      </div>
    </>
  )
}
