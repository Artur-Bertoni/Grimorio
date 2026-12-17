import type { CursorTema } from '../../types'

/* ---------- CURSOR: ACO E PARAFUSO ---------- */

function desenha(corpo: string, x: number, y: number, reserva: string): string {
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>" + corpo + '</svg>'
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${reserva}`
}

const SETA = 'M2 2 2 19 6.6 14.8 9.8 21.6 13 20.2 9.9 13.6 16 13.6Z'

const BASE = "<path d='" + SETA + "' fill='#b9c0c7' stroke='#0c0e10' stroke-width='1.3' stroke-linejoin='round'/>"
  + "<path d='M4.2 6.5v8' stroke='#dde3e8' stroke-width='1' stroke-linecap='round'/>"
  + "<circle cx='5.2' cy='15' r='1' fill='#5e95cd' stroke='#0c0e10' stroke-width='.6'/>"

const PORCA = "<path d='" + SETA + "' fill='#5e95cd' stroke='#0c0e10' stroke-width='1.3' stroke-linejoin='round'/>"
  + "<path d='M4.2 6.5v8' stroke='#dde3e8' stroke-width='1' stroke-linecap='round'/>"
  + "<path d='M16.6 15.4 19.4 13.8 22.2 15.4V18.6L19.4 20.2 16.6 18.6Z' fill='#b9c0c7' stroke='#0c0e10' stroke-width='1.1' stroke-linejoin='round'/>"
  + "<circle cx='19.4' cy='17' r='1.1' fill='#0c0e10'/>"

const cursor: CursorTema = { base: desenha(BASE, 2, 2, 'auto'), ponteiro: desenha(PORCA, 2, 2, 'pointer') }

export default cursor
