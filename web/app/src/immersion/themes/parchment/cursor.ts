import type { CursorTema } from '../../types'

/* ---------- CURSOR ---------- */

const PENA = "%3Cpath d='M9.5 7.5C17 4 27 10 30 30 22.5 27 11.5 21 7.5 9.5Z' fill='%23f2e8d6' stroke='%232a2218' stroke-width='1.2' stroke-linejoin='round'/%3E%3Cpath d='M4 4 29 29M13 10.5l-2.5 4M17 13l-3 4.5M21 16.5l-3 5M24.5 20.5l-2.5 5' stroke='%232a2218' stroke-width='1' stroke-linecap='round' fill='none'/%3E%3Cpath d='M1.5 1.5 7.5 4.6 4.6 7.5Z' fill='%232a2218'/%3E"
const svgCursor = (extra: string) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E${PENA}${extra}%3C/svg%3E") 2 2, auto`
const cursor: CursorTema = {
  base: svgCursor(''),
  ponteiro: svgCursor("%3Ccircle cx='3' cy='3' r='2.3' fill='%238c2f1f' stroke='%23f2e8d6' stroke-width='.8'/%3E"),
}

export default cursor
