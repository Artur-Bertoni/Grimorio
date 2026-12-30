import { useState, type MouseEvent } from 'react'
import { t } from '@/shared/i18n/i18n'
import { janela } from '@/shared/layers/layers'
import { gravarLocal, lerLocal } from '@/shared/state/store'
import { origemDoClique, temaAtivo, temaPessoal, trocarTema } from '@/theme/apply'
import { gravaPreferencia, mostraPrevia } from '@/theme/preference'
import { foraDeEpoca } from '@/theme/seasons'
import { situacaoDoFestivo } from '@/theme/season-texts'
import { ESTILOS, TEMAS } from '@/theme/themes'
import { CartaoTema } from './theme-card'

/* ---------- UM MUNDO DE CADA ESTILO, PARA QUEM CHEGA SEM CONTA ---------- */

const MUNDOS = ['floresta', 'sangue', 'maldicao', 'noir', 'neon', 'vapor'] as const
const VISTO = 'grim_mundo_visto'

const mundosDeAgora = (): string[] => [
  ...MUNDOS,
  ...Object.keys(TEMAS).filter((k) => TEMAS[k]?.festa && !foraDeEpoca(k)),
]

export function mundosVistos(): boolean {
  return lerLocal(VISTO) !== '' || temaPessoal() !== ''
}

function Mundos({ fechar, escolheu }: Readonly<{ fechar: () => void; escolheu: (k: string) => void }>) {
  const [atual, setAtual] = useState(() => temaAtivo(null, ''))

  function escolhe(k: string, e: MouseEvent<HTMLButtonElement>): void {
    setAtual(k)
    trocarTema(k, true, { origem: origemDoClique(e), depois: () => mostraPrevia(k) })
  }

  return (
    <div className="prologo visitante">
      <p className="prabre">{t('O Grimório muda de cara conforme o seu jogo. Escolha um para ver como fica.')}</p>
      <div className="prlista">
        {mundosDeAgora().map((k) => (
          <section key={k} className="prmundo" aria-label={ESTILOS[TEMAS[k]?.estilo ?? '']?.nome}>
            <CartaoTema
              k={k}
              ativo={atual === k}
              etiquetas={{ escolhido: false, sugerido: false, seu: false }}
              escolhe={escolhe}
              situacao={situacaoDoFestivo(k, false, false)}
            />
          </section>
        ))}
      </div>
      <p className="sm muted m0">
        {t('São {{n}} temas ao todo. Troque quando quiser em', { n: Object.keys(TEMAS).length })}{' '}
        <a className="dourado" href="/campanhas#/configuracoes/aparencia">
          {t('Configurações › Aparência')}
        </a>
        .
      </p>
      <div className="addrow prfim">
        <button
          type="button"
          className="btn"
          data-prologo="entra"
          onClick={() => {
            escolheu(atual)
            fechar()
          }}
        >
          {t('Ficar com {{tema}}', { tema: TEMAS[atual]?.nome ?? '' })}
        </button>
        <button type="button" className="btn fant" data-prologo="pula" onClick={fechar}>
          {t('Agora não')}
        </button>
      </div>
    </div>
  )
}

export function abreMundos(): void {
  let escolhido = ''
  janela(
    t('Escolha seu mundo'),
    (fechar) => (
      <Mundos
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
        gravarLocal(VISTO, '1')
        if (escolhido) gravaPreferencia('grim_tema', escolhido)
        mostraPrevia(null)
        trocarTema(temaAtivo(null, ''), true)
      },
    },
  )
}
