import type { CursorTema } from '../../types'

/* ---------- CURSOR: PRATA E LUA ---------- */

function desenha(corpo: string, x: number, y: number, reserva: string): string {
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>" + corpo + '</svg>'
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${reserva}`
}

const SETA = 'M2 2 2 19 6.6 14.8 9.8 21.6 13 20.2 9.9 13.6 16 13.6Z'

const BASE = "<path d='" + SETA + "' fill='#c3cde0' stroke='#070a12' stroke-width='1.3' stroke-linejoin='round'/>"
  + "<path d='M4.2 6.5v8' stroke='#e8eef8' stroke-width='1' stroke-linecap='round'/>"
  + "<path d='M19.5 14.2a4.2 4.2 0 1 0 2.8 6.8 3.4 3.4 0 1 1-2.8-6.8Z' fill='#e8eef8' stroke='#070a12' stroke-width='.9' stroke-linejoin='round'/>"

const LUA = "<g transform='rotate(-45 12 12)'>"
  + "<path d='M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z' fill='#e8eef8' stroke='#070a12' stroke-width='1.4' stroke-linejoin='round'/>"
  + "<circle cx='8.6' cy='14.4' r='1.1' fill='#c3cde0'/><circle cx='12.4' cy='17.6' r='.8' fill='#c3cde0'/></g>"
  + "<path d='M19 3v4M17 5h4' stroke='#070a12' stroke-width='2.4' stroke-linecap='round'/>"
  + "<path d='M19 3v4M17 5h4' stroke='#7393e0' stroke-width='1.1' stroke-linecap='round'/>"

const cursor: CursorTema = { base: desenha(BASE, 2, 2, 'auto'), ponteiro: desenha(LUA, 5, 6, 'pointer') }

export default cursor
