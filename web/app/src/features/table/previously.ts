/* ---------- O QUE MUDOU DESDE A ULTIMA VISITA ---------- */

export type ResumoCurto = { n?: number | string; titulo?: string; data?: string; texto?: string }
export type EvidenciaCurta = { id?: string; nome: string; img?: string; ses?: { id: string; n: number } }

export type Visto = { resumo: string; ev: string[] }

const MAX_EV = 6

export const chaveDoResumo = (r: ResumoCurto): string => String(r.n ?? '') + '|' + String(r.titulo ?? '')
export const chaveDaEvidencia = (x: EvidenciaCurta): string => x.id ?? x.nome

export function ultimoResumo(l: readonly ResumoCurto[]): ResumoCurto | null {
  let maior: ResumoCurto | null = null
  for (const r of l) {
    if (!String(r.texto ?? '').trim()) continue
    if (!maior || (Number(r.n) || 0) >= (Number(maior.n) || 0)) maior = r
  }
  return maior
}

export function anteriormente(
  resumos: readonly ResumoCurto[],
  ev: readonly EvidenciaCurta[],
  visto: Visto | null,
): { resumo: ResumoCurto; ev: EvidenciaCurta[] } | null {
  const r = ultimoResumo(resumos)
  if (!r || visto?.resumo === chaveDoResumo(r)) return null
  const novas = visto
    ? ev.filter((x) => !visto.ev.includes(chaveDaEvidencia(x)))
    : ev.filter((x) => x.ses && x.ses.n === Number(r.n))
  return { resumo: r, ev: novas.slice(0, MAX_EV) }
}

export function vistoAgora(resumos: readonly ResumoCurto[], ev: readonly EvidenciaCurta[]): Visto {
  const r = ultimoResumo(resumos)
  return { resumo: r ? chaveDoResumo(r) : '', ev: ev.map(chaveDaEvidencia) }
}
