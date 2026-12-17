import type { CursorTema } from '../../types'

/* ---------- CURSOR: SETA E LUPA ---------- */

function desenha(corpo: string, x: number, y: number, reserva: string): string {
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>" + corpo + '</svg>'
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${reserva}`
}

const SETA = 'M2 2 2 19 6.6 14.8 9.8 21.6 13 20.2 9.9 13.6 16 13.6Z'

const BASE = "<path d='" + SETA + "' fill='#e9e4d8' stroke='#0b0b0a' stroke-width='1.3' stroke-linejoin='round'/>"
  + "<path d='M3.8 14.6 7 11.6' stroke='#a3261f' stroke-width='1.4' stroke-linecap='round'/>"

const LUPA = "<circle cx='8' cy='8' r='5.6' fill='#e9e4d8' fill-opacity='.2' stroke='#0b0b0a' stroke-width='3.4'/>"
  + "<circle cx='8' cy='8' r='5.6' fill='none' stroke='#d9a441' stroke-width='1.6'/>"
  + "<path d='M12.4 12.4 21 21' stroke='#0b0b0a' stroke-width='4.4' stroke-linecap='round'/>"
  + "<path d='M12.8 12.8 20.6 20.6' stroke='#e9e4d8' stroke-width='2.2' stroke-linecap='round'/>"
  + "<path d='M5.4 6.2a3 3 0 0 1 2-1.6' fill='none' stroke='#e9e4d8' stroke-width='1' stroke-linecap='round'/><circle cx='8' cy='8' r='.9' fill='#a3261f'/>"

const cursor: CursorTema = { base: desenha(BASE, 2, 2, 'auto'), ponteiro: desenha(LUPA, 8, 8, 'pointer') }

export default cursor
