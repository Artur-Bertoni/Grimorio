import { t as traduz } from '@/shared/i18n/i18n'
import { espalha, semprePorta } from './molds-common'
import {
  cada,
  type Casa,
  corredor,
  encosta,
  type Lado,
  marca,
  mobLivre,
  naSala,
  noMeio,
  novaZona,
  obj,
  pjs,
  type Planta,
  planta,
  poe,
  portaSala,
  reservaPortas,
  type Sala,
  sala,
  type Sorteio,
} from './plan'

/* ---------- ESTACAO ---------- */

const NOME_MODULO: Record<string, string> = {
  get hangar() {
    return traduz('Hangar')
  },
  controle: 'Controle',
  get laboratorio() {
    return traduz('Laboratório')
  },
  get alojamento() {
    return traduz('Alojamento')
  },
  get gerador() {
    return traduz('Gerador')
  },
}

const MOBILIA_MODULO: Record<string, (p: Planta, m: Sala) => void> = {
  hangar: (p, m) => {
    noMeio(p, m, 'nave', 4, 3, { bloq: 'parede', folga: 0.35 })
    for (let k = 0; k < 3; k++) encosta(p, m, 'contentor', 1, 2, { cor: p.r.um(['#5d6e50', '#7a5a2a', '#4a5a7a']) })
  },
  controle: (p, m) => {
    encosta(p, m, 'console', 3, 1, { bloq: 'janela' })
    encosta(p, m, 'console', 1, 2)
    noMeio(p, m, 'mesa', 2, 1)
    naSala(p, m, traduz('Comandante'), 1)
  },
  laboratorio: (p, m) => {
    encosta(p, m, 'bancada', 2, 1)
    encosta(p, m, 'bancada', 2, 1)
    encosta(p, m, 'tanque', 1, 1)
    naSala(p, m, traduz('Técnico'), 2)
  },
  alojamento: (p, m) => {
    for (let k = 0; k < 3; k++) encosta(p, m, 'cama', 1, 2, { cor: '#3d4c5c' })
    noMeio(p, m, 'mesa', 1, 1)
  },
  gerador: (p, m) => {
    noMeio(p, m, 'reator', 3, 3, { bloq: 'parede', forma: 'circ', folga: 0.3 })
    encosta(p, m, 'console', 1, 1)
  },
}

function modulos(p: Planta): Sala[] {
  const r = p.r
  const tipos = ['hangar', 'controle', 'laboratorio', 'alojamento', 'gerador']
  const slots = r
    .mistura<Casa>([
      [2, 2],
      [15, 2],
      [28, 2],
      [2, 17],
      [15, 17],
      [28, 17],
    ])
    .slice(0, 5)
  const mods = slots.map((s, i) => {
    const t = tipos[i] ?? 'gerador'
    const grande = t === 'hangar'
    const w = grande ? r.int(10, 11) : r.int(7, 9)
    const h = grande ? r.int(9, 10) : r.int(6, 8)
    const x = Math.min(p.cols - w - 1, s[0] + r.int(0, 2))
    const y = Math.min(p.rows - h - 1, s[1] + r.int(0, 2))
    const m = sala(p, x, y, w, h, t === 'gerador' ? 'grade' : 'metal')
    m.tipo = t
    return m
  })
  return mods.sort((a, b) => a.x + a.y * 0.5 - (b.x + b.y * 0.5))
}

function casasDeFora(p: Planta): Casa[] {
  const fora: Casa[] = []
  cada(p, 0, 0, p.cols, p.rows, (x, y) => {
    if (p.zona.get(x, y) === -1 && !p.mob.get(x, y)) fora.push([x, y])
  })
  return fora
}

export function estacao(r: Sorteio): Planta {
  const R = 30
  const p = planta(40, R, 'marte', r)
  p.parede = 'metal'
  const mods = modulos(p)
  const tubo = novaZona(p)
  for (let i = 1; i < mods.length; i++) corredor(p, mods[i - 1] as Sala, mods[i] as Sala, tubo, 'metal', 2, semprePorta)
  const hangar = mods.find((m) => m.tipo === 'hangar') ?? mods[0]
  if (!hangar) return p
  const lado: Lado = hangar.y > R / 2 ? 's' : 'n'
  const pos = Math.floor(hangar.w / 2) - 1
  for (let q = 0; q < 3; q++) portaSala(p, hangar, lado, pos + q - 1, 'porta')
  marca(
    p,
    traduz('Portão do hangar'),
    hangar.x + hangar.w / 2,
    lado === 's' ? hangar.y + hangar.h + 0.5 : hangar.y - 0.5,
    'aviso',
  )
  reservaPortas(p)
  for (const m of mods) {
    MOBILIA_MODULO[m.tipo ?? '']?.(p, m)
    marca(p, NOME_MODULO[m.tipo ?? ''] ?? '', m.x + m.w / 2, m.y + 0.5, 'ouro')
  }
  espalha(p, 40, () => 'rocha', false)
  const fora = casasDeFora(p)
  const an = r.pick(fora)
  if (an) obj(p, 'antena', an[0], an[1], 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.2 })
  const ro = r.pick(fora)
  if (ro && mobLivre(p, ro[0], ro[1], 2, 1)) obj(p, 'carro', ro[0], ro[1], 2, 1, { bloq: 'janela', cor: '#c9a04a' })
  poe(p, traduz('Segurança'), [hangar.x, hangar.y, hangar.w, hangar.h], true)
  const vul = r.pick(fora)
  if (vul) poe(p, traduz('Presença desconhecida'), [vul[0], vul[1], 1, 1], true)
  pjs(p, hangar.x, hangar.y, hangar.w, hangar.h)
  return p
}
