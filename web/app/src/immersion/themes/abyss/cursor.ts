import type { CursorTema } from '../../types'

/* ---------- CURSOR: ARPAO E ISCA ---------- */

function desenha(corpo: string, x: number, y: number, reserva: string): string {
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>" + corpo + '</svg>'
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${reserva}`
}

const SETA = 'M2 2 2 19 6.6 14.8 9.8 21.6 13 20.2 9.9 13.6 16 13.6Z'

const BASE = "<path d='" + SETA + "' fill='#3fa5c6' stroke='#060a0d' stroke-width='1.3' stroke-linejoin='round'/>"
  + "<path d='M4.2 6.5v8' stroke='#e2ebf1' stroke-opacity='.6' stroke-width='1' stroke-linecap='round'/>"
  + "<circle cx='18' cy='18.5' r='1.7' fill='none' stroke='#060a0d' stroke-width='2.4'/><circle cx='18' cy='18.5' r='1.7' fill='none' stroke='#3fa5c6' stroke-width='1'/>"
  + "<circle cx='20.6' cy='14.6' r='1.1' fill='none' stroke='#060a0d' stroke-width='2'/><circle cx='20.6' cy='14.6' r='1.1' fill='none' stroke='#3fa5c6' stroke-width='.9'/>"

const ISCA = "<path d='M21 22C21 12 14.5 5.5 7 5.6' fill='none' stroke='#060a0d' stroke-width='3.2' stroke-linecap='round'/>"
  + "<path d='M21 22C21 12 14.5 5.5 7 5.6' fill='none' stroke='#3fa5c6' stroke-width='1.4' stroke-linecap='round'/>"
  + "<circle cx='4.5' cy='5' r='4' fill='#e8c45a' fill-opacity='.28'/>"
  + "<circle cx='4.5' cy='5' r='2.3' fill='#e8c45a' stroke='#060a0d' stroke-width='1'/><circle cx='3.8' cy='4.3' r='.7' fill='#e2ebf1'/>"

const cursor: CursorTema = { base: desenha(BASE, 2, 2, 'auto'), ponteiro: desenha(ISCA, 4, 5, 'pointer') }

export default cursor
