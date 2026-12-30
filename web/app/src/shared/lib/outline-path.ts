/* ---------- CAMINHO EM VOLTA DE UM BLOCO ---------- */

export type Cantos = [number, number, number, number]

const n = (v: number): string => String(Math.round(v * 100) / 100)

export function caminhoDoContorno(larg: number, alt: number, cantos: Cantos, chanfro: boolean, dentro = 1): string {
  if (larg <= 2 * dentro || alt <= 2 * dentro) return ''
  const teto = Math.min(larg, alt) / 2 - dentro
  const [se, sd, id, ie] = cantos.map((c) => Math.max(0, Math.min(c - dentro * (chanfro ? 0.6 : 1), teto))) as Cantos
  const x0 = dentro
  const y0 = dentro
  const x1 = larg - dentro
  const y1 = alt - dentro
  const canto = (r: number, x: number, y: number): string => {
    if (!r) return ''
    return chanfro ? `L${n(x)} ${n(y)}` : `A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y)}`
  }
  return (
    `M${n(x0 + se)} ${n(y0)}` +
    `H${n(x1 - sd)}` +
    canto(sd, x1, y0 + sd) +
    `V${n(y1 - id)}` +
    canto(id, x1 - id, y1) +
    `H${n(x0 + ie)}` +
    canto(ie, x0, y1 - ie) +
    `V${n(y0 + se)}` +
    canto(se, x0 + se, y0) +
    'Z'
  )
}
