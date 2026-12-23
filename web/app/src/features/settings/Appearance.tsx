import { useState, type CSSProperties, type MouseEvent } from 'react'
import { useApp, useVocab } from '@/shared/state/state'
import { aviso } from '@/shared/layers/layers'
import { NomeDaIa } from './AiName'
import { VitrineDoTema } from './ThemeShowcase'
import { preCarrega } from '@/immersion/registry'
import { MiniMundo } from '@/immersion/preview'
import { origemDoClique, segueMesa, temaAtivo, temaDaCampanha, temaPessoal, trocarTema } from '@/theme/apply'
import { gravaPreferencia, mostraPrevia, useTema } from '@/theme/preference'
import { CHAVE_ESQUEMA, paletaDe, prefEsquema, type PrefEsquema } from '@/theme/scheme'
import { CORPO, ESTILOS, TEMAS } from '@/theme/themes'

export function CartaoTema({
  k,
  ativo,
  etiquetas,
  escolhe,
  estatico,
}: Readonly<{
  k: string
  ativo: boolean
  etiquetas: { escolhido: boolean; sugerido: boolean; seu: boolean }
  escolhe?: (k: string, e: MouseEvent<HTMLButtonElement>) => void
  estatico?: boolean
}>) {
  const [vivo, setVivo] = useState(false)
  const t = TEMAS[k]
  if (!t) return null
  const e = ESTILOS[t.estilo] ?? ESTILOS.terror
  const { v } = paletaDe(k)
  const cores = {
    '--p-bg': v.bg,
    '--p-fg': v.fg,
    '--p-fg2': v.fg2,
    '--p-line': v.line2,
    '--p-blood': v.blood,
    '--p-gold': v.gold,
  } as CSSProperties
  const algumaEtiqueta = etiquetas.escolhido || etiquetas.sugerido || etiquetas.seu
  const miolo = (
    <>
      <b style={{ fontFamily: e?.disp }}>{t.nome}</b>
      <span className="tblk" data-est={t.estilo} style={{ fontFamily: e?.body ?? CORPO }}>
        Estilo {e?.nome}
      </span>
      <span className="tsw">
        <i style={{ background: v.blood }} />
        <i style={{ background: v.blood2 }} />
        <i style={{ background: v.gold }} />
        <i style={{ background: v.fg2 }} />
      </span>
      {algumaEtiqueta && (
        <span className="tetqs">
          {etiquetas.escolhido && <span className="tesc">escolhido</span>}
          {etiquetas.sugerido && <span className="tsug">sugerido</span>}
          {etiquetas.seu && <span className="tseu">seu tema</span>}
        </span>
      )}
    </>
  )
  if (estatico)
    return (
      <span className="temacard" style={cores}>
        {miolo}
      </span>
    )
  return (
    <button
      type="button"
      className="temacard"
      data-tema={k}
      aria-pressed={ativo}
      style={cores}
      onClick={(ev) => escolhe?.(k, ev)}
      onPointerEnter={(ev) => {
        if (ev.pointerType === 'mouse') {
          preCarrega(k)
          setVivo(true)
        }
      }}
      onPointerLeave={() => setVivo(false)}
      onFocus={() => {
        preCarrega(k)
        setVivo(true)
      }}
      onBlur={() => setVivo(false)}
    >
      <MiniMundo tema={k} vivo={vivo} />
      {miolo}
    </button>
  )
}

const ESQUEMAS: ReadonlyArray<readonly [PrefEsquema, string]> = [
  ['', 'Do tema'],
  ['escuro', 'Escuro'],
  ['claro', 'Claro'],
  ['sistema', 'Como o aparelho'],
]

function Esquema() {
  useTema()
  const atual = prefEsquema()
  return (
    <div className="fld" data-monta>
      <span className="flb">Claro ou escuro</span>
      <div className="fchips m0">
        {ESQUEMAS.map(([k, rot]) => (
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
      <p className="sm muted">Vale para todos os temas, o da mesa inclusive.</p>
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
  const mestre = useApp((e) => e.papel === 'MESTRE')

  function escolhe(k: string, e: MouseEvent<HTMLButtonElement>): void {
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
    aviso(temaMesa ? 'Voltou ao tema da mesa' : 'Voltou ao seu tema', 'ok')
  }

  return (
    <>
      <Esquema />
      <div className="fld mt-4">
        <span className="flb">Tema</span>
        <p className="sm muted m0 mb-2">
          {dentro
            ? 'Clique num tema para experimentar pelas telas. Defina ou cancele na barra embaixo.'
            : 'Vale fora das ' + vmin('campanhas') + '.'}
        </p>
        <div className="temasvit">
          <div className="temas">
            {Object.entries(ESTILOS).map(([id, e]) => {
              const ks = Object.keys(TEMAS).filter((k) => TEMAS[k]?.estilo === id)
              if (!ks.length) return null
              return (
                <div key={id} data-monta>
                  <span className="temagen">{e.nome}</span>
                  <div className="temalist">
                    {ks.map((k) => (
                      <CartaoTema
                        key={k}
                        k={k}
                        ativo={ativo === k}
                        etiquetas={{
                          escolhido: dentro && k === escolhido,
                          sugerido: dentro && k === temaMesa,
                          seu: !dentro && k === pessoal,
                        }}
                        escolhe={escolhe}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
          <VitrineDoTema tema={ativo} />
        </div>
        {dentro && escolhido && (
          <div className="addrow mt-4">
            <button type="button" className="btn fant" id="temaLimpa" onClick={limpa}>
              {temaMesa ? 'Voltar ao tema da mesa' : 'Voltar ao meu tema'}
            </button>
          </div>
        )}
        <p className="sm muted">Vale só para você, neste aparelho.</p>
      </div>
      <div className="fld mt-4" data-monta>
        <span className="flb">Tema das {vmin('campanhas')}</span>
        <div className="fchips m0">
          <button
            type="button"
            className="fchip"
            data-segue="1"
            aria-pressed={segue}
            onClick={() => gravaPreferencia('grim_segue', '')}
          >
            Seguir o tema de cada mesa
          </button>
          <button
            type="button"
            className="fchip"
            data-segue="0"
            aria-pressed={!segue}
            onClick={() => gravaPreferencia('grim_segue', '0')}
          >
            Usar sempre o meu tema
          </button>
        </div>
        <p className="sm muted">
          Cada {vmin('campanha')} abre no tema sugerido pelo {vmin('mestre')}, a não ser que você tenha escolhido outro.
        </p>
      </div>
      {dentro && mestre && <NomeDaIa />}
    </>
  )
}
