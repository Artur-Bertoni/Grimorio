import { t as traduz } from '@/shared/i18n/i18n'
import {
  cada,
  type Casa,
  espelha,
  marca,
  mobLivre,
  obj,
  ocupa,
  pjs,
  type Planta,
  planta,
  poe,
  poeChao,
  type Sorteio,
} from './plan'

/* ---------- ESTRADA ---------- */

function emY(cy: readonly number[], x: number): number {
  return cy[x] ?? 0
}

function estradaSinuosa(p: Planta): number[] {
  const r = p.r
  const bas = r.int(10, 15)
  const A = r.entre(2, 4)
  const f = r.entre(0.12, 0.22)
  const fase = r.entre(0, 6)
  const cy: number[] = []
  for (let x = 0; x < p.cols; x++) {
    const y = Math.round(bas + Math.sin(x * f + fase) * A)
    cy.push(y)
    poeChao(p, x, y - 1, 1, 3, 'terra')
    ocupa(p, x, y - 2, 1, 5)
  }
  return cy
}

function rioComPonte(p: Planta, cy: number[]): void {
  const rio = p.r.int(24, 30)
  for (let y = 0; y < p.rows; y++) {
    poeChao(p, rio, y, 2, 1, 'agua')
    ocupa(p, rio - 1, y, 4, 1)
  }
  poeChao(p, rio, emY(cy, rio) - 1, 2, 3, 'madeira')
  marca(p, traduz('Ponte'), rio + 1, emY(cy, rio) - 1.6, 'ouro', true)
}

function temArvoreEm(p: Planta, x: number, y: number, raio: number): boolean {
  return p.objs.some(
    (o) => o.t === 'arvore' && Math.abs(Math.floor(o.x) - x) <= raio && Math.abs(Math.floor(o.y) - y) <= raio,
  )
}

function mata(p: Planta, n: number): void {
  const r = p.r
  for (let k = 0; k < n; k++) {
    const x = r.int(0, p.cols - 1)
    const y = r.int(0, p.rows - 1)
    const pula = p.ocup.get(x, y) || !mobLivre(p, x, y, 1, 1) || (temArvoreEm(p, x, y, 1) && r.chance(0.6))
    if (pula) continue
    const t = r.chance(0.82) ? 'arvore' : 'arbusto'
    obj(p, r.chance(0.1) ? 'rocha' : t, x, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.22, s: k })
  }
}

function bandidos(p: Planta, cy: number[], mx: number): void {
  const esconde: Casa[] = []
  cada(p, mx - 5, 0, 12, p.rows, (x, y) => {
    const d = Math.abs(y - emY(cy, x))
    if (!p.mob.get(x, y) && d >= 3 && d <= 6 && temArvoreEm(p, x, y, 1)) esconde.push([x, y])
  })
  p.r
    .mistura(esconde)
    .slice(0, 5)
    .forEach((c, i) => {
      p.mob.set(c[0], c[1], true)
      p.tokens.push({
        nome: i === 0 ? traduz('Líder dos bandidos') : traduz('Bandido {{i}}', { i }),
        x: c[0],
        y: c[1],
        npc: true,
        tam: 1,
      })
    })
}

export function estrada(r: Sorteio): Planta {
  const p = planta(40, 26, 'grama', r)
  const cy = estradaSinuosa(p)
  if (r.chance(0.5)) rioComPonte(p, cy)
  mata(p, 170)
  const mx = r.int(16, 22)
  const ym = emY(cy, mx)
  obj(p, 'carroca', mx, ym - 1, 2, 1, { bloq: 'janela' })
  marca(p, traduz('Carroça tombada'), mx + 1, ym - 1.5, 'aviso')
  poe(p, traduz('Viajante ferido'), [mx - 1, ym - 1, 3, 3], true)
  bandidos(p, cy, mx)
  marca(p, traduz('Emboscada'), mx + 1, ym + 2.2, 'sangue')
  pjs(p, 0, emY(cy, 0) - 1, 4, 3)
  if (r.chance(0.5)) espelha(p)
  return p
}
