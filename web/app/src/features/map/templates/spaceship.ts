import { t as traduz } from '@/shared/i18n/i18n'
import {
  type Casa,
  encosta,
  marca,
  naSala,
  noMeio,
  npcs,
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
  varios,
} from './plan'

/* ---------- NAVE ---------- */

const ALAS_DA_NAVE: Record<string, (p: Planta, s: Sala) => void> = {
  alojamento: (p, s) => {
    encosta(p, s, 'cama', 1, 2, { cor: '#3d4c5c' })
    encosta(p, s, 'cama', 1, 2, { cor: '#3d4c5c' })
  },
  enfermaria: (p, s) => {
    encosta(p, s, 'maca', 1, 2)
    encosta(p, s, 'bancada', 2, 1)
  },
  refeitorio: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    varios(p, s, 'cadeira', 3, noMeio)
  },
  carga: (p, s) => {
    for (let i = 0; i < 3; i++) encosta(p, s, 'contentor', 1, 2, { cor: p.r.um(['#5d6e50', '#7a5a2a', '#4a5a7a']) })
  },
  laboratorio: (p, s) => {
    encosta(p, s, 'bancada', 2, 1)
    encosta(p, s, 'tanque', 1, 1)
  },
  armas: (p, s) => {
    encosta(p, s, 'estante', 2, 1)
    encosta(p, s, 'contentor', 1, 1, { cor: '#6a2a2a' })
  },
}

function alasDaNave(p: Planta, y0: number, x0: number, x1: number): Sala[] {
  const r = p.r
  const tipos = r.mistura(['alojamento', 'enfermaria', 'refeitorio', 'carga', 'laboratorio', 'armas'])
  const salas: Sala[] = []
  let k = 0
  const linhas: Casa[] = [
    [y0 - 1, -1],
    [y0 + 2, 1],
  ]
  for (const [ly, dir] of linhas) {
    let x = x0
    while (x < x1 - 3) {
      let w = Math.min(r.int(4, 6), x1 - x)
      if (x1 - x - w < 4) w = x1 - x
      const h = r.int(4, 6)
      const s = sala(p, x, dir < 0 ? ly - h + 1 : ly, w, h, 'metal')
      s.tipo = tipos[k++ % tipos.length]
      portaSala(p, s, dir < 0 ? 's' : 'n', r.int(1, Math.max(1, w - 2)))
      salas.push(s)
      x += w
    }
  }
  return salas
}

export function nave(r: Sorteio): Planta {
  const p = planta(40, 24, 'espaco', r)
  p.parede = 'metal'
  const y0 = r.int(10, 11)
  const x0 = r.int(8, 9)
  const x1 = r.int(31, 32)
  const corr = sala(p, x0, y0, x1 - x0, 2, 'metal')
  const ponte = sala(p, x1, y0 - 4, r.int(5, 6), 10, 'metal')
  portaSala(p, ponte, 'o', 4, 'porta')
  portaSala(p, ponte, 'o', 5, 'porta')
  const eng = sala(p, x0 - 6, y0 - 6, 6, 14, 'grade')
  portaSala(p, eng, 'l', 6)
  portaSala(p, eng, 'l', 7)
  const salas = alasDaNave(p, y0, x0, x1)
  const cima = salas.filter((s) => s.y < y0)
  const alvo = cima[Math.floor(cima.length / 2)]
  let ax = x0 + 7
  let eclusa = false
  if (alvo) {
    ax = alvo.x + Math.floor(alvo.w / 2)
    if (alvo.y - 2 >= 0) {
      const ec = sala(p, ax - 1, alvo.y - 2, 2, 2, 'grade')
      portaSala(p, ec, 's', 0)
      portaSala(p, ec, 'n', 0)
      marca(p, traduz('Câmara de descompressão'), ax, alvo.y - 2.4, 'aviso')
      eclusa = true
    }
  }
  reservaPortas(p)
  obj(p, 'console', ponte.x + ponte.w - 2, ponte.y + 3, 1, 4, { bloq: 'janela' })
  obj(p, 'console', ponte.x + 1, ponte.y + 1, 2, 1)
  obj(p, 'console', ponte.x + 1, ponte.y + ponte.h - 2, 2, 1)
  obj(p, 'cadeira', ponte.x + ponte.w - 3, ponte.y + 4, 1, 1)
  marca(p, traduz('Ponte'), ponte.x + ponte.w / 2, ponte.y - 0.3, 'ouro')
  obj(p, 'reator', eng.x + 1, eng.y + 2, 3, 3, { bloq: 'parede', forma: 'circ', folga: 0.3 })
  obj(p, 'reator', eng.x + 1, eng.y + eng.h - 5, 3, 3, { bloq: 'parede', forma: 'circ', folga: 0.3 })
  marca(p, traduz('Engenharia'), eng.x + eng.w / 2, eng.y - 0.3, 'ouro')
  for (const s of salas) ALAS_DA_NAVE[s.tipo ?? '']?.(p, s)
  poe(p, traduz('Capitão'), [ponte.x + ponte.w - 3, ponte.y + 1, 2, ponte.h - 2], true)
  poe(p, traduz('Androide'), [eng.x, eng.y, eng.w, eng.h], true)
  npcs(p, traduz('Tripulante'), 2, corr.x, corr.y, corr.w, corr.h)
  const carga = salas.find((s) => s.tipo === 'carga') ?? salas.at(-1)
  if (carga) naSala(p, carga, traduz('Intruso'), 1)
  pjs(p, eclusa ? ax - 3 : x0 + 4, y0, 6, 2)
  return p
}
