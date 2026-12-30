import { t as traduz } from '@/shared/i18n/i18n'
import { useState } from 'react'
import { mudaCampanha, useGuia } from '@/shared/state/guide'
import { publicaCampanhaNaMesa } from '@/shared/state/state'
import { VOCAB_PADRAO } from '@/shared/lib/vocab'
import { aviso } from '@/shared/layers/layers'

const CHAVES = Object.keys(VOCAB_PADRAO)

export function Vocabulario() {
  const atual = useGuia((e) => e.guia?.campanha.vocab)
  const [v, setV] = useState<Record<string, string>>(() => ({ ...atual }))

  function salva(): void {
    const limpo: Record<string, string> = {}
    for (const k of CHAVES) {
      const t = (v[k] ?? '').trim()
      if (t) limpo[k] = t
    }
    mudaCampanha((c) => ({ ...c, vocab: limpo }))
    publicaCampanhaNaMesa()
    aviso(traduz('Vocabulário salvo'), 'ok')
  }

  return (
    <section className="fld fldvoc" aria-labelledby="vcT" data-monta>
      <h3 className="flb" id="vcT">
        {traduz('Vocabulário')}
      </h3>
      <p className="sm muted m0">{traduz('Troque os nomes para os do seu sistema. Vazio volta ao padrão.')}</p>
      <div className="fgrid vocgrid">
        {CHAVES.map((k) => (
          <label key={k} className="rotulo fc fc-p">
            {VOCAB_PADRAO[k]}
            <input
              className="inp"
              data-voc={k}
              placeholder={VOCAB_PADRAO[k]}
              value={v[k] ?? ''}
              autoComplete="off"
              onChange={(e) => setV({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="linha">
        <button type="button" className="btn sec m" id="vcGo" onClick={salva}>
          {traduz('Salvar o vocabulário')}
        </button>
      </div>
    </section>
  )
}
