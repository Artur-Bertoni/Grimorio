import { t as traduz } from '@/shared/i18n/i18n'
import { espalha } from './molds-common'
import {
  encosta,
  janelas,
  type Lado,
  livre,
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
  type Ret,
  type Sala,
  sala,
  type Sorteio,
} from './plan'

/* ---------- VILA ---------- */

function portaParaRua(p: Planta, s: Ret, rx: number, ry: number): void {
  const lados: [Lado, number][] = [
    ['n', Math.abs(s.y - ry)],
    ['s', Math.abs(s.y + s.h - ry)],
    ['o', Math.abs(s.x - rx)],
    ['l', Math.abs(s.x + s.w - rx)],
  ]
  lados.sort((a, b) => a[1] - b[1])
  const [l0, l1, l2] = lados.map((l) => l[0])
  portaSala(p, s, l0 ?? 'n')
  janelas(p, s, l1 ?? 's', 3)
  janelas(p, s, l2 ?? 'o', 3)
}

type Vila = { casas: Sala[]; templo: Sala | null; ferreiro: Sala | null }

function casasDaVila(p: Planta, rx: number, ry: number): Vila {
  const r = p.r
  const v: Vila = { casas: [], templo: null, ferreiro: null }
  for (let t = 0; t < 600 && v.casas.length < 9; t++) {
    const grande = !v.templo
    const w = grande ? r.int(7, 8) : r.int(4, 6)
    const h = grande ? r.int(6, 7) : r.int(4, 5)
    const x = r.int(1, p.cols - w - 1)
    const y = r.int(1, p.rows - h - 1)
    if (!livre(p, x, y, w, h, 1)) continue
    const s = grande ? sala(p, x, y, w, h, 'pedra', { est: 'pedra' }) : sala(p, x, y, w, h, 'madeira')
    ocupa(p, x - 1, y - 1, w + 2, h + 2)
    portaParaRua(p, s, rx, ry)
    if (grande) v.templo = s
    else if (v.ferreiro) v.casas.push(s)
    else v.ferreiro = s
  }
  return v
}

function mobiliaVila(p: Planta, v: Vila): void {
  const r = p.r
  const t = v.templo
  const f = v.ferreiro
  if (t) {
    encosta(p, t, 'altar', 2, 1)
    for (let b = 0; b < 3; b++) noMeio(p, t, 'mesa', 2, 1)
    marca(p, traduz('Templo'), t.x + t.w / 2, t.y - 0.4, 'ouro')
    naSala(p, t, traduz('Sacerdote'), 1)
  }
  if (f) {
    encosta(p, f, 'lareira', 1, 1, { bloq: 'parede' })
    noMeio(p, f, 'bigorna', 1, 1)
    encosta(p, f, 'barril', 1, 1)
    marca(p, traduz('Ferreiro'), f.x + f.w / 2, f.y - 0.4, 'ouro')
    naSala(p, f, traduz('Ferreiro'), 1)
  }
  for (const s of v.casas) {
    encosta(p, s, 'cama', 1, 2, { cor: r.um(['#7a2e2e', '#2e4a7a', '#4a6a2e']) })
    noMeio(p, s, 'mesa', 1, 1)
    if (r.chance(0.5)) encosta(p, s, 'barril', 1, 1)
  }
}

export function vila(r: Sorteio): Planta {
  const C = 40
  const R = 30
  const p = planta(C, R, 'grama', r)
  p.parede = 'madeira'
  const cx = r.int(17, 22)
  const cy = r.int(13, 16)
  const pw = r.int(4, 5)
  const ph = r.int(3, 4)
  const rx = cx + r.int(-1, 1)
  const ry = cy + r.int(-1, 1)
  poeChao(p, rx - 1, 0, 2, R, 'terra')
  poeChao(p, 0, ry - 1, C, 2, 'terra')
  ocupa(p, rx - 1, 0, 2, R)
  ocupa(p, 0, ry - 1, C, 2)
  poeChao(p, cx - pw, cy - ph, pw * 2, ph * 2, 'calcada')
  ocupa(p, cx - pw, cy - ph, pw * 2, ph * 2)
  obj(p, 'poco', cx - 1, cy - 1, 2, 2, { bloq: 'janela', forma: 'circ', folga: 0.25 })
  const v = casasDaVila(p, rx, ry)
  reservaPortas(p)
  mobiliaVila(p, v)
  for (let k = 0; k < 3; k++) {
    const bx = cx - pw + 1 + k * Math.max(2, Math.floor((pw * 2) / 3))
    if (mobLivre(p, bx, cy - ph, 2, 1)) obj(p, 'barraca', bx, cy - ph, 2, 1, { bloq: 'janela' })
  }
  espalha(p, 70, () => (r.chance(0.7) ? 'arvore' : 'arbusto'), true)
  if (mobLivre(p, rx + 1, 2, 1, 2)) obj(p, 'carroca', rx + 1, 2, 1, 2, { bloq: 'janela' })
  npcs(p, traduz('Guarda'), 2, cx - pw, cy - ph, pw * 2, ph * 2)
  npcs(p, traduz('Mercador'), 1, cx - pw, cy - ph, pw * 2, ph * 2)
  npcs(p, traduz('Aldeão'), 2, cx - pw - 2, cy - ph - 2, pw * 2 + 4, ph * 2 + 4)
  pjs(p, 0, ry - 1, 4, 2)
  return p
}
