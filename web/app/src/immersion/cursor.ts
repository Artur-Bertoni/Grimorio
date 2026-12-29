import type { CursorTema, IdTema, Intensidade } from './types'

/* ---------- OS CURSORES DE CADA TEMA ---------- */

export const CURSORES: Record<IdTema, () => Promise<{ default: CursorTema }>> = {
  floresta: () => import('./themes/forest/cursor'),
  pergaminho: () => import('./themes/parchment/cursor'),
  taverna: () => import('./themes/tavern/cursor'),
  sangue: () => import('./themes/blood/cursor'),
  dossie: () => import('./themes/dossier/cursor'),
  neon: () => import('./themes/neon/cursor'),
  alien: () => import('./themes/alien/cursor'),
  abismo: () => import('./themes/abyss/cursor'),
  veu: () => import('./themes/veil/cursor'),
  luar: () => import('./themes/moonlight/cursor'),
  noir: () => import('./themes/noir/cursor'),
  cinza: () => import('./themes/steel/cursor'),
  dragao: () => import('./themes/dragon/cursor'),
  ouro: () => import('./themes/gold/cursor'),
  maldicao: () => import('./themes/curse/cursor'),
  vapor: () => import('./themes/steampunk/cursor'),
}

export function cursorPermitido(pref: boolean, i: Intensidade): boolean {
  return pref && i !== 'desligado' && i !== 'minimo'
}

/* ---------- A REGRA ---------- */

const CLICAVEL = 'a,button,[role=button],[role=switch],[role=tab],[role=menuitem],summary,label,select,[data-entrar]'
const CAMPO =
  'input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=submit],[type=color],[type=file]),textarea,[contenteditable="true"],.nl'

const REGRA = `@media (pointer:fine){
  html[data-cursor]{cursor:var(--cursor)}
  html[data-cursor]:active-view-transition{cursor:var(--cursor-ponteiro)}
  html[data-cursor] :is(p,li,dd,dt,td,th,blockquote,figcaption,h1,h2,h3,h4,h5,h6,pre,code){cursor:var(--cursor-texto,text)}
  html[data-cursor] :is(${CLICAVEL}),html[data-cursor] :is(${CLICAVEL}) *{cursor:var(--cursor-ponteiro)}
  html[data-cursor] :is(${CAMPO}){cursor:var(--cursor-texto,text)}
  html[data-cursor] :is(.mapwrap,.mapwrap *,#mpCanvas){cursor:revert-layer}
}`

let folha: CSSStyleSheet | null = null

function poeRegra(): void {
  if (folha) return
  folha = new CSSStyleSheet()
  folha.replaceSync(REGRA)
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, folha]
}

/* ---------- A COPIA PARA A PROXIMA PAGINA ---------- */

const GUARDADO = 'grim_cursor'

type Trio = { base: string; ponteiro: string; texto: string }
type Guardado = { regra?: string; cursores?: Record<string, Trio> }

function guarda(tema: string | undefined, c: Trio): void {
  if (!tema) return
  try {
    const g = JSON.parse(localStorage.getItem(GUARDADO) || '{}') as Guardado
    const atual = g.cursores?.[tema]
    if (g.regra === REGRA && atual?.base === c.base && atual.ponteiro === c.ponteiro && atual.texto === c.texto) return
    localStorage.setItem(GUARDADO, JSON.stringify({ regra: REGRA, cursores: { ...g.cursores, [tema]: c } }))
  } catch {
    /* ignorado */
  }
}

export function vesteCursor(c: CursorTema | undefined, liga: boolean): void {
  const r = document.documentElement
  const ok = !!c && liga
  if (ok) poeRegra()
  r.toggleAttribute('data-cursor', ok)
  if (ok && c) {
    const trio = { base: c.base, ponteiro: c.ponteiro ?? c.base, texto: c.texto ?? 'text' }
    r.style.setProperty('--cursor', trio.base)
    r.style.setProperty('--cursor-ponteiro', trio.ponteiro)
    r.style.setProperty('--cursor-texto', trio.texto)
    guarda(r.dataset.tema, trio)
  }
}
