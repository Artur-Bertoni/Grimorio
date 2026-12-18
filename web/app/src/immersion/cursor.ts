import type { CursorTema, IdTema, Intensidade } from './types'

/* ---------- OS CURSORES DE CADA TEMA ---------- */

export const CURSORES: Record<IdTema, () => Promise<{ default: CursorTema }>> = {
  floresta: () => import('./themes/forest/cursor'),
  pergaminho: () => import('./themes/parchment/cursor'),
  taverna: () => import('./themes/tavern/cursor'),
  sangue: () => import('./themes/blood/cursor'),
  dossie: () => import('./themes/dossier/cursor'),
  neon: () => import('./themes/neon/cursor'),
  abismo: () => import('./themes/abyss/cursor'),
  veu: () => import('./themes/veil/cursor'),
  luar: () => import('./themes/moonlight/cursor'),
  noir: () => import('./themes/noir/cursor'),
  cinza: () => import('./themes/steel/cursor'),
}

export function cursorPermitido(pref: boolean, i: Intensidade): boolean {
  return pref && i !== 'desligado' && i !== 'minimo'
}

/* ---------- A REGRA ---------- */

const REGRA = `@media (pointer:fine){
  html[data-cursor]{cursor:var(--cursor)}
  html[data-cursor]:active-view-transition{cursor:var(--cursor-ponteiro)}
  html[data-cursor] :is(a,button,[role=button],[role=switch],[role=tab],summary,label,select,[data-entrar]){cursor:var(--cursor-ponteiro)}
  html[data-cursor] :is(input,textarea,[contenteditable="true"],.nl){cursor:text}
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

type Guardado = { regra?: string; cursores?: Record<string, { base: string; ponteiro: string }> }

function guarda(tema: string | undefined, base: string, ponteiro: string): void {
  if (!tema) return
  try {
    const g = JSON.parse(localStorage.getItem(GUARDADO) || '{}') as Guardado
    const atual = g.cursores?.[tema]
    if (g.regra === REGRA && atual?.base === base && atual.ponteiro === ponteiro) return
    localStorage.setItem(GUARDADO, JSON.stringify({ regra: REGRA, cursores: { ...g.cursores, [tema]: { base, ponteiro } } }))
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
    const ponteiro = c.ponteiro ?? c.base
    r.style.setProperty('--cursor', c.base)
    r.style.setProperty('--cursor-ponteiro', ponteiro)
    guarda(r.dataset.tema, c.base, ponteiro)
  }
}
