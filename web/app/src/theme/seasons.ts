import { ESTILOS, TEMAS, type Festa } from './themes'

/* ---------- AS DATAS FESTIVAS E OS TEMAS DELAS ---------- */

const DIA_MS = 86_400_000
export const DIAS_EM_VOLTA = 7

export type Temporada = { aberta: boolean; de: number; dia: number; ate: number }

const utc = (ano: number, mes: number, dia: number): number => Date.UTC(ano, mes - 1, dia)

export function diaDaPascoa(ano: number): number {
  const a = ano % 19
  const b = Math.floor(ano / 100)
  const c = ano % 100
  const d = Math.floor(b / 4)
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return utc(ano, Math.floor(n / 31), (n % 31) + 1)
}

const DIA_DA_FESTA: Record<Festa, (ano: number) => number> = {
  natal: (ano) => utc(ano, 12, 25),
  halloween: (ano) => utc(ano, 10, 31),
  anonovo: (ano) => utc(ano, 1, 1),
  pascoa: diaDaPascoa,
}

export function hojeUtc(agora = new Date()): number {
  return Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate())
}

export function temporadaDe(festa: Festa, hoje = hojeUtc()): Temporada {
  const ano = new Date(hoje).getUTCFullYear()
  const volta = DIAS_EM_VOLTA * DIA_MS
  const dia = [ano - 1, ano, ano + 1].map(DIA_DA_FESTA[festa]).find((x) => x + volta >= hoje) as number
  return { aberta: hoje >= dia - volta, de: dia - volta, dia, ate: dia + volta }
}

export function foraDeEpoca(tema: string, hoje = hojeUtc()): boolean {
  const festa = TEMAS[tema]?.festa
  return !!festa && !temporadaDe(festa, hoje).aberta
}

export function trancado(tema: string, admin: boolean, emUso: readonly string[] = [], hoje = hojeUtc()): boolean {
  return !admin && !emUso.includes(tema) && foraDeEpoca(tema, hoje)
}

/* ---------- OS TEMAS EM GRUPOS ---------- */

export type GrupoDeTemas = { id: string; nome: string; ks: string[] }

export function gruposDeTemas(festivos: string): GrupoDeTemas[] {
  const ids = Object.keys(TEMAS)
  const grupos = Object.entries(ESTILOS).map(([id, e]) => ({
    id,
    nome: e.nome,
    ks: ids.filter((k) => TEMAS[k]?.estilo === id && !TEMAS[k]?.festa),
  }))
  grupos.push({ id: 'festivos', nome: festivos, ks: ids.filter((k) => TEMAS[k]?.festa) })
  return grupos.filter((g) => g.ks.length)
}
