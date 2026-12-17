import type { CursorTema } from '../../types'

/* ---------- CURSOR ---------- */

const GOTA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpath d='M3 3Q12 4 17.5 9A6.5 6.5 0 1 1 9 17.5Q4 12 3 3Z' fill='%23b3122a' stroke='%23ece4d9' stroke-width='1.2' stroke-linejoin='round'/%3E%3Cellipse cx='12.5' cy='13' rx='1.6' ry='2.4' transform='rotate(-45 12.5 13)' fill='%23ece4d9' opacity='.55'/%3E%3C/svg%3E\") 3 3, auto"
const ADAGA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cg stroke='%230a0708' stroke-width='1' stroke-linejoin='round' stroke-linecap='round'%3E%3Cpath d='M2 2 14.6 11.4 11.4 14.6Z' fill='%23ece4d9'/%3E%3Cpath d='M16.4 10.2 10.2 16.4' stroke='%230a0708' stroke-width='3.4'/%3E%3Cpath d='M16.4 10.2 10.2 16.4' stroke='%23b3122a' stroke-width='2'/%3E%3Cpath d='M13 13 19 19' stroke='%230a0708' stroke-width='3.2'/%3E%3Cpath d='M13 13 19 19' stroke='%235e0f1c' stroke-width='1.8'/%3E%3Ccircle cx='20.2' cy='20.2' r='1.8' fill='%23b3122a'/%3E%3C/g%3E%3C/svg%3E\") 2 2, pointer"

const cursor: CursorTema = { base: GOTA, ponteiro: ADAGA }

export default cursor
