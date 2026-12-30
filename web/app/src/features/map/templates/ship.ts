import { t as traduz } from '@/shared/i18n/i18n'
import {
  cada,
  encosta,
  janelas,
  marca,
  mobLivre,
  noMeio,
  novaZona,
  npcs,
  obj,
  pjs,
  type Planta,
  planta,
  poe,
  poeChao,
  porta,
  portaSala,
  reservaPortas,
  type Ret,
  sala,
  type Sorteio,
  varios,
} from './plan'

/* ---------- NAVIO ---------- */

function casco(p: Planta, x0: number, y0: number, L: number, B: number, proa: number): void {
  const conves = novaZona(p, { borda: 'janela', est: 'amurada' })
  const meio = y0 + B / 2
  for (let x = x0; x < x0 + L; x++) {
    const resta = x0 + L - 1 - x
    const hw = resta < proa ? Math.max(0.6, (B / 2) * Math.sqrt((resta + 0.5) / proa)) : B / 2
    const ya = Math.ceil(meio - hw - 0.01)
    const yb = Math.floor(meio + hw + 0.01)
    cada(p, x, ya, 1, yb - ya, (i, j) => {
      p.zona.set(i, j, conves)
      p.mat.set(i, j, 'madeira')
      p.ocup.set(i, j, true)
    })
  }
}

function canhoes(p: Planta, de: number, ate: number, y0: number, B: number): void {
  for (let cx = de; cx < ate; cx += 3) {
    if (mobLivre(p, cx, y0, 1, 1)) obj(p, 'canhao', cx, y0, 1, 1, { rot: 0 })
    if (mobLivre(p, cx, y0 + B - 1, 1, 1)) obj(p, 'canhao', cx, y0 + B - 1, 1, 1, { rot: Math.PI })
  }
}

function cais(p: Planta, px: number, y0: number): void {
  const r = p.r
  poeChao(p, 0, 0, p.cols, 2, 'madeira')
  poeChao(p, px, 2, 3, y0 - 2, 'madeira')
  porta(p, px, y0, 'n', 'aberto')
  porta(p, px + 1, y0, 'n', 'aberto')
  for (let k = 0; k < 3; k++) {
    const bx = r.int(0, p.cols - 1)
    if (mobLivre(p, bx, 0, 1, 1)) obj(p, 'barril', bx, 0, 1, 1)
  }
  pjs(p, px - 2, 0, 7, 2)
}

export function navio(r: Sorteio): Planta {
  const p = planta(40, 20, 'agua', r)
  p.parede = 'madeira'
  const x0 = r.int(3, 5)
  const L = r.int(28, 31)
  const y0 = r.int(5, 6)
  const B = 9
  const proa = 7
  const cyM = y0 + Math.floor(B / 2)
  casco(p, x0, y0, L, B, proa)
  const cab = sala(p, x0, y0 + 1, r.int(5, 6), B - 2, 'madeira')
  portaSala(p, cab, 'l', Math.floor((B - 2) / 2))
  janelas(p, cab, 'o', 2)
  obj(p, 'mesa', cab.x + 1, cab.y + 2, 2, 1)
  encosta(p, cab, 'bau', 1, 1)
  encosta(p, cab, 'cama', 1, 2, { cor: '#2e4a7a' })
  marca(p, traduz('Cabine do capitão'), cab.x + cab.w / 2, cab.y - 0.3, 'ouro')
  reservaPortas(p)
  obj(p, 'leme', cab.x + cab.w, cyM - 1, 1, 1)
  const mastros = [x0 + Math.floor(L * 0.38), x0 + Math.floor(L * 0.62)]
  if (r.chance(0.5)) mastros.push(x0 + Math.floor(L * 0.82))
  for (const mx of mastros) obj(p, 'mastro', mx, cyM, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.25 })
  canhoes(p, cab.x + cab.w + 2, x0 + L - proa, y0, B)
  const hx = x0 + Math.floor(L * 0.5)
  if (mobLivre(p, hx, cyM - 2, 2, 1)) {
    obj(p, 'alcapao', hx, cyM - 2, 2, 1)
    marca(p, traduz('Escotilha do porão'), hx + 1, cyM - 2.4)
  }
  const conv: Ret = { x: cab.x + cab.w + 1, y: y0 + 1, w: L - cab.w - proa, h: B - 2 }
  varios(p, conv, 'barril', r.int(2, 4), noMeio)
  varios(p, conv, 'caixote', r.int(2, 4), noMeio)
  const comCais = r.chance(0.55)
  if (comCais) cais(p, x0 + Math.floor(L * 0.45), y0)
  poe(p, traduz('Capitão'), [cab.x, cab.y, cab.w, cab.h], true)
  poe(p, traduz('Imediato'), [cab.x + cab.w, y0, 2, B], true)
  npcs(p, traduz('Marinheiro'), 3, conv.x, conv.y, conv.w, conv.h)
  if (!comCais) pjs(p, x0 + L - proa - 4, y0 + 2, 4, B - 4)
  return p
}
