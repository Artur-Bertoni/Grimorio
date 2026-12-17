import type { CursorTema } from '../../types'

/* ---------- CURSOR ---------- */

function desenha(svg: string, x: number, y: number, reserva: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${reserva}`
}

const FOLHA = "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>"
  + "<path d='M2 2C10 2.4 19.6 6.4 20.6 15.2c-4.8 4-12.6 3-15.8-2.8C2.8 9 2 5.4 2 2z' fill='#55a271' stroke='#0b1409' stroke-width='1.3' stroke-linejoin='round'/>"
  + "<path d='M2.6 2.6 17.4 17.4M8 8l1-3.4M11.6 11.6l1.6-3.6M8 8 4.8 9.2M11.6 11.6 7.6 13' fill='none' stroke='#0b1409' stroke-width='.9' stroke-linecap='round'/></svg>"

const FLECHA = "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>"
  + "<path d='M2 2 11.4 5.2 8.3 6.6 19.6 17.9 17.9 19.6 6.6 8.3 5.2 11.4z' fill='#ddc268' stroke='#0b1409' stroke-width='1.2' stroke-linejoin='round'/>"
  + "<path d='M17 21.2 15.4 19.6M21.2 17 19.6 15.4M19.4 22.2 17.6 20.4M22.2 19.4 20.4 17.6' fill='none' stroke='#55a271' stroke-width='1.4' stroke-linecap='round'/></svg>"

const cursor: CursorTema = { base: desenha(FOLHA, 2, 2, 'auto'), ponteiro: desenha(FLECHA, 2, 2, 'pointer') }

export default cursor
