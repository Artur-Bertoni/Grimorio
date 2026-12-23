import { useEffect, useState, type MouseEvent } from 'react'
import { lojaApp, marcaTourVisto, tourVisto } from '@/shared/state/state'
import { carregaTema, IDS } from './registry'
import { CartaoTema } from '@/features/settings/Appearance'
import { origemDoClique, temaAtivo, trocarTema } from '@/theme/apply'
import { gravaPreferencia, mostraPrevia } from '@/theme/preference'
import { ESTILOS, TEMAS } from '@/theme/themes'
import { aviso, janela } from '@/shared/layers/layers'

const VISTO = 'guia-inicio-prologo'

let aberto: Promise<void> | null = null

export function prologoVisto(): boolean {
  return tourVisto(VISTO)
}

function useFrases(): Record<string, string> {
  const [frases, setFrases] = useState<Record<string, string>>({})
  useEffect(() => {
    let vivo = true
    for (const id of IDS) {
      carregaTema(id)
        .then((m) => {
          if (vivo && m.prologo) setFrases((f) => ({ ...f, [id]: m.prologo }))
        })
        .catch(() => undefined)
    }
    return () => {
      vivo = false
    }
  }, [])
  return frases
}

function Prologo({ fechar, escolheu }: Readonly<{ fechar: () => void; escolheu: (k: string) => void }>) {
  const frases = useFrases()
  const cid = lojaApp.get().cid
  const [atual, setAtual] = useState(() => temaAtivo(cid, lojaApp.get().mesa?.tema ?? ''))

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
        Toda mesa precisa de um lugar. Escolha o mundo onde suas histórias vão acontecer: dá para trocar quando quiser.
      </p>
      <div className="prmundos">
        {Object.entries(ESTILOS).map(([est, e]) => {
          const ks = Object.keys(TEMAS).filter((k) => TEMAS[k]?.estilo === est)
          if (!ks.length) return null
          return (
            <section key={est} className="prgrupo" aria-label={e.nome}>
              <span className="temagen">{e.nome}</span>
              <div className="prlista">
                {ks.map((k) => (
                  <div key={k} className="prmundo">
                    <CartaoTema
                      k={k}
                      ativo={atual === k}
                      etiquetas={{ escolhido: false, sugerido: false, seu: false }}
                      escolhe={escolhe}
                    />
                    {frases[k] && <p className="prfrase">{frases[k]}</p>}
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
      <div className="addrow prfim">
        <button type="button" className="btn" data-prologo="entra" onClick={entra}>
          Entrar em {TEMAS[atual]?.nome ?? 'este mundo'}
        </button>
        <button type="button" className="btn fant" data-prologo="pula" onClick={fechar}>
          Pular
        </button>
      </div>
    </div>
  )
}

export function abrePrologo(): Promise<void> {
  aberto ??= new Promise<void>((pronto) => {
    let escolhido = ''
    janela(
      'Escolha seu mundo',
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
            aviso('Seu mundo é ' + (TEMAS[escolhido]?.nome ?? escolhido) + '. Nesta mesa vale o tema do grupo.', 'ok')
          aberto = null
          pronto()
        },
      },
    )
  })
  return aberto
}
