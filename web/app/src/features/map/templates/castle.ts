import { t } from '@/shared/i18n/i18n'
import {
  encosta,
  janelas,
  marca,
  naSala,
  noMeio,
  npcs,
  obj,
  pjs,
  type Planta,
  planta,
  poeChao,
  portaSala,
  reservaPortas,
  type Sala,
  sala,
  type Sorteio,
  varios,
} from './plan'

/* ---------- CASTELO ---------- */

const ALAS_DO_CASTELO: Record<string, (p: Planta, s: Sala) => void> = {
  guarda: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    varios(p, s, 'cadeira', 3, noMeio)
    encosta(p, s, 'estante', 1, 2)
    naSala(p, s, t('Guarda'), 2)
    marca(p, t('Guarda'), s.x + s.w / 2, s.y + 0.5)
  },
  arsenal: (p, s) => {
    encosta(p, s, 'estante', 1, 3)
    encosta(p, s, 'estante', 1, 3)
    varios(p, s, 'bau', 2, encosta)
    marca(p, t('Arsenal'), s.x + s.w / 2, s.y + 0.5)
  },
  biblioteca: (p, s) => {
    for (let k = 0; k < 4; k++) encosta(p, s, 'estante', 1, 2)
    noMeio(p, s, 'mesa', 2, 1)
    naSala(p, s, t('Conselheiro'), 1)
    marca(p, t('Biblioteca'), s.x + s.w / 2, s.y + 0.5)
  },
  capela: (p, s) => {
    encosta(p, s, 'altar', 2, 1)
    varios(p, s, 'vaso', 2, encosta)
    marca(p, t('Capela'), s.x + s.w / 2, s.y + 0.5)
  },
}

export function castelo(r: Sorteio): Planta {
  const C = 34
  const R = 28
  const p = planta(C, R, 'grama', r)
  p.parede = 'pedra'
  const x0 = 2
  const y0 = 2
  const sw = r.int(6, 7)
  const hw = r.int(12, 14)
  const W = sw * 2 + hw
  const xH = x0 + sw
  const topo = y0
  const alt = R - y0 - 7
  const atr = 4
  const salao = sala(p, xH, topo, hw, alt, 'laje')
  const atrio = sala(p, xH, topo + alt, hw, atr, 'pedra')
  const h1 = Math.floor(alt / 2)
  const esq1 = sala(p, x0, topo, sw, h1, 'pedra')
  const esq2 = sala(p, x0, topo + h1, sw, alt - h1 + atr, 'madeira')
  const dir1 = sala(p, xH + hw, topo, sw, h1, 'madeira')
  const dir2 = sala(p, xH + hw, topo + h1, sw, alt - h1 + atr, 'pedra')
  poeChao(p, x0, topo + alt + atr, W, R - (topo + alt + atr), 'calcada')
  const meio = Math.floor(hw / 2)
  portaSala(p, atrio, 's', meio - 1)
  portaSala(p, atrio, 's', meio)
  for (const d of [-1, 0, -2, 1]) portaSala(p, salao, 's', meio + d, 'aberto')
  portaSala(p, esq1, 'l', r.int(1, h1 - 2))
  portaSala(p, dir1, 'o', r.int(1, h1 - 2))
  portaSala(p, esq2, 'l', r.int(1, esq2.h - 2))
  portaSala(p, dir2, 'o', r.int(1, dir2.h - 2))
  portaSala(p, esq1, 's', r.int(1, sw - 2))
  portaSala(p, dir1, 's', r.int(1, sw - 2))
  janelas(p, esq1, 'o', 3)
  janelas(p, dir1, 'l', 3)
  janelas(p, esq2, 'o', 4)
  janelas(p, dir2, 'l', 4)
  reservaPortas(p)
  obj(p, 'estrado', salao.x + meio - 3, salao.y, 6, 2)
  obj(p, 'trono', salao.x + meio - 1, salao.y, 2, 1)
  obj(p, 'tapete', salao.x + meio - 1, salao.y + 2, 2, alt - 2, { cor: '#6e2323' })
  for (let y = salao.y + 3; y < salao.y + alt - 1; y += 3) {
    obj(p, 'coluna', salao.x + 2, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.2 })
    obj(p, 'coluna', salao.x + hw - 3, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.2 })
  }
  const tipos = r.mistura(['guarda', 'arsenal', 'biblioteca', 'capela'])
  for (const [i, s] of [esq1, esq2, dir1, dir2].entries()) ALAS_DO_CASTELO[tipos[i] ?? 'capela']?.(p, s)
  varios(p, atrio, 'vaso', 2, encosta)
  p.tokens.push({ nome: t('Monarca'), x: salao.x + meio - 1, y: salao.y + 1, npc: true, tam: 1 })
  p.mob.set(salao.x + meio - 1, salao.y + 1, true)
  npcs(p, t('Guarda real'), 2, salao.x + meio - 3, salao.y + 1, 6, 3)
  npcs(p, t('Sentinela'), 2, atrio.x, atrio.y, atrio.w, atrio.h)
  pjs(p, atrio.x + meio - 3, R - 3, 6, 3)
  return p
}
