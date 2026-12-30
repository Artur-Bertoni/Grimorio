import { t as traduz } from '@/shared/i18n/i18n'
import { useState, type CSSProperties, type MouseEvent } from 'react'
import { preCarrega } from './registry'
import { MiniMundo } from './preview'
import { IconeCadeado } from '@/shared/ui/icons'
import { paletaDe } from '@/theme/scheme'
import { CORPO, ESTILOS, TEMAS } from '@/theme/themes'

export function CartaoTema({
  k,
  ativo,
  etiquetas,
  escolhe,
  estatico,
  situacao,
  trancado,
}: Readonly<{
  k: string
  ativo: boolean
  etiquetas: { escolhido: boolean; sugerido: boolean; seu: boolean }
  escolhe?: (k: string, e: MouseEvent<HTMLButtonElement>) => void
  estatico?: boolean
  situacao?: string
  trancado?: boolean
}>) {
  const [vivo, setVivo] = useState(false)
  const t = TEMAS[k]
  if (!t) return null
  const e = ESTILOS[t.estilo] ?? ESTILOS.terror
  const { v, esquema } = paletaDe(k)
  const cores = {
    '--p-bg': v.bg,
    '--p-fg': v.fg,
    '--p-fg2': v.fg2,
    '--p-line': v.line2,
    '--p-blood': v.blood,
    '--p-gold': v.gold,
  } as CSSProperties
  const foto = '/images/worlds/' + k + (esquema === 'light' ? '-claro' : '-escuro') + '.webp'
  const algumaEtiqueta = etiquetas.escolhido || etiquetas.sugerido || etiquetas.seu
  const miolo = (
    <>
      <b style={{ fontFamily: e?.disp }}>{t.nome}</b>
      <span className="tfrase" style={{ fontFamily: e?.body ?? CORPO }}>
        {t.frase}
      </span>
      {situacao && <span className="tsit">{situacao}</span>}
      {algumaEtiqueta && (
        <span className="tetqs">
          {etiquetas.escolhido && <span className="tesc">{traduz('Escolhido')}</span>}
          {etiquetas.sugerido && <span className="tsug">{traduz('Sugerido')}</span>}
          {etiquetas.seu && <span className="tseu">{traduz('Seu tema')}</span>}
        </span>
      )}
    </>
  )
  if (estatico)
    return (
      <span className="temacard" style={cores}>
        <img className="tfoto" src={foto} alt="" />
        {miolo}
      </span>
    )
  return (
    <button
      type="button"
      className={'temacard' + (trancado ? ' preso' : '')}
      data-tema={k}
      aria-pressed={ativo}
      aria-disabled={trancado || undefined}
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
      <img className="tfoto" src={foto} alt="" loading="lazy" decoding="async" />
      <MiniMundo tema={k} vivo={vivo} />
      {miolo}
      {ativo && (
        <span className="tuso" aria-hidden="true">
          {traduz('em uso')}
        </span>
      )}
      {trancado && (
        <span className="tcad">
          <IconeCadeado fechado />
        </span>
      )}
    </button>
  )
}
