import { t } from '@/shared/i18n/i18n'
import { QUATRO, ultimoObj } from './molds-common'
import {
  type Casa,
  encosta,
  espelha,
  janelas,
  marca,
  mobLivre,
  noMeio,
  npcs,
  obj,
  pjs,
  type Planta,
  planta,
  poe,
  poeChao,
  portaSala,
  reservaPortas,
  type Sala,
  sala,
  type Sorteio,
  varios,
} from './plan'

/* ---------- TAVERNA ---------- */

const CADEIRAS_DA_MESA: readonly Casa[] = [
  [0, -1],
  [1, -1],
  [0, 1],
  [1, 1],
]

function mesaDaTaverna(p: Planta, tx: number, ty: number): void {
  const r = p.r
  if (!r.chance(0.8) || !mobLivre(p, tx - 1, ty - 1, 3, 3)) return
  if (r.chance(0.5)) {
    obj(p, 'mesaRedonda', tx, ty, 1, 1)
    for (const [dx, dy] of QUATRO) if (r.chance(0.75)) obj(p, 'cadeira', tx + dx, ty + dy, 1, 1)
  } else if (mobLivre(p, tx - 1, ty - 1, 4, 3)) {
    obj(p, 'mesa', tx, ty, 2, 1)
    for (const [dx, dy] of CADEIRAS_DA_MESA) if (r.chance(0.7)) obj(p, 'cadeira', tx + dx, ty + dy, 1, 1)
  }
}

function mesasDaTaverna(p: Planta, hall: Sala, bh: number, bxb: number): void {
  for (let ty = hall.y + 3; ty < hall.y + bh - 3; ty += 3) {
    for (let tx = hall.x + 2; tx < bxb - 2; tx += 3) mesaDaTaverna(p, tx, ty)
  }
}

export function taverna(r: Sorteio): Planta {
  const C = 30
  const R = 22
  const p = planta(C, R, 'terra', r)
  p.parede = 'madeira'
  poeChao(p, 0, R - 4, C, 4, 'calcada')
  const bw = r.int(22, 25)
  const bh = r.int(13, 14)
  const bx = Math.floor((C - bw) / 2)
  const by = 2
  const lw = r.int(6, 7)
  const kh = Math.floor(bh / 2)
  const hall = sala(p, bx, by, bw - lw, bh, 'madeira')
  const coz = sala(p, bx + bw - lw, by, lw, kh, 'pedra')
  const dep = sala(p, bx + bw - lw, by + kh, lw, bh - kh, 'madeira')
  portaSala(p, coz, 'o', r.int(1, kh - 2))
  portaSala(p, dep, 'n', r.int(1, lw - 2))
  const hx = r.int(3, hall.w - 5)
  portaSala(p, hall, 's', hx)
  portaSala(p, hall, 's', hx + 1)
  portaSala(p, coz, 'l', r.int(1, kh - 2))
  const fy = Math.floor(bh / 2) - 1
  obj(p, 'lareira', hall.x, hall.y + fy, 1, 2, { bloq: 'parede' })
  janelas(p, hall, 's', 4)
  janelas(p, dep, 'l', 3)
  portaSala(p, hall, 'o', 1, 'janela')
  portaSala(p, hall, 'o', bh - 2, 'janela')
  reservaPortas(p)
  const bxb = hall.x + hall.w - 3
  obj(p, 'balcao', bxb, hall.y + 1, 1, bh - 5, { bloq: 'janela' })
  for (let i = 0; i < bh - 5; i += 2) {
    if (mobLivre(p, hall.x + hall.w - 1, hall.y + 1 + i, 1, 1))
      obj(p, 'barril', hall.x + hall.w - 1, hall.y + 1 + i, 1, 1)
  }
  obj(p, 'palco', hall.x + 1, hall.y, 3, 2)
  mesasDaTaverna(p, hall, bh, bxb)
  encosta(p, coz, 'fogao', 1, 1)
  encosta(p, coz, 'pia', 1, 1)
  noMeio(p, coz, 'mesa', 2, 1)
  encosta(p, coz, 'barril', 1, 1)
  varios(p, dep, 'caixote', 3, encosta)
  varios(p, dep, 'barril', 2, encosta)
  if (noMeio(p, dep, 'alcapao', 1, 1)) {
    const al = ultimoObj(p)
    if (al) marca(p, t('Alçapão para o porão'), al.x + 0.5, al.y + 1.2)
  }
  poe(p, t('Taverneiro'), [hall.x + hall.w - 2, hall.y + 1, 1, bh - 5], true)
  poe(p, t('Bardo'), [hall.x + 1, hall.y, 3, 2], true)
  npcs(p, t('Cliente'), 3, hall.x + 1, hall.y + 2, hall.w - 5, bh - 4)
  pjs(p, hall.x + hx - 1, hall.y + bh - 2, 4, 2)
  if (r.chance(0.5)) espelha(p)
  return p
}
