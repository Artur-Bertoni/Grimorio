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
  pirata: () => import('./themes/pirate/cursor'),
  hacker: () => import('./themes/hacker/cursor'),
  esqueleto: () => import('./themes/skeleton/cursor'),
  natal: () => import('./themes/christmas/cursor'),
  halloween: () => import('./themes/halloween/cursor'),
  anonovo: () => import('./themes/new-year/cursor'),
  pascoa: () => import('./themes/easter/cursor'),
}

export function cursorPermitido(pref: boolean, i: Intensidade): boolean {
  return pref && i !== 'desligado' && i !== 'minimo'
}

/* ---------- A REGRA ---------- */

const DE_MARCAR = '[type=checkbox],[type=radio],[type=range],[type=button],[type=submit],[type=color],[type=file]'
const CLICAVEL = `a,button,[role=button],[role=switch],[role=tab],[role^=menuitem],[role=option],summary,label,select,option,input:is(${DE_MARCAR}),[data-entrar]`
const CAMPO = `input:not(${DE_MARCAR}),textarea,[contenteditable="true"],.nl`
const LEITURA = 'p,li,dd,dt,td,th,blockquote,figcaption,h1,h2,h3,h4,h5,h6,pre,code,[data-txt]'

const REGRA = `@layer cursor{@media (pointer:fine){
  html[data-cursor]{cursor:var(--cursor)}
  html[data-cursor]:active-view-transition{cursor:var(--cursor-ponteiro)}
  html[data-cursor] :is(${LEITURA}){cursor:var(--cursor-leitura,var(--cursor-texto,text))}
  html[data-cursor] :is(${CLICAVEL}){cursor:var(--cursor-ponteiro);--cursor-leitura:var(--cursor-ponteiro)}
  html[data-cursor] :is(button,select,input,textarea):disabled{cursor:var(--cursor-nega,not-allowed);--cursor-leitura:var(--cursor-nega)}
  html[data-cursor] :is(${CAMPO}){cursor:var(--cursor-texto,text)}
}}`

let folha: CSSStyleSheet | null = null

function poeRegra(): void {
  if (folha) return
  folha = new CSSStyleSheet()
  folha.replaceSync(REGRA)
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, folha]
}

/* ---------- TEXTO FORA DAS TAGS DE TEXTO ---------- */

let ouvindo = false

function marcaTexto(e: Event): void {
  const el = e.target
  if (!(el instanceof HTMLElement) || el.dataset.txt !== undefined) return
  const escrito = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())
  if (escrito && getComputedStyle(el).userSelect !== 'none') el.dataset.txt = ''
}

function ouveTexto(): void {
  if (ouvindo) return
  ouvindo = true
  document.addEventListener('pointerover', marcaTexto, { passive: true })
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

const PROPRIEDADES = ['--cursor', '--cursor-ponteiro', '--cursor-texto']
let postos: string[] = []

function limpa(r: HTMLElement): void {
  for (const p of [...PROPRIEDADES, ...postos]) r.style.removeProperty(p)
  postos = []
}

export function vesteCursor(c: CursorTema | undefined, liga: boolean): void {
  const r = document.documentElement
  const ok = !!c && liga
  if (ok) {
    poeRegra()
    ouveTexto()
  }
  limpa(r)
  r.toggleAttribute('data-cursor', ok)
  if (ok && c) {
    const trio = { base: c.base, ponteiro: c.ponteiro ?? c.base, texto: c.texto ?? 'text' }
    r.style.setProperty('--cursor', trio.base)
    r.style.setProperty('--cursor-ponteiro', trio.ponteiro)
    r.style.setProperty('--cursor-texto', trio.texto)
    for (const [nome, v] of Object.entries(c.outros ?? {})) {
      r.style.setProperty('--cursor-' + nome, v)
      postos.push('--cursor-' + nome)
    }
    guarda(r.dataset.tema, trio)
  }
}
