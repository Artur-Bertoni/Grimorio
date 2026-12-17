import type { CursorTema } from '../../types'

/* ---------- CURSOR ---------- */

const MIRA = "<path d='M12 2v6M12 16v6M2 12h6M16 12h6' stroke='%23070612' stroke-width='3.4'/><path d='M12 2v6M12 16v6M2 12h6M16 12h6' stroke='%235ff0e2' stroke-width='1.4'/>"
const PONTO = "<rect x='10.5' y='10.5' width='3' height='3' fill='%23ef4fd2' stroke='%23070612' stroke-width='1'/>"
const TRAVA = "<path d='M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4' stroke='%23070612' stroke-width='3.2'/><path d='M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4' stroke='%23ef4fd2' stroke-width='1.4'/>"

function desenha(corpo: string): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><g fill='none' stroke-linecap='square'>${corpo}</g></svg>`
  return `url("data:image/svg+xml,${svg.replaceAll('<', '%3C').replaceAll('>', '%3E')}") 12 12, crosshair`
}

const cursor: CursorTema = { base: desenha(MIRA + PONTO), ponteiro: desenha(MIRA + PONTO + TRAVA) }

export default cursor
