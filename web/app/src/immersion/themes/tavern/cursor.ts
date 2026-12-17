import type { CursorTema } from '../../types'

/* ---------- CURSOR: MANOPLA ---------- */

const FERRO = '%233d3a36'
const BRILHO = '%23a59d8f'
const CONTORNO = '%23140d07'
const REBITE = '%23d4a83a'

function svg(corpo: string): string {
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E${corpo}%3C/svg%3E")`
}

const SETA = svg(
  `%3Cpath d='M3 2v22l5.6-5.2 4 9.2 4-1.8-4-9H20z' fill='${FERRO}' stroke='${CONTORNO}' stroke-width='1.4' stroke-linejoin='round'/%3E`
  + `%3Cpath d='M5 6v13' stroke='${BRILHO}' stroke-width='1.2' stroke-linecap='round'/%3E`
  + `%3Cpath d='M4.4 12.5h5.2M4.4 16.6h7.6' stroke='${CONTORNO}' stroke-width='.9'/%3E`
  + `%3Ccircle cx='7' cy='9.5' r='1.3' fill='${REBITE}'/%3E`,
)

const MANOPLA = svg(
  `%3Cpath d='M11 13V4.2a2.4 2.4 0 0 1 4.8 0V12h1.6a2.2 2.2 0 0 1 4.2.6 2.2 2.2 0 0 1 4 1.2v6.4c0 2.4-1.2 4-3 5H11.6L7.4 20.6a2.2 2.2 0 0 1 3.1-3.1L11 18z' fill='${FERRO}' stroke='${CONTORNO}' stroke-width='1.3' stroke-linejoin='round'/%3E`
  + `%3Cpath d='M11 7.4h4.8M11 10.4h4.8M17.4 12.4v5M21.6 13v5' stroke='${CONTORNO}' stroke-width='.9' stroke-linecap='round'/%3E`
  + `%3Cpath d='M12.6 4.6v7' stroke='${BRILHO}' stroke-width='1' stroke-linecap='round'/%3E`
  + `%3Cpath d='M10.4 25.2h13l.8 5.2H9.6z' fill='${FERRO}' stroke='${CONTORNO}' stroke-width='1.2' stroke-linejoin='round'/%3E`
  + `%3Ccircle cx='13' cy='27.8' r='1' fill='${REBITE}'/%3E%3Ccircle cx='21' cy='27.8' r='1' fill='${REBITE}'/%3E`,
)

const cursor: CursorTema = {
  base: `${SETA} 3 2, auto`,
  ponteiro: `${MANOPLA} 13 2, pointer`,
}

export default cursor
