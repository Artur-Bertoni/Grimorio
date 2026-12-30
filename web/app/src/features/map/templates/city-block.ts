import { t } from '@/shared/i18n/i18n'
import { CORES_CARRO } from './hospital'
import {
  type Area,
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
  poe,
  poeChao,
  portaSala,
  reservaPortas,
  type Sala,
  sala,
  type Sorteio,
  varios,
} from './plan'

/* ---------- QUARTEIRAO ---------- */

const TIPOS_PREDIO: [string, ...string[]] = [
  'loja',
  'bar',
  'lanchonete',
  'farmacia',
  'apartamento',
  'loja',
  'escritorio',
]
const NOME_PREDIO: Record<string, string> = {
  get loja() {
    return t('Loja')
  },
  get bar() {
    return t('Bar')
  },
  get lanchonete() {
    return t('Lanchonete')
  },
  get farmacia() {
    return t('Farmácia')
  },
  get apartamento() {
    return t('Prédio')
  },
  get escritorio() {
    return t('Escritório')
  },
}

function cruzamento(p: Planta, ry: number, vx: number): void {
  poeChao(p, 0, ry, p.cols, 4, 'asfalto')
  poeChao(p, vx, 0, 4, p.rows, 'asfalto')
  ocupa(p, 0, ry - 2, p.cols, 8)
  ocupa(p, vx - 2, 0, 8, p.rows)
  for (let x = 0; x < p.cols; x += 2) if (x < vx - 1 || x > vx + 4) obj(p, 'faixa', x, ry + 1.5, 1, 1)
  for (let y = 0; y < p.rows; y += 2) if (y < ry - 1 || y > ry + 4) obj(p, 'faixa', vx + 1.55, y, 0.9, 1)
  obj(p, 'zebra', vx, ry - 2, 4, 1)
  obj(p, 'zebra', vx, ry + 4, 4, 1)
  obj(p, 'zebra', vx - 2, ry, 1, 4)
  obj(p, 'zebra', vx + 4, ry, 1, 4)
}

function fachada(p: Planta, s: Sala, lado: Lado): void {
  const pos = p.r.int(1, Math.max(1, s.w - 2))
  portaSala(p, s, lado, pos)
  for (let j = 1; j < s.w - 1; j++) if (j !== pos) portaSala(p, s, lado, j, 'janela')
}

type Quadra = { x: number; y: number; w: number; h: number; lado: Lado }

function prediosDaQuadra(p: Planta, q: Quadra, predios: Sala[]): void {
  const r = p.r
  let x = q.x
  const lim = q.x + q.w
  while (x < lim - 3) {
    let w = Math.min(r.int(5, 8), lim - x)
    if (lim - x - w < 4) w = lim - x
    if (r.chance(0.18) && w < lim - x - 4) {
      obj(p, 'lixeira', x, q.lado === 's' ? q.y + 1 : q.y + q.h - 2, 1, 1)
      x += 2
      continue
    }
    const s = sala(p, x, q.y, w, q.h, r.chance(0.5) ? 'piso' : 'madeira')
    s.tipo = r.um(TIPOS_PREDIO)
    fachada(p, s, q.lado)
    predios.push(s)
    x += w
  }
}

const lojaMobilia = (p: Planta, s: Sala) => {
  encosta(p, s, 'estante', 2, 1)
  encosta(p, s, 'estante', 2, 1)
  noMeio(p, s, 'balcao', 2, 1, { bloq: 'janela' })
}
const barMobilia = (p: Planta, s: Sala) => {
  encosta(p, s, 'balcao', 3, 1, { bloq: 'janela' })
  noMeio(p, s, 'mesaRedonda', 1, 1)
  noMeio(p, s, 'mesaRedonda', 1, 1)
}

const MOBILIA_PREDIO: Record<string, (p: Planta, s: Sala) => void> = {
  loja: lojaMobilia,
  farmacia: lojaMobilia,
  bar: barMobilia,
  lanchonete: barMobilia,
  apartamento: (p, s) => {
    encosta(p, s, 'escada', 1, 2)
    varios(p, s, 'vaso', 1, encosta)
  },
  escritorio: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    encosta(p, s, 'estante', 2, 1)
  },
}

function vagaDeCarro(p: Planta, ry: number, vx: number): Area | null {
  const r = p.r
  if (r.chance(0.6)) {
    const cx = r.int(0, p.cols - 3)
    return cx > vx - 3 && cx < vx + 5 ? null : [cx, ry + r.um([0, 3]), 2, 1]
  }
  const cy = r.int(0, p.rows - 3)
  return cy > ry - 3 && cy < ry + 5 ? null : [vx + r.um([0, 3]), cy, 1, 2]
}

function carrosNaRua(p: Planta, ry: number, vx: number): void {
  const n = p.r.int(3, 5)
  for (let k = 0; k < n; k++) {
    const v = vagaDeCarro(p, ry, vx)
    if (v && mobLivre(p, v[0], v[1], v[2], v[3]))
      obj(p, 'carro', v[0], v[1], v[2], v[3], { bloq: 'janela', cor: p.r.um(CORES_CARRO) })
  }
}

export function rua(r: Sorteio): Planta {
  const C = 40
  const R = 28
  const p = planta(C, R, 'concreto', r)
  p.parede = 'tijolo'
  const ry = r.int(12, 14)
  const vx = r.int(17, 22)
  cruzamento(p, ry, vx)
  const predios: Sala[] = []
  const quadras: Quadra[] = [
    { x: 0, y: 0, w: vx - 2, h: ry - 2, lado: 's' },
    { x: vx + 6, y: 0, w: C - vx - 6, h: ry - 2, lado: 's' },
    { x: 0, y: ry + 6, w: vx - 2, h: R - ry - 6, lado: 'n' },
    { x: vx + 6, y: ry + 6, w: C - vx - 6, h: R - ry - 6, lado: 'n' },
  ]
  for (const q of quadras) prediosDaQuadra(p, q, predios)
  reservaPortas(p)
  for (const s of predios) {
    MOBILIA_PREDIO[s.tipo ?? '']?.(p, s)
    marca(p, NOME_PREDIO[s.tipo ?? ''] ?? '', s.x + s.w / 2, s.y + s.h / 2, 'ouro')
  }
  const postes: Casa[] = [
    [2, ry - 1],
    [C - 3, ry - 1],
    [2, ry + 4],
    [C - 3, ry + 4],
    [vx - 1, 3],
    [vx + 4, R - 4],
  ]
  for (const [x, y] of postes) if (mobLivre(p, x, y, 1, 1)) obj(p, 'poste', x, y, 1, 1)
  carrosNaRua(p, ry, vx)
  npcs(p, t('Pedestre'), 2, 0, ry - 2, C, 2)
  poe(p, t('Suspeito'), [vx - 2, ry + 4, 8, 4], true)
  const loja = r.pick(predios)
  if (loja) naSala(p, loja, t('Lojista'), 1)
  pjs(p, 0, ry + 4, 4, 2)
  return p
}
