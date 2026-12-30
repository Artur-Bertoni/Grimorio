import { t as traduz } from '@/shared/i18n/i18n'
import { type Elipse } from './camp'
import {
  type Area,
  cada,
  dentro,
  marca,
  mobLivre,
  novaZona,
  npcs,
  obj,
  pjs,
  type Planta,
  planta,
  portaEntre,
  reservaPortas,
  rochaEm,
  type Sorteio,
} from './plan'

/* ---------- ARENA ---------- */

type ZonasArena = { piso: number; tunel: number }

function tunel(p: Planta, gy: number, inicio: number, passo: number, zonas: ZonasArena): void {
  let x = inicio
  while (dentro(p, x, gy) && p.zona.get(x, gy) !== zonas.piso) {
    cada(p, x, gy, 1, 2, (i, j) => {
      p.zona.set(i, j, zonas.tunel)
      p.mat.set(i, j, 'laje')
    })
    x += passo
  }
  for (let k = 0; k < 2; k++) portaEntre(p, [x - passo, gy + k], [x, gy + k], 'porta')
}

function poeCobertura(p: Planta, tipo: string, q: Area): void {
  const [x, y, w, h] = q
  if (tipo === 'coluna') obj(p, 'coluna', x, y, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.18 })
  else if (tipo === 'caixote') obj(p, 'caixote', x, y, 1, 1, { bloq: 'janela' })
  else obj(p, 'estrado', x, y, w, h, { bloq: 'janela', folga: 0.25 })
}

function coberturas(p: Planta, el: Elipse, gy: number, piso: number): void {
  const r = p.r
  const n = r.int(3, 5)
  const { cx, cy, ex, ey } = el
  let feitos = 0
  for (let t = 0; t < 60 && feitos < n; t++) {
    const x = r.int(Math.floor(cx - ex + 2), Math.floor(cx) - 2)
    const y = r.int(Math.floor(cy - ey + 2), Math.floor(cy + ey - 3))
    const tipo = r.um(['coluna', 'coluna', 'caixote', 'muro'])
    const largo = tipo === 'muro' && r.chance(0.5)
    const w = largo ? 2 : 1
    const h = tipo === 'muro' && !largo ? 2 : 1
    const xm = p.cols - x - w
    const naPorta = Math.abs(y - gy) <= 1 && x < cx - ex + 4
    const cabe =
      mobLivre(p, x, y, w, h) && mobLivre(p, xm, y, w, h) && p.zona.get(x, y) === piso && p.zona.get(xm, y) === piso
    if (naPorta || !cabe) continue
    poeCobertura(p, tipo, [x, y, w, h])
    poeCobertura(p, tipo, [xm, y, w, h])
    feitos++
  }
}

export function arena(r: Sorteio): Planta {
  const C = 30
  const R = 24
  const p = planta(C, R, 'degraus', r)
  p.parede = 'pedra'
  rochaEm(p, 0, 0, C, R, 'degraus')
  const el: Elipse = { cx: C / 2, cy: R / 2, ex: r.entre(10.5, 12), ey: r.entre(8, 9) }
  const zonas: ZonasArena = { piso: novaZona(p), tunel: novaZona(p) }
  const gy = Math.floor(el.cy) - 1
  cada(p, 0, 0, C, R, (x, y) => {
    if (((x + 0.5 - el.cx) / el.ex) ** 2 + ((y + 0.5 - el.cy) / el.ey) ** 2 < 1) {
      p.zona.set(x, y, zonas.piso)
      p.mat.set(x, y, 'areia')
    }
  })
  tunel(p, gy, 0, 1, zonas)
  tunel(p, gy, C - 1, -1, zonas)
  reservaPortas(p)
  coberturas(p, el, gy, zonas.piso)
  obj(p, 'estatua', Math.floor(el.cx) - 1, Math.floor(el.cy) - 1, 2, 2, { bloq: 'parede', folga: 0.3 })
  marca(p, traduz('Camarote'), el.cx, 1, 'ouro', true)
  npcs(p, traduz('Oponente'), 3, C - 5, gy - 1, 5, 4)
  pjs(p, 0, gy - 1, 5, 4)
  return p
}
