import { t } from '@/shared/i18n/i18n'
import { comodos, janelasExternas, mobiliaCasa } from './house'
import {
  type Casa,
  encosta,
  type Lado,
  marca,
  mobLivre,
  naSala,
  noMeio,
  npcs,
  obj,
  ocupa,
  pjs,
  type Planta,
  planta,
  poeChao,
  portaSala,
  reservaPortas,
  type Sala,
  sala,
  type Sorteio,
} from './plan'

/* ---------- FAZENDA ---------- */

function casaDaFazenda(p: Planta, q: Casa, cy: number): Sala[] {
  const r = p.r
  const hx = q[0] + 1
  const hy = q[1] + 1
  const salas = comodos(p, { x: hx, y: hy, w: r.int(10, 12), h: r.int(8, 9) }, [
    'sala',
    'cozinha',
    'quarto',
    'quarto',
    'banheiro',
  ])
  ocupa(p, hx - 1, hy - 1, 14, 11)
  const hh = salas.reduce((m, s) => Math.max(m, s.y + s.h), 0) - hy
  const ww = salas.reduce((m, s) => Math.max(m, s.x + s.w), 0) - hx
  const lado: Lado = hy < cy ? 's' : 'n'
  const sf = salas.find((s) => (lado === 's' ? s.y + s.h === hy + hh : s.y === hy)) ?? salas[0]
  if (sf) portaSala(p, sf, lado)
  janelasExternas(p, salas, { x: hx, y: hy, w: ww, h: hh })
  return salas
}

export function fazenda(r: Sorteio): Planta {
  const C = 40
  const R = 30
  const p = planta(C, R, 'grama', r)
  p.parede = 'madeira'
  const quad = r.mistura<Casa>([
    [1, 1],
    [21, 1],
    [1, 16],
    [21, 16],
  ])
  const qd = (i: number): Casa => quad[i] ?? [1, 1]
  const cx = Math.floor(C / 2)
  const cy = Math.floor(R / 2)
  poeChao(p, 0, cy - 1, C, 2, 'terra')
  poeChao(p, cx - 1, 0, 2, R, 'terra')
  ocupa(p, 0, cy - 1, C, 2)
  ocupa(p, cx - 1, 0, 2, R)
  const salas = casaDaFazenda(p, qd(0), cy)
  const bw = r.int(9, 11)
  const bh = r.int(7, 8)
  const bx = qd(1)[0] + 1
  const by = qd(1)[1] + 1
  const celeiro = sala(p, bx, by, bw, bh, 'palha')
  ocupa(p, bx - 1, by - 1, bw + 2, bh + 2)
  const lc: Lado = by < cy ? 's' : 'n'
  const pc = Math.floor(bw / 2) - 1
  portaSala(p, celeiro, lc, pc, 'aberto')
  portaSala(p, celeiro, lc, pc + 1, 'aberto')
  const cw = r.int(8, 10)
  const ch = r.int(6, 7)
  const kx = qd(2)[0] + 1
  const ky = qd(2)[1] + 1
  const curral = sala(p, kx, ky, cw, ch, 'terra', { borda: 'janela', est: 'cerca' })
  ocupa(p, kx - 1, ky - 1, cw + 2, ch + 2)
  portaSala(p, curral, ky < cy ? 's' : 'n', Math.floor(cw / 2), 'aberto')
  const fw = r.int(12, 15)
  const fh = r.int(8, 10)
  const fx = qd(3)[0] + 1
  const fy = qd(3)[1] + 1
  poeChao(p, fx, fy, fw, fh, 'plantacao')
  ocupa(p, fx, fy, fw, fh)
  marca(p, t('Plantação'), fx + fw / 2, fy - 0.3, 'ok')
  reservaPortas(p)
  for (const s of salas) mobiliaCasa(p, s)
  for (let i = 0; i < 4; i++) encosta(p, celeiro, 'feno', 1, 1)
  noMeio(p, celeiro, 'carroca', 2, 1, { bloq: 'janela' })
  encosta(p, celeiro, 'caixote', 1, 1)
  for (let a = 0; a < r.int(3, 5); a++) {
    noMeio(p, curral, 'animal', 2, 1, {
      cor: r.um(['#6b4a2e', '#d8d2c4', '#2e2a26']),
      rot: r.chance(0.5) ? 0 : Math.PI,
    })
  }
  p.mob.set(fx + Math.floor(fw / 2), fy + Math.floor(fh / 2), false)
  obj(p, 'espantalho', fx + Math.floor(fw / 2), fy + Math.floor(fh / 2), 1, 1)
  if (mobLivre(p, cx + 1, cy + 1, 1, 1))
    obj(p, 'poco', cx + 1, cy + 1, 1, 1, { bloq: 'janela', forma: 'circ', folga: 0.2 })
  for (let k = 0; k < 60; k++) {
    const ax = r.int(0, C - 1)
    const ay = r.int(0, R - 1)
    if (!p.ocup.get(ax, ay) && mobLivre(p, ax, ay, 1, 1)) {
      obj(p, 'arvore', ax, ay, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.22 })
      p.ocup.set(ax, ay, true)
    }
  }
  const sl = salas.find((s) => s.tipo === 'sala') ?? salas[0]
  if (sl) naSala(p, sl, t('Fazendeiro'), 1)
  naSala(p, celeiro, t('Peão'), 2)
  npcs(p, t('Algo no milharal'), 1, fx, fy, fw, fh)
  pjs(p, 0, cy - 1, 4, 2)
  return p
}
