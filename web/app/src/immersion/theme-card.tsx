import { useState, type CSSProperties, type MouseEvent } from 'react'
import { preCarrega } from './registry'
import { MiniMundo } from './preview'
import { paletaDe } from '@/theme/scheme'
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
