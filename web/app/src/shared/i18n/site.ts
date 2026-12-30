import { idiomaAgora, type Idioma } from './i18n'

/* ---------- ENDERECOS DAS PAGINAS PUBLICAS ---------- */

export function enderecoNoIdioma(caminho: string, idioma: Idioma): string {
  return '/' + idioma + semIdioma(caminho)
}

export function semIdioma(caminho: string): string {
  return caminho.replace(/^\/(?:pt|en|es)(?=\/|$)/, '') || '/'
}

export const doSite = (caminho: string): string => enderecoNoIdioma(caminho, idiomaAgora())
