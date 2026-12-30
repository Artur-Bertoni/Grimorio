import { t } from '@/shared/i18n/i18n'
import { frase } from '@/shared/i18n/phrase'
import { useState } from 'react'
import { iaArt, iaPergunta } from '@/features/library/search'
import { lojaApp, salvarMesa } from '@/shared/state/state'
import { aviso } from '@/shared/layers/layers'

export function NomeDaIa() {
  const [nome, setNome] = useState(() => {
    const v = lojaApp.get().mesaBruta?.iaNome
    return typeof v === 'string' ? v.trim() : ''
  })
  const [art, setArt] = useState(iaArt)

  function salva(): void {
    salvarMesa({ iaNome: nome.trim(), iaArt: art })
    aviso(t('Nome salvo'), 'ok')
  }

  return (
    <div className="fld" data-monta>
      <span className="flb">{t('Nome da IA')}</span>
      <div className="addrow">
        <label className="rotulo">
          {t('Artigo')}
          <select
            id="iaA"
            className="selmini iaart"
            aria-label={t('Artigo antes do nome (ao, à, a)')}
            value={art}
            onChange={(e) => setArt(e.target.value)}
          >
            <option value="ao">{t('ao')}</option>
            <option value="à">à</option>
            <option value="a">a</option>
          </select>
        </label>
        <label className="rotulo cresce ianome">
          {t('Nome')}
          <input
            id="iaN"
            className="inp"
            placeholder="Claude"
            value={nome}
            autoComplete="off"
            onChange={(e) => setNome(e.target.value)}
          />
        </label>
        <button type="button" className="btn sec m" id="iaOk" onClick={salva}>
          {t('Salvar')}
        </button>
      </div>
      <p className="sm muted">
        {frase(
          t('No botão da busca: <1>{{iaPergunta}}</1>.', { iaPergunta: iaPergunta(nome.trim() || 'Claude', art) }),
          [
            (x) => (
              <b id="iaPrev" className="dourado">
                {x}
              </b>
            ),
          ],
        )}
      </p>
    </div>
  )
}
