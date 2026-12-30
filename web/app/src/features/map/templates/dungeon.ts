import { t } from '@/shared/i18n/i18n'
import { kindPorta, salasSoltas } from './molds-common'
import {
  cada,
  type Casa,
  centro,
  corredor,
  encosta,
  lugar,
  marca,
  naSala,
  noMeio,
  novaZona,
  obj,
  pjs,
  type Planta,
  planta,
  reservaPortas,
  type Ret,
  rochaEm,
  sala,
  type Sala,
  type Sorteio,
  varios,
} from './plan'

/* ---------- MASMORRA ---------- */

function salaDoChefe(p: Planta, s: Ret): void {
  if (s.w >= 6 && s.h >= 6) {
    const cantos: Casa[] = [
      [1, 1],
      [s.w - 2, 1],
      [1, s.h - 2],
      [s.w - 2, s.h - 2],
    ]
    for (const [qx, qy] of cantos)
      obj(p, 'coluna', s.x + qx, s.y + qy, 1, 1, { bloq: 'parede', forma: 'circ', folga: 0.2 })
  }
  const meio = s.x + Math.floor(s.w / 2) - 1
  obj(p, 'tapete', meio, s.y + 1, 2, s.h - 2, { cor: '#5a1e1e' })
  obj(p, 'trono', meio, s.y, 2, 1)
  encosta(p, s, 'bau', 1, 1)
  marca(p, t('Sala do chefe'), s.x + s.w / 2, s.y + s.h - 0.5, 'sangue')
  const e = lugar(p, s.x + 1, s.y + 1, s.w - 2, s.h - 2, 2)
  if (e) p.tokens.push({ nome: t('Chefe'), x: e[0], y: e[1], npc: true, tam: 2 })
  naSala(p, s, t('Lacaio'), 2)
}

const SALAS_MASMORRA: Record<string, (p: Planta, s: Ret) => void> = {
  deposito: (p, s) => {
    varios(p, s, 'caixote', p.r.int(2, 4), encosta)
    varios(p, s, 'barril', p.r.int(1, 3), encosta)
    if (p.r.chance(0.5)) naSala(p, s, t('Rato gigante'), p.r.int(1, 2))
  },
  cripta: (p, s) => {
    const n = p.r.int(2, 4)
    for (let q = 0; q < n; q++) encosta(p, s, 'tumulo', 1, 2)
    varios(p, s, 'ossos', 2, noMeio)
    naSala(p, s, t('Esqueleto'), p.r.int(2, 3))
  },
  guarda: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    varios(p, s, 'cadeira', 2, noMeio)
    encosta(p, s, 'estante', 1, 2)
    naSala(p, s, t('Goblin'), p.r.int(2, 4))
  },
  tesouro: (p, s) => {
    encosta(p, s, 'bau', 1, 1)
    encosta(p, s, 'bau', 1, 1)
    const [cx, cy] = centro(s)
    marca(p, t('Armadilha'), cx + 0.5, cy + 0.5, 'sangue')
  },
  templo: (p, s) => {
    encosta(p, s, 'altar', 2, 1)
    encosta(p, s, 'estatua', 1, 1)
    encosta(p, s, 'estatua', 1, 1)
    naSala(p, s, t('Cultista'), p.r.int(1, 3))
  },
}

function armadilhaNoCorredor(p: Planta, corr: number): void {
  const livres: Casa[] = []
  cada(p, 0, 0, p.cols, p.rows, (x, y) => {
    if (p.zona.get(x, y) === corr && !p.mob.get(x, y)) livres.push([x, y])
  })
  const a = p.r.pick(livres)
  if (a) marca(p, t('Armadilha'), a[0] + 0.5, a[1] + 0.5, 'sangue')
}

export function masmorra(r: Sorteio): Planta {
  const C = 36
  const R = 26
  const p = planta(C, R, 'rocha', r)
  rochaEm(p, 0, 0, C, R, 'rocha')
  const salas = salasSoltas(p, 9, [4, 8, 4, 7]).map((s) => sala(p, s.x, s.y, s.w, s.h, 'laje'))
  const corr = novaZona(p)
  const kp = kindPorta(p, 0.3)
  for (let i = 1; i < salas.length; i++) corredor(p, salas[i - 1] as Sala, salas[i] as Sala, corr, 'laje', 1, kp)
  const extra = salas.length > 3 ? salas[r.int(2, salas.length - 2)] : undefined
  if (salas[0] && extra) corredor(p, salas[0], extra, corr, 'laje', 1, kp)
  reservaPortas(p)
  const ent = salas[0]
  const chefe = salas.at(-1)
  if (!ent || !chefe) return p
  obj(p, 'escada', ent.x, ent.y, 1, 1)
  marca(p, t('Entrada'), ent.x + 1.5, ent.y + 0.5, 'ouro')
  salaDoChefe(p, chefe)
  const tipos = r.mistura(['deposito', 'cripta', 'guarda', 'tesouro', 'templo', 'deposito', 'guarda'])
  salas.slice(1, -1).forEach((s, k) => SALAS_MASMORRA[tipos[k % tipos.length] ?? '']?.(p, s))
  armadilhaNoCorredor(p, corr)
  pjs(p, ent.x, ent.y, ent.w, ent.h)
  return p
}
