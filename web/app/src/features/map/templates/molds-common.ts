import { type Area, type Casa, mobLivre, obj, type Obj, type Planta, type Ret } from './plan'

/* ---------- MOLDES: AJUDANTES ---------- */

export function kindPorta(p: Planta, chanceAberta = 0.25): () => string {
  return () => (p.r.chance(chanceAberta) ? 'aberto' : 'porta')
}

export function semprePorta(): string {
  return 'porta'
}

function sobrepoe(l: Ret[], x: number, y: number, w: number, h: number, m: number): boolean {
  return l.some((s) => x < s.x + s.w + m && x + w + m > s.x && y < s.y + s.h + m && y + h + m > s.y)
}

export function salasSoltas(p: Planta, n: number, lim: Area): Ret[] {
  const r = p.r
  const cands: Ret[] = []
  for (let t = 0; t < 500 && cands.length < n; t++) {
    const w = r.int(lim[0], lim[1])
    const h = r.int(lim[2], lim[3])
    const x = r.int(1, p.cols - w - 1)
    const y = r.int(1, p.rows - h - 1)
    if (!sobrepoe(cands, x, y, w, h, 2)) cands.push({ x, y, w, h })
  }
  return cands.sort((a, b) => a.x - b.x)
}

export function espalha(p: Planta, n: number, tipo: (k: number) => string, marcaOcupado: boolean): void {
  const r = p.r
  for (let k = 0; k < n; k++) {
    const x = r.int(0, p.cols - 1)
    const y = r.int(0, p.rows - 1)
    if (p.ocup.get(x, y) || !mobLivre(p, x, y, 1, 1)) continue
    obj(p, tipo(k), x, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.22, s: k })
    if (marcaOcupado) p.ocup.set(x, y, true)
  }
}

export function ultimoObj(p: Planta): Obj | undefined {
  return p.objs.at(-1)
}

export const QUATRO: readonly Casa[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]
export const VIZ4: readonly Casa[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
