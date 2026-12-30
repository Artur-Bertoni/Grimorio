import { t } from '@/shared/i18n/i18n'
import { espalha } from './molds-common'
import { cada, hash, marca, mobLivre, noMeio, npcs, obj, pjs, type Planta, planta, type Sorteio, varios } from './plan'

/* ---------- ACAMPAMENTO ---------- */

export type Elipse = { cx: number; cy: number; ex: number; ey: number }

function clareira(p: Planta, { cx, cy, ex, ey }: Elipse): void {
  cada(p, 0, 0, p.cols, p.rows, (x, y) => {
    const d = ((x + 0.5 - cx) / ex) ** 2 + ((y + 0.5 - cy) / ey) ** 2
    if (d >= 1) return
    p.mat.set(x, y, d < 0.55 || hash(x, y, 4) < 0.5 ? 'terra' : 'grama')
    p.ocup.set(x, y, true)
  })
}

function barracasEmRoda(p: Planta, { cx, cy, ex, ey }: Elipse): void {
  const r = p.r
  const n = r.int(4, 6)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r.entre(-0.2, 0.2)
    const bx = Math.round(cx + Math.cos(a) * (ex - 3)) - 1
    const by = Math.round(cy + Math.sin(a) * (ey - 2.5)) - 1
    if (mobLivre(p, bx, by, 2, 2)) obj(p, 'barraca', bx, by, 2, 2, { bloq: 'parede' })
  }
}

export function acampamento(r: Sorteio): Planta {
  const p = planta(34, 26, 'grama', r)
  const el: Elipse = { cx: r.int(15, 18), cy: r.int(11, 14), ex: r.int(8, 10), ey: r.int(6, 8) }
  const { cx, cy, ex, ey } = el
  clareira(p, el)
  obj(p, 'fogueira', cx - 1, cy - 1, 2, 2, { bloq: 'janela', forma: 'circ', folga: 0.35 })
  marca(p, t('Fogueira'), cx, cy + 1.4, 'ouro')
  for (const ty of [cy - 2, cy + 1]) if (mobLivre(p, cx - 1, ty, 2, 1)) obj(p, 'tronco', cx - 1, ty, 2, 1)
  barracasEmRoda(p, el)
  espalha(p, 90, () => (r.chance(0.85) ? 'arvore' : 'rocha'), false)
  const vx = cx + ex - 3
  const vy = cy - ey + 2
  const cavalos: [string, number][] = [
    ['#7a5a3a', 0],
    ['#4a3220', 2],
  ]
  for (const [cor, dx] of cavalos) if (mobLivre(p, vx + dx, vy, 2, 1)) obj(p, 'animal', vx + dx, vy, 2, 1, { cor })
  if (mobLivre(p, cx - ex + 2, cy + ey - 3, 2, 1)) obj(p, 'carroca', cx - ex + 2, cy + ey - 3, 2, 1, { bloq: 'janela' })
  varios(p, { x: cx - 4, y: cy - 3, w: 8, h: 6 }, 'caixote', 2, noMeio)
  npcs(p, t('Sentinela'), 2, cx - ex, cy - ey, ex * 2, 2)
  npcs(p, t('Acampado'), 3, cx - 3, cy - 3, 6, 6)
  pjs(p, 0, cy - 2, 3, 4)
  return p
}
