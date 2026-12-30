import { t } from '@/shared/i18n/i18n'
import { useEffect, useState, type MouseEvent } from 'react'
import { lojaApp, marcaTourVisto, tourVisto } from '@/shared/state/state'
import { lerLocal } from '@/shared/state/store'
import { carregaTema, ehTema } from './registry'
import { CartaoTema } from './theme-card'
import { PaineisDeTema } from './theme-panels'
import { origemDoClique, temaAtivo, temaPessoal, trocarTema } from '@/theme/apply'
import { gravaPreferencia, mostraPrevia } from '@/theme/preference'
import { trancado } from '@/theme/seasons'
import { situacaoDoFestivo, useSouAdmin } from '@/theme/season-texts'
import { TEMAS } from '@/theme/themes'
import { aviso, janela } from '@/shared/layers/layers'

const VISTO = 'guia-inicio-prologo'

let aberto: Promise<void> | null = null

export function prologoVisto(): boolean {
  return tourVisto(VISTO) || (lerLocal('grim_mundo_visto') !== '' && temaPessoal() !== '')
}

function useFrase(tema: string): string {
  const [frase, setFrase] = useState('')
  useEffect(() => {
    let vivo = true
    if (ehTema(tema))
      carregaTema(tema)
        .then((m) => vivo && setFrase(m.prologo ?? ''))
        .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [tema])
  return frase
}

function Prologo({ fechar, escolheu }: Readonly<{ fechar: () => void; escolheu: (k: string) => void }>) {
  const cid = lojaApp.get().cid
  const admin = useSouAdmin()
  const [atual, setAtual] = useState(() => temaAtivo(cid, lojaApp.get().mesa?.tema ?? ''))

  const frase = useFrase(atual)

  function escolhe(k: string, e: MouseEvent<HTMLButtonElement>): void {
    setAtual(k)
    trocarTema(k, cid === null, { origem: origemDoClique(e), depois: () => mostraPrevia(k) })
  }

  function entra(): void {
    escolheu(atual)
    fechar()
  }

  return (
    <div className="prologo">
      <p className="prabre">
        {t(
          'Toda mesa precisa de um lugar. Escolha o mundo onde suas histórias vão acontecer: dá para trocar quando quiser.',
        )}
      </p>
      <PaineisDeTema
        mostra={(k) => !trancado(k, admin)}
        renderiza={(k) => (
          <CartaoTema
            k={k}
            ativo={atual === k}
            etiquetas={{ escolhido: false, sugerido: false, seu: false }}
            escolhe={escolhe}
            situacao={situacaoDoFestivo(k, admin, false)}
          />
        )}
      />
      <div className="addrow prfim">
        <button type="button" className="btn" data-prologo="entra" onClick={entra}>
          {t('Entrar em {{nome}}', { nome: TEMAS[atual]?.nome ?? t('este mundo') })}
        </button>
        <button type="button" className="btn fant" data-prologo="pula" onClick={fechar}>
          {t('Pular')}
        </button>
        {frase && <p className="prfrase">{frase}</p>}
      </div>
    </div>
  )
}

export function abrePrologo(): Promise<void> {
  aberto ??= new Promise<void>((pronto) => {
    let escolhido = ''
    janela(
      t('Escolha seu mundo'),
      (fechar) => (
        <Prologo
          fechar={fechar}
          escolheu={(k) => {
            escolhido = k
          }}
        />
      ),
      {
        classe: 'prologosheet',
        larga: true,
        aoFechar: () => {
          marcaTourVisto(VISTO)
          const cid = lojaApp.get().cid
          if (escolhido) gravaPreferencia('grim_tema', escolhido)
          mostraPrevia(null)
          const vale = temaAtivo(cid, lojaApp.get().mesa?.tema ?? '')
          if (escolhido && vale !== escolhido)
            aviso(
              t('Seu mundo é {{nome}}. Nesta mesa vale o tema do grupo.', {
                nome: TEMAS[escolhido]?.nome ?? escolhido,
              }),
              'ok',
            )
          aberto = null
          pronto()
        },
      },
    )
  })
  return aberto
}
