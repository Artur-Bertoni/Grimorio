import { t } from '@/shared/i18n/i18n'
import type { MouseEvent } from 'react'
import { useApp, useVocab } from '@/shared/state/state'
import { aviso } from '@/shared/layers/layers'
import { TemaSurpresa } from './RandomTheme'
import { VitrineDoTema } from './ThemeShowcase'
import { CartaoTema } from '@/immersion/theme-card'
import { PaineisDeTema } from '@/immersion/theme-panels'
import { origemDoClique, segueMesa, temaAtivo, temaDaCampanha, temaPessoal, trocarTema } from '@/theme/apply'
import { gravaPreferencia, mostraPrevia, useTema } from '@/theme/preference'
import { CHAVE_ESQUEMA, prefEsquema, type PrefEsquema } from '@/theme/scheme'
import { trancado } from '@/theme/seasons'
import { avisoDoTrancado, situacaoDoFestivo, useSouAdmin } from '@/theme/season-texts'

const ESQUEMAS = (): ReadonlyArray<readonly [PrefEsquema, string]> => [
  ['', t('Do tema')],
  ['escuro', t('Escuro')],
  ['claro', t('Claro')],
  ['sistema', t('Como o aparelho')],
]

function Esquema() {
  useTema()
  const atual = prefEsquema()
  return (
    <div className="fld" data-monta>
      <span className="flb">{t('Claro ou escuro')}</span>
      <div className="fchips m0">
        {ESQUEMAS().map(([k, rot]) => (
          <button
            key={k || 'tema'}
            type="button"
            className="fchip"
            data-esquema={k || 'tema'}
            aria-pressed={atual === k}
            onClick={() => gravaPreferencia(CHAVE_ESQUEMA, k)}
          >
            {rot}
          </button>
        ))}
      </div>
      <p className="sm muted">{t('Vale para todos os temas, o da mesa inclusive.')}</p>
    </div>
  )
}

export function Aparencia({ cid }: Readonly<{ cid: number | null }>) {
  const { previa } = useTema()
  const temaMesa = useApp((e) => e.mesa?.tema ?? '')
  const { vmin } = useVocab()
  const ativo = previa ?? temaAtivo(cid, temaMesa)
  const escolhido = temaDaCampanha(cid)
  const pessoal = temaPessoal()
  const segue = segueMesa()
  const dentro = cid !== null
  const admin = useSouAdmin()
  const emUso = [pessoal, escolhido, dentro ? temaMesa : '']

  function escolhe(k: string, e: MouseEvent<HTMLButtonElement>): void {
    if (trancado(k, admin, emUso)) {
      aviso(avisoDoTrancado(k), 'aviso')
      return
    }
    const origem = origemDoClique(e)
    if (dentro) {
      const nova = k === temaAtivo(cid, temaMesa) ? null : k
      trocarTema(k, false, { origem, depois: () => mostraPrevia(nova) })
    } else {
      trocarTema(k, true, { origem, depois: () => gravaPreferencia('grim_tema', k) })
    }
  }

  function limpa(): void {
    if (cid === null) return
    gravaPreferencia('grim_tema_c' + cid, '')
    mostraPrevia(null)
    aviso(temaMesa ? t('Voltou ao tema da mesa') : t('Voltou ao seu tema'), 'ok')
  }

  return (
    <>
      <Esquema />
      <div className="fld mt-4">
        <span className="flb">{t('Tema')}</span>
        <p className="sm muted m0 mb-2">
          {dentro
            ? t('Clique num tema para experimentar pelas telas. Defina ou cancele na barra embaixo.')
            : t('Vale fora das {{campanhas}}.', { campanhas: vmin('campanhas') })}
        </p>
        <div className="temasvit">
          <div className="temascol">
            <PaineisDeTema
              renderiza={(k) => (
                <CartaoTema
                  k={k}
                  ativo={ativo === k}
                  etiquetas={{
                    escolhido: dentro && k === escolhido,
                    sugerido: dentro && k === temaMesa,
                    seu: !dentro && k === pessoal,
                  }}
                  escolhe={escolhe}
                  situacao={situacaoDoFestivo(k, admin, emUso.includes(k))}
                  trancado={trancado(k, admin, emUso)}
                />
              )}
            />
            {!dentro && <TemaSurpresa atual={ativo} />}
          </div>
          <VitrineDoTema tema={ativo} />
        </div>
        {dentro && escolhido && (
          <div className="addrow mt-4">
            <button type="button" className="btn fant" id="temaLimpa" onClick={limpa}>
              {temaMesa ? t('Voltar ao tema da mesa') : t('Voltar ao meu tema')}
            </button>
          </div>
        )}
        <p className="sm muted">{t('Vale só para você, neste aparelho.')}</p>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">{t('Tema das {{campanhas}}', { campanhas: vmin('campanhas') })}</span>
        <div className="fchips m0">
          <button
            type="button"
            className="fchip"
            data-segue="1"
            aria-pressed={segue}
            onClick={() => gravaPreferencia('grim_segue', '')}
          >
            {t('Seguir o tema de cada mesa')}
          </button>
          <button
            type="button"
            className="fchip"
            data-segue="0"
            aria-pressed={!segue}
            onClick={() => gravaPreferencia('grim_segue', '0')}
          >
            {t('Usar sempre o meu tema')}
          </button>
        </div>
        <p className="sm muted">
          {t('Cada {{campanha}} abre no tema sugerido pelo {{mestre}}, a não ser que você tenha escolhido outro.', {
            campanha: vmin('campanha'),
            mestre: vmin('mestre'),
          })}
        </p>
      </div>
    </>
  )
}
