import { useEffect, useState } from 'react'
import { api } from '@/shared/lib/api'
import { aviso } from '@/shared/layers/layers'
import { falhou } from './common'

type Texto = { texto?: string; padrao?: boolean }
type Chave = 'privacidade' | 'termos'

const CHAVES: Chave[] = ['privacidade', 'termos']

export function TextosLegais() {
  const [valor, setValor] = useState<Record<Chave, string>>({ privacidade: '', termos: '' })
  const [padrao, setPadrao] = useState<Record<Chave, string>>({ privacidade: '', termos: '' })
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    for (const k of CHAVES) {
      api<Texto>('/api/publico/texto/' + k)
        .then((j) => {
          setValor((v) => ({ ...v, [k]: j.padrao ? '' : (j.texto ?? '') }))
          setPadrao((p) => ({ ...p, [k]: j.padrao ? (j.texto ?? '') : '' }))
        })
        .catch(falhou)
    }
  }, [])

  async function salva(): Promise<void> {
    setSalvando(true)
    try {
      await Promise.all(CHAVES.map((k) => api('/api/admin/textos/' + k, { method: 'PUT', body: { texto: valor[k] } })))
      aviso('Textos salvos', 'ok')
    } catch (e) {
      falhou(e)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <p className="lead" data-monta>
        Vazio volta ao texto padrão. Separe os parágrafos com uma linha em branco.
      </p>
      <div className="form" data-monta>
        <label>
          <span>Privacidade</span>
          <textarea
            id="txPriv"
            rows={12}
            aria-describedby="txPrivD"
            value={valor.privacidade}
            placeholder={padrao.privacidade}
            onChange={(e) => setValor((v) => ({ ...v, privacidade: e.target.value }))}
          />
          <span className="dica" id="txPrivD">
            Aparece em /privacidade.
          </span>
        </label>
        <label>
          <span>Termos de uso</span>
          <textarea
            id="txTerm"
            rows={12}
            aria-describedby="txTermD"
            value={valor.termos}
            placeholder={padrao.termos}
            onChange={(e) => setValor((v) => ({ ...v, termos: e.target.value }))}
          />
          <span className="dica" id="txTermD">
            Aparece em /termos.
          </span>
        </label>
        <div className="linha">
          <button
            type="button"
            className="btn"
            id="txOk"
            disabled={salvando}
            aria-busy={salvando || undefined}
            onClick={() => {
              void salva()
            }}
          >
            Salvar os textos
          </button>
          <a className="btn sec m" href="/privacidade" target="_blank" rel="noopener">
            Ver a página de privacidade
          </a>
        </div>
      </div>
    </>
  )
}
