import { t } from '@/shared/i18n/i18n'
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { encaixa } from '@/theme/panels'
import { paletaDe } from '@/theme/scheme'
import { nomeDosFestivos } from '@/theme/season-texts'
import { gruposDeTemas } from '@/theme/seasons'
import { ESTILOS } from '@/theme/themes'

/* ---------- OS TEMAS EM PAINEIS, UM POR ESTILO ---------- */

const CARTAO = 196

function useColunas() {
  const ref = useRef<HTMLDivElement>(null)
  const [colunas, setColunas] = useState(4)
  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    const mede = () => setColunas(Math.max(2, Math.floor(g.clientWidth / CARTAO)))
    mede()
    const ro = new ResizeObserver(mede)
    ro.observe(g)
    return () => ro.disconnect()
  }, [])
  return { ref, colunas }
}

const tons = (ks: readonly string[]): string => {
  const cores = ks.map((k) => paletaDe(k).v.gold)
  return cores.length > 1 ? `linear-gradient(90deg, ${cores.join(', ')})` : (cores[0] ?? '')
}

export function PaineisDeTema({
  renderiza,
  mostra,
}: Readonly<{ renderiza: (k: string) => ReactNode; mostra?: (k: string) => boolean }>) {
  const { ref, colunas } = useColunas()
  const grupos = gruposDeTemas(nomeDosFestivos())
    .map((g) => ({ ...g, ks: mostra ? g.ks.filter(mostra) : g.ks }))
    .filter((g) => g.ks.length)
  const tamanhos = grupos.map((g) => g.ks.length).join()
  const filas = useMemo(() => encaixa(tamanhos.split(',').map(Number), colunas), [tamanhos, colunas])
  return (
    <div className="temas" ref={ref}>
      {filas.map((fila) => (
        <div key={grupos[fila[0]?.i ?? 0]?.id} className="temafila">
          {fila.map((p) => {
            const g = grupos[p.i]
            if (!g) return null
            return (
              <section
                key={g.id}
                className="temapainel"
                aria-label={g.nome}
                data-monta
                data-temagrupo={g.id}
                style={{ flex: p.colunas + ' 1 0', '--tons': tons(g.ks) } as CSSProperties}
              >
                <span className="temagen">
                  <b style={{ fontFamily: ESTILOS[g.id]?.disp }}>{g.nome}</b>
                  <span>{ESTILOS[g.id]?.frase ?? t('Abrem perto de cada data')}</span>
                </span>
                <div className="temalist" style={{ gridTemplateColumns: `repeat(${p.colunas}, minmax(0, 1fr))` }}>
                  {g.ks.map((k, i) => (
                    <div
                      key={k}
                      style={i === g.ks.length - 1 && p.sobra ? { gridColumn: 'span ' + (p.sobra + 1) } : undefined}
                    >
                      {renderiza(k)}
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      ))}
    </div>
  )
}
