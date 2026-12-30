import { t } from '@/shared/i18n/i18n'
import { ultimoObj } from './molds-common'
import {
  cada,
  type Casa,
  encosta,
  espelha,
  janelas,
  marca,
  mobLivre,
  naSala,
  noMeio,
  novaZona,
  obj,
  pjs,
  type Planta,
  planta,
  poeChao,
  porta,
  portaSala,
  reservaPortas,
  type Ret,
  type Sala,
  sala,
  type Sorteio,
  varios,
} from './plan'

/* ---------- CASA E MANSAO ---------- */

type Divisao = { folhas: Ret[]; portas: { v: boolean; x: number; y: number }[] }

function divide(p: Planta, q: Ret, min: number, acc: Divisao): void {
  const { x, y, w, h } = q
  const podeV = w >= min * 2
  const podeH = h >= min * 2
  const para = (!podeV && !podeH) || acc.folhas.length + 1 >= 8 || (w * h < min * min * 2.2 && p.r.chance(0.6))
  if (para) {
    acc.folhas.push({ x, y, w, h })
    return
  }
  const vert = podeV && (!podeH || w > h || (w === h && p.r.chance(0.5)))
  if (vert) {
    const k = p.r.int(min, w - min)
    divide(p, { x, y, w: k, h }, min, acc)
    divide(p, { x: x + k, y, w: w - k, h }, min, acc)
    acc.portas.push({ v: true, x: x + k, y: y + p.r.int(0, h - 1) })
  } else {
    const k = p.r.int(min, h - min)
    divide(p, { x, y, w, h: k }, min, acc)
    divide(p, { x, y: y + k, w, h: h - k }, min, acc)
    acc.portas.push({ v: false, x: x + p.r.int(0, w - 1), y: y + k })
  }
}

const PISO_DO_COMODO: Record<string, string> = {
  sala: 'madeira',
  cozinha: 'piso',
  banheiro: 'azulejo',
  quarto: 'madeira',
  jantar: 'madeira',
  escritorio: 'carpete',
}

export function comodos(p: Planta, q: Ret, tipos: readonly string[]): Sala[] {
  const acc: Divisao = { folhas: [], portas: [] }
  divide(p, q, 4, acc)
  acc.folhas.sort((a, b) => b.w * b.h - a.w * a.h)
  const salas = acc.folhas.map((f, i) => {
    const tp = tipos[Math.min(i, tipos.length - 1)] ?? 'quarto'
    const s: Sala = sala(p, f.x, f.y, f.w, f.h, PISO_DO_COMODO[tp] ?? 'madeira')
    s.tipo = tp
    return s
  })
  for (const d of acc.portas) p.portas.set((d.v ? 'v:' : 'h:') + d.x + ':' + d.y, 'porta')
  return salas
}

const MOBILIA_DA_CASA: Record<string, (p: Planta, s: Sala) => void> = {
  sala: (p, s) => {
    obj(p, 'tapete', s.x + 1, s.y + 1, Math.max(1, s.w - 2), Math.max(1, s.h - 2), { cor: '#4a3a5a' })
    encosta(p, s, 'sofa', 2, 1, { cor: p.r.um(['#4a5a7a', '#6a3a3a', '#4a6a4a']) })
    encosta(p, s, 'lareira', 1, 1, { bloq: 'parede' })
    encosta(p, s, 'estante', 2, 1)
    varios(p, s, 'vaso', 1, encosta)
  },
  cozinha: (p, s) => {
    encosta(p, s, 'fogao', 1, 1)
    encosta(p, s, 'pia', 1, 1)
    encosta(p, s, 'bancada', 2, 1)
    noMeio(p, s, 'mesa', 1, 1)
  },
  jantar: (p, s) => {
    noMeio(p, s, 'mesa', Math.max(2, s.w - 3), 1)
    encosta(p, s, 'estante', 2, 1)
  },
  banheiro: (p, s) => {
    encosta(p, s, 'banheira', 2, 1)
    encosta(p, s, 'pia', 1, 1)
  },
  escritorio: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    encosta(p, s, 'estante', 2, 1)
    encosta(p, s, 'estante', 2, 1)
  },
  quarto: (p, s) => {
    encosta(p, s, 'cama', 1, 2, { cor: p.r.um(['#7a2e2e', '#2e4a7a', '#4a6a2e', '#6a5a2e']) })
    encosta(p, s, 'bau', 1, 1)
    encosta(p, s, 'estante', 1, 1)
  },
}

export function mobiliaCasa(p: Planta, s: Sala): void {
  const fn = MOBILIA_DA_CASA[s.tipo ?? ''] ?? MOBILIA_DA_CASA.quarto
  fn?.(p, s)
}

function portaDaFrente(p: Planta, salas: Sala[], yBase: number): Casa {
  const na = salas.filter((s) => s.y + s.h === yBase)
  const s = na.find((x) => x.tipo === 'sala') ?? na[0] ?? salas[0]
  if (!s) return [0, yBase]
  const pos = Math.floor(s.w / 2)
  portaSala(p, s, 's', pos)
  return [s.x + pos, s.y + s.h]
}

export function janelasExternas(p: Planta, salas: Sala[], q: Ret): void {
  for (const s of salas) {
    if (s.tipo === 'banheiro') continue
    if (s.y === q.y) janelas(p, s, 'n', 3)
    if (s.x === q.x) janelas(p, s, 'o', 3)
    if (s.x + s.w === q.x + q.w) janelas(p, s, 'l', 3)
    if (s.y + s.h === q.y + q.h) janelas(p, s, 's', 4)
  }
}

export function mansao(r: Sorteio): Planta {
  const C = 32
  const R = 24
  const p = planta(C, R, 'grama', r)
  p.parede = 'tijolo'
  const jardim = novaZona(p, { borda: 'janela', est: 'cerca' })
  cada(p, 1, 1, C - 2, R - 2, (x, y) => p.zona.set(x, y, jardim))
  const w = r.int(20, 24)
  const h = r.int(13, 15)
  const q: Ret = { x: Math.floor((C - w) / 2), y: 2, w, h }
  const salas = comodos(p, q, ['sala', 'jantar', 'cozinha', 'quarto', 'quarto', 'escritorio', 'banheiro', 'quarto'])
  const [fx, fy] = portaDaFrente(p, salas, q.y + h)
  janelasExternas(p, salas, q)
  porta(p, fx, R - 2, 's', 'aberto')
  poeChao(p, fx, fy, 1, R - fy, 'calcada')
  reservaPortas(p)
  for (const s of salas) mobiliaCasa(p, s)
  const porao = r.pick(salas.filter((s) => s.tipo !== 'banheiro'))
  if (porao && encosta(p, porao, 'escada', 1, 2)) {
    const es = ultimoObj(p)
    if (es) marca(p, t('Escada para o porão'), es.x + 0.5, es.y + es.h + 0.3, 'sangue')
  }
  for (let k = 0; k < 40; k++) {
    const ax = r.int(1, C - 2)
    const ay = r.int(1, R - 2)
    if (p.zona.get(ax, ay) === jardim && p.mat.get(ax, ay) === 'grama' && mobLivre(p, ax, ay, 1, 1)) {
      obj(p, r.chance(0.6) ? 'arbusto' : 'arvore', ax, ay, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.25 })
    }
  }
  const sl = salas.find((s) => s.tipo === 'sala') ?? salas[0]
  if (sl) naSala(p, sl, t('Morador'), 1)
  if (porao) naSala(p, porao, t('Figura misteriosa'), 1)
  pjs(p, fx - 2, R - 3, 5, 2)
  if (r.chance(0.5)) espelha(p)
  return p
}
