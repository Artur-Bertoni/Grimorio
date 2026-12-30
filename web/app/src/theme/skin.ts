import { esquemaDe, prefEsquema } from './scheme'
import { CORPO, ESTILOS, TEMAS, type Esquema } from './themes'

/* ---------- A PELE DE UM TEMA ---------- */

const PADRAO = 'sangue'

export type Pele = { tema: string; estilo: string; esquema: Esquema; v: Record<string, string> }

export function vesteDe(id: string): Pele & { outro: { v: Record<string, string>; esquema: Esquema } } {
  const nome = TEMAS[id] ? id : PADRAO
  const tema = TEMAS[nome] as NonNullable<(typeof TEMAS)[string]>
  const estilo = ESTILOS[tema.estilo] ?? (ESTILOS.terror as NonNullable<(typeof ESTILOS)[string]>)
  const fontes = { disp: estilo.disp, body: estilo.body ?? CORPO }
  const esquema = esquemaDe(tema)
  const outro = esquema === 'dark' ? 'light' : 'dark'
  return {
    tema: nome,
    estilo: tema.estilo,
    esquema,
    v: { ...(esquema === tema.esquema ? tema.v : tema.alt), ...fontes },
    outro: { v: { ...(outro === tema.esquema ? tema.v : tema.alt), ...fontes }, esquema: outro },
  }
}

export function peleDe(id: string): string {
  const { v, estilo, esquema, tema, outro } = vesteDe(id)
  return JSON.stringify({ v, estilo, esquema, tema, sistema: prefEsquema() === 'sistema', outro })
}
