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
    aviso('Nome salvo', 'ok')
  }

  return (
    <div className="fld mt-4" data-monta>
      <span className="flb">Nome da IA</span>
      <div className="addrow">
        <select
          id="iaA"
          className="selmini"
          aria-label="Artigo antes do nome (ao, à, a)"
          value={art}
          onChange={(e) => setArt(e.target.value)}
        >
          <option value="ao">ao</option>
          <option value="à">à</option>
          <option value="a">a</option>
        </select>
        <label className="rotulo cresce">
          {'Nome da IA'}
          <input
            id="iaN"
            className="inp"
            placeholder="Claude"
            value={nome}
            autoComplete="off"
            onChange={(e) => setNome(e.target.value)}
          />
        </label>
        <button type="button" className="btn sec" id="iaOk" onClick={salva}>
          Salvar
        </button>
      </div>
      <p className="sm muted">
        No botão da busca:{' '}
        <b id="iaPrev" className="dourado">
          {iaPergunta(nome.trim() || 'Claude', art)}
        </b>
        .
      </p>
    </div>
  )
}
