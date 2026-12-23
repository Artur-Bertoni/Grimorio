import { useState } from 'react'
import { Formulario } from '@/shared/forms/form'
import { ASSUNTOS, camposSuporte, enviaSuporte, type PedidoSuporte } from '@/features/support/support'

const VAZIO: PedidoSuporte = { assunto: ASSUNTOS[0], mensagem: '', contato: '' }

export function Suporte() {
  const [n, setN] = useState(0)
  return (
    <>
      <p className="lead" data-monta>
        Conte o que aconteceu.
      </p>
      <div data-monta>
        <Formulario
          key={n}
          campos={camposSuporte()}
          valor={VAZIO}
          fechar={() => setN((x) => x + 1)}
          o={{
            rotSalvar: 'Enviar',
            rotOcupado: 'Enviando…',
            espera: true,
            naPagina: true,
            intro: (
              <>
                Quer ajudar a manter o Grimório no ar?{' '}
                <a href="/sobre#apoie" target="_blank" rel="noopener">
                  Apoie o projeto
                </a>
                .
              </>
            ),
            salvar: enviaSuporte,
          }}
        />
      </div>
    </>
  )
}
