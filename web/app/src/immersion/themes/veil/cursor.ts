import type { CursorTema } from '../../types'

/* ---------- CURSOR: BRUMA E ESTRELA ---------- */

function desenha(corpo: string, x: number, y: number, reserva: string): string {
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>" + corpo + '</svg>'
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${reserva}`
}

const SETA = 'M2 2 2 19 6.6 14.8 9.8 21.6 13 20.2 9.9 13.6 16 13.6Z'

const BASE = "<path d='" + SETA + "' fill='#9f74e6' stroke='#0b0812' stroke-width='1.3' stroke-linejoin='round'/>"
  + "<path d='M4.2 6.5v8' stroke='#ebe4f5' stroke-opacity='.55' stroke-width='1' stroke-linecap='round'/>"
  + "<path d='M19 2.5v6M16 5.5h6' stroke='#0b0812' stroke-width='2.6' stroke-linecap='round'/>"
  + "<path d='M19 2.5v6M16 5.5h6' stroke='#e6d397' stroke-width='1.2' stroke-linecap='round'/>"

const ESTRELA = "<path d='M12 1.5C12.8 8 16 11.2 22.5 12 16 12.8 12.8 16 12 22.5 11.2 16 8 12.8 1.5 12 8 11.2 11.2 8 12 1.5Z' fill='#e6d397' stroke='#0b0812' stroke-width='1.2' stroke-linejoin='round'/>"
  + "<circle cx='12' cy='12' r='1.7' fill='#9f74e6'/>"

const cursor: CursorTema = { base: desenha(BASE, 2, 2, 'auto'), ponteiro: desenha(ESTRELA, 12, 12, 'pointer') }

export default cursor
