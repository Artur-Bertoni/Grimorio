import { useEffect, useState } from 'react'
import { api } from '@/shared/lib/api'
import { aviso } from '@/shared/layers/layers'
import { falhou } from './common'

export function Apoiadores() {
  const [nomes, setNomes] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    api<{ texto?: string }>('/api/publico/texto/apoiadores')
      .then((j) => setNomes(j.texto ?? ''))
      .catch(falhou)
  }, [])

  async function salva(): Promise<void> {
    setSalvando(true)
    try {
      await api('/api/admin/textos/apoiadores', { method: 'PUT', body: { texto: nomes } })
      aviso('Lista de apoiadores salva', 'ok')
    } catch (e) {
      falhou(e)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <p className="lead" data-monta>
        Aparecem na página Sobre. Com a lista vazia, a parte não aparece.
      </p>
      <div className="form" data-monta>
        <label>
          <span>Um nome por linha</span>
          <textarea
            id="apNomes"
            rows={10}
            aria-describedby="apNomesD"
            value={nomes}
            onChange={(e) => setNomes(e.target.value)}
          />
          <span className="dica" id="apNomesD">
            Só quem autorizou o nome.
          </span>
        </label>
        <div className="linha">
          <button
            type="button"
            className="btn"
            id="apOk"
            disabled={salvando}
            aria-busy={salvando || undefined}
            onClick={() => {
              void salva()
            }}
          >
            Salvar a lista
          </button>
          <a className="btn sec m" href="/sobre#apoiadores" target="_blank" rel="noopener">
            Ver na página Sobre
          </a>
        </div>
      </div>
    </>
  )
}
