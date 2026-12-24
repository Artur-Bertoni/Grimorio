import { esquemaDe } from './scheme'
import { CORPO, ESTILOS, TEMAS } from './themes'

export function peleLocal(id: string | null | undefined): Record<string, string> | undefined {
  const tema = id ? TEMAS[id] : undefined
  if (!tema) return undefined
  const estilo = ESTILOS[tema.estilo]
  const esquema = esquemaDe(tema)
  const pele: Record<string, string> = {
    ...(esquema === tema.esquema ? tema.v : tema.alt),
    disp: estilo?.disp ?? '',
    body: estilo?.body ?? CORPO,
  }
  const out: Record<string, string> = { 'color-scheme': esquema }
  for (const [k, v] of Object.entries(pele)) if (v) out['--' + k] = v
  return out
}

export function vestePele(el: HTMLElement, pele: Record<string, string> | undefined): () => void {
  if (!pele) return () => undefined
  for (const [k, v] of Object.entries(pele)) el.style.setProperty(k, v)
  el.classList.add('pele-propria')
  return () => {
    for (const k of Object.keys(pele)) el.style.removeProperty(k)
    el.classList.remove('pele-propria')
  }
}
