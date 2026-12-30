import { t as traduz } from '@/shared/i18n/i18n'
import { VIZ4 } from './molds-common'
import {
  cada,
  type Casa,
  dentro,
  Grade,
  marca,
  mobLivre,
  novaZona,
  npcs,
  obj,
  type OpcObj,
  pjs,
  type Planta,
  planta,
  poe,
  rochaEm,
  type Sorteio,
} from './plan'

/* ---------- CAVERNA ---------- */

function rochaEmVolta(g: Grade<boolean>, x: number, y: number): number {
  let n = 0
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) if (!g.get(x + i, y + j)) n++
  }
  return n
}

function grutaCrua(C: number, R: number, r: Sorteio): Grade<boolean> {
  let g = new Grade(C, R, false)
  for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) g.set(x, y, r.chance(0.56))
  for (let it = 0; it < 4; it++) {
    const n = new Grade(C, R, false)
    for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) n.set(x, y, rochaEmVolta(g, x, y) < 5)
    g = n
  }
  return g
}

function regiao(g: Grade<boolean>, vis: Grade<boolean>, x0: number, y0: number): Casa[] {
  const fila: Casa[] = [[x0, y0]]
  const reg: Casa[] = []
  vis.set(x0, y0, true)
  for (let c = fila.pop(); c; c = fila.pop()) {
    reg.push(c)
    for (const [dx, dy] of VIZ4) {
      const nx = c[0] + dx
      const ny = c[1] + dy
      if (g.get(nx, ny) && !vis.get(nx, ny)) {
        vis.set(nx, ny, true)
        fila.push([nx, ny])
      }
    }
  }
  return reg
}

function maiorRegiao(g: Grade<boolean>): Casa[] {
  const vis = new Grade(g.cols, g.rows, false)
  let maior: Casa[] = []
  for (let y = 1; y < g.rows - 1; y++) {
    for (let x = 1; x < g.cols - 1; x++) {
      if (g.get(x, y) && !vis.get(x, y)) {
        const reg = regiao(g, vis, x, y)
        if (reg.length > maior.length) maior = reg
      }
    }
  }
  return maior
}

function maisLonge(p: Planta, ini: Casa, chao: number): Casa {
  const dist = new Map<string, number>([[ini.join(','), 0]])
  const fila: Casa[] = [ini]
  let longe = ini
  let dLonge = 0
  for (const c of fila) {
    const d0 = dist.get(c.join(',')) ?? 0
    if (d0 > dLonge) {
      longe = c
      dLonge = d0
    }
    for (const [dx, dy] of VIZ4) {
      const nx = c[0] + dx
      const ny = c[1] + dy
      const k = nx + ',' + ny
      if (dentro(p, nx, ny) && p.zona.get(nx, ny) === chao && !dist.has(k)) {
        dist.set(k, d0 + 1)
        fila.push([nx, ny])
      }
    }
  }
  return longe
}

function rioDaGruta(p: Planta, chao: number): void {
  const ry = p.r.int(8, p.rows - 9)
  const fase = p.r.entre(0, 6)
  for (let x = 0; x < p.cols; x++) {
    const y0 = Math.round(ry + Math.sin(x * 0.25 + fase) * 3)
    cada(p, x, y0, 1, 2, (i, j) => {
      if (p.zona.get(i, j) === chao) p.mat.set(i, j, 'agua')
    })
  }
}

function larga(p: Planta, c: Casa, chao: number): boolean {
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) if (p.zona.get(c[0] + i, c[1] + j) !== chao) return false
  }
  return p.mat.get(c[0], c[1]) !== 'agua'
}

function poeSoltos(p: Planta, lugares: Casa[], t: string, o?: OpcObj): void {
  for (const c of lugares) if (mobLivre(p, c[0], c[1], 1, 1)) obj(p, t, c[0], c[1], 1, 1, o)
}

function mina(p: Planta, ent: Casa, chao: number, largas: Casa[]): void {
  const tx = ent[0] + 1
  const ty = ent[1]
  for (let q = 0; q < 10 && dentro(p, tx + q, ty) && p.zona.get(tx + q, ty) === chao; q++) {
    if (!p.mob.get(tx + q, ty)) obj(p, 'trilho', tx + q, ty, 1, 1)
  }
  poeSoltos(p, p.r.mistura(largas).slice(0, 3), 'carrinho')
  poeSoltos(p, p.r.mistura(largas).slice(0, 4), 'caixote')
}

export function caverna(r: Sorteio): Planta {
  const C = 40
  const R = 30
  let reg: Casa[] = []
  for (let tent = 0; tent < 6 && reg.length <= C * R * 0.3; tent++) reg = maiorRegiao(grutaCrua(C, R, r))
  const p = planta(C, R, 'rocha', r)
  p.parede = 'rocha'
  rochaEm(p, 0, 0, C, R, 'rocha')
  const chao = novaZona(p)
  const ehMina = r.chance(0.5)
  const piso = ehMina ? 'terra' : 'laje'
  for (const [x, y] of reg) {
    p.zona.set(x, y, chao)
    p.mat.set(x, y, piso)
  }
  let ent: Casa = reg[0] ?? [1, Math.floor(R / 2)]
  for (const c of reg) if (c[0] < ent[0]) ent = c
  cada(p, 0, ent[1], ent[0] + 1, ent[1] + 1 < R - 1 ? 2 : 1, (i, j) => {
    p.zona.set(i, j, chao)
    p.mat.set(i, j, piso)
  })
  const longe = maisLonge(p, [0, ent[1]], chao)
  rioDaGruta(p, chao)
  const largas = reg.filter((c) => larga(p, c, chao))
  r.mistura(largas)
    .slice(0, 9)
    .forEach((c, i) => {
      if (Math.abs(c[0] - ent[0]) + Math.abs(c[1] - ent[1]) > 4)
        poeSoltos(p, [c], 'rocha', { bloq: 'parede', forma: 'circ', folga: 0.2, s: i })
    })
  if (ehMina) mina(p, ent, chao, largas)
  const agua = reg.filter((c) => p.mat.get(c[0], c[1]) === 'agua')
  const ag = agua[Math.floor(agua.length / 2)]
  if (ag) marca(p, traduz('Água rasa: terreno difícil'), ag[0] + 0.5, ag[1] + 0.5, 'aviso')
  marca(p, traduz('Covil'), longe[0] + 0.5, longe[1] - 0.3, 'sangue')
  npcs(p, traduz('Criatura da caverna'), 1, longe[0] - 2, longe[1] - 2, 5, 5)
  r.mistura(largas)
    .slice(0, 3)
    .forEach((c, i) => poe(p, traduz('Habitante da gruta {{i}}', { i: i + 1 }), [c[0], c[1], 1, 1], true))
  pjs(p, 0, ent[1], 4, 2)
  return p
}
