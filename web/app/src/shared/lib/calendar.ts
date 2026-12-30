/* ---------- DATAS DO CALENDARIO ---------- */

export type Dia = { ano: number; mes: number; dia: number }

const dois = (n: number): string => String(n).padStart(2, '0')

export function chaveDoDia(d: Dia): string {
  return d.ano + '-' + dois(d.mes) + '-' + dois(d.dia)
}

export function diaDe(d: Date): Dia {
  return { ano: d.getFullYear(), mes: d.getMonth() + 1, dia: d.getDate() }
}

export function somaDias(d: Dia, n: number): Dia {
  return diaDe(new Date(d.ano, d.mes - 1, d.dia + n))
}

export function somaMeses(d: Dia, n: number): Dia {
  const alvo = new Date(d.ano, d.mes - 1 + n, 1)
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate()
  return { ano: alvo.getFullYear(), mes: alvo.getMonth() + 1, dia: Math.min(d.dia, ultimo) }
}

export function gradeDoMes(ano: number, mes: number, segundaPrimeiro = false): Dia[][] {
  const primeiro = new Date(ano, mes - 1, 1)
  const inicio = somaDias(diaDe(primeiro), -((primeiro.getDay() + (segundaPrimeiro ? 6 : 0)) % 7))
  const semanas: Dia[][] = []
  for (let s = 0; s < 6; s++) {
    const semana = Array.from({ length: 7 }, (_, i) => somaDias(inicio, s * 7 + i))
    if (s > 3 && semana.every((d) => d.mes !== mes)) break
    semanas.push(semana)
  }
  return semanas
}

export type Quando = { dia: Dia; hora: string }

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/

export function leQuando(v: string): Quando | null {
  const m = FORMATO.exec(v)
  if (!m) return null
  const dia = { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) }
  const d = new Date(dia.ano, dia.mes - 1, dia.dia)
  if (chaveDoDia(diaDe(d)) !== chaveDoDia(dia)) return null
  return { dia, hora: m[4] ? m[4] + ':' + (m[5] ?? '00') : '' }
}

export function escreveQuando(q: Quando): string {
  return chaveDoDia(q.dia) + (q.hora ? 'T' + q.hora : '')
}

export function instante(v: string): number | null {
  const q = leQuando(v)
  if (!q) return null
  const [h = 0, min = 0] = q.hora ? q.hora.split(':').map(Number) : []
  return new Date(q.dia.ano, q.dia.mes - 1, q.dia.dia, h, min).getTime()
}

export function deInstante(ms: number, comHora: boolean): string {
  const d = new Date(ms)
  return escreveQuando({ dia: diaDe(d), hora: comHora ? dois(d.getHours()) + ':' + dois(d.getMinutes()) : '' })
}
