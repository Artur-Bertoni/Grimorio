import { t } from '@/shared/i18n/i18n'
/* ---------- PRIMEIROS PASSOS ---------- */

export type PassoInicial = { ok: boolean | null; t: string; d: string; b: string; faz: () => void }

export function PrimeirosPassosLista({
  id,
  titulo = t('Primeiros passos'),
  passos,
  dispensa,
  classe = '',
}: Readonly<{
  id: string
  titulo?: string
  passos: PassoInicial[]
  dispensa: () => void
  classe?: string
}>) {
  return (
    <section className={('sec-wrap ' + classe).trim()} aria-labelledby={id} data-monta>
      <div className="sechd">
        <h2 className="sec" id={id}>
          {titulo}
        </h2>
        <button type="button" className="tbtn" onClick={dispensa}>
          {t('Dispensar')}
        </button>
      </div>
      <ol className="passos">
        {passos.map((p, i) =>
          p.ok ? (
            <li key={p.t} className="passo ok">
              <span className="pn" aria-hidden="true">
                ✓
              </span>
              <div>
                <b>
                  {p.t}
                  <span className="sr-only"> {t('(feito)')}</span>
                </b>
              </div>
            </li>
          ) : (
            <li key={p.t} className="passo">
              <span className="pn" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <b>{p.t}</b>
                <p>{p.d}</p>
              </div>
              <button type="button" className="btn sec m" onClick={p.faz}>
                {p.b}
              </button>
            </li>
          ),
        )}
      </ol>
    </section>
  )
}
