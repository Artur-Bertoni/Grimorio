import { Fragment, type ReactNode } from 'react'

/* ---------- FRASE COM PEDACOS DE TELA ---------- */

const MARCA = /<(\d+)(?:\/>|>([\s\S]*?)<\/\1>)/

export function frase(texto: string, partes: readonly ((x: ReactNode) => ReactNode)[]): ReactNode {
  const saida: ReactNode[] = []
  let resto = texto
  for (let m = MARCA.exec(resto); m; m = MARCA.exec(resto)) {
    if (m.index) saida.push(resto.slice(0, m.index))
    const dentro = m[2] === undefined ? null : frase(m[2], partes)
    saida.push(<Fragment key={saida.length}>{partes[Number(m[1]) - 1]?.(dentro) ?? dentro}</Fragment>)
    resto = resto.slice(m.index + m[0].length)
  }
  if (resto) saida.push(resto)
  return saida.length === 1 ? saida[0] : saida
}
