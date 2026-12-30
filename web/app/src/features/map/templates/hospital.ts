import { t as traduz } from '@/shared/i18n/i18n'
import {
  encosta,
  janelas,
  type Lado,
  marca,
  naSala,
  noMeio,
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

/* ---------- HOSPITAL ---------- */

export const CORES_CARRO: [string, ...string[]] = ['#7a2a2a', '#2a4a7a', '#bdbdbd', '#2e2e2e', '#c9a04a']

const NOME_NO_HOSPITAL: Record<string, string> = {
  get enfermaria() {
    return traduz('Enfermaria')
  },
  get cirurgia() {
    return traduz('Cirurgia')
  },
  get laboratorio() {
    return traduz('Laboratório')
  },
  get almoxarifado() {
    return traduz('Almoxarifado')
  },
  get escritorio() {
    return traduz('Escritório')
  },
  get necroterio() {
    return traduz('Necrotério')
  },
  get contencao() {
    return traduz('Contenção')
  },
}

const ALAS_DO_HOSPITAL: Record<string, (p: Planta, s: Sala) => void> = {
  enfermaria: (p, s) => {
    for (let i = 0; i < Math.floor(s.w / 2); i++) encosta(p, s, 'maca', 1, 2)
    naSala(p, s, traduz('Paciente'), 1)
  },
  cirurgia: (p, s) => {
    noMeio(p, s, 'mesaCirurgia', 1, 2)
    encosta(p, s, 'bancada', 2, 1)
    naSala(p, s, traduz('Cirurgião'), 1)
  },
  laboratorio: (p, s) => {
    encosta(p, s, 'bancada', 2, 1)
    encosta(p, s, 'bancada', 2, 1)
    encosta(p, s, 'tanque', 1, 1)
    naSala(p, s, traduz('Pesquisador'), 1)
  },
  almoxarifado: (p, s) => {
    encosta(p, s, 'estante', 1, 2)
    varios(p, s, 'caixote', 3, encosta)
  },
  escritorio: (p, s) => {
    noMeio(p, s, 'mesa', 2, 1)
    encosta(p, s, 'estante', 2, 1)
  },
  contencao: (p, s) => {
    noMeio(p, s, 'tanque', 1, 1)
    noMeio(p, s, 'tanque', 1, 1)
    naSala(p, s, traduz('Criatura'), 1)
  },
  necroterio: (p, s) => {
    for (let j = 0; j < 2; j++) encosta(p, s, 'maca', 1, 2)
    encosta(p, s, 'estante', 2, 1)
  },
}

type Fileira = {
  de: number
  ate: number
  folga: number
  y: number
  h: number
  lado: Lado
  larg: [number, number]
  comJanela: boolean
}

function fileiraDeSalas(p: Planta, f: Fileira, tipos: readonly string[], salas: Sala[]): void {
  const r = p.r
  let x = f.de
  const lista = r.mistura(tipos)
  while (x < f.ate - f.folga) {
    let w = Math.min(r.int(f.larg[0], f.larg[1]), f.ate - x)
    if (f.ate - x - w < 4) w = f.ate - x
    const s = sala(p, x, f.y, w, f.h, 'azulejo')
    s.tipo = lista[salas.length % lista.length]
    portaSala(p, s, f.lado, r.int(1, Math.max(1, w - 2)))
    if (f.comJanela) janelas(p, s, 's', 3)
    salas.push(s)
    x += w
  }
}

export function hospital(r: Sorteio): Planta {
  const C = 36
  const R = 26
  const p = planta(C, R, 'asfalto', r)
  p.parede = 'concreto'
  const x0 = 1
  const x1 = C - 1
  const yc = r.int(9, 10)
  const yTop = 1
  const yBot = yc + 3
  const hBot = r.int(7, 8)
  const corr = sala(p, x0, yc, x1 - x0, 3, 'azulejo')
  const tipos = r.chance(0.5)
    ? ['laboratorio', 'laboratorio', 'almoxarifado', 'escritorio', 'contencao', 'enfermaria', 'necroterio']
    : ['enfermaria', 'enfermaria', 'cirurgia', 'almoxarifado', 'escritorio', 'necroterio', 'laboratorio']
  const salas: Sala[] = []
  fileiraDeSalas(
    p,
    { de: x0, ate: x1, folga: 3, y: yTop, h: yc - yTop, lado: 's', larg: [5, 8], comJanela: false },
    tipos,
    salas,
  )
  const rw = r.int(8, 10)
  const rx = Math.floor((C - rw) / 2)
  fileiraDeSalas(
    p,
    { de: x0, ate: rx, folga: 0, y: yBot, h: hBot, lado: 'n', larg: [5, 7], comJanela: true },
    tipos,
    salas,
  )
  fileiraDeSalas(
    p,
    { de: rx + rw, ate: x1, folga: 0, y: yBot, h: hBot, lado: 'n', larg: [5, 7], comJanela: true },
    tipos,
    salas,
  )
  const rec = sala(p, rx, yBot, rw, hBot, 'piso')
  rec.tipo = 'recepcao'
  portaSala(p, rec, 'n', Math.floor(rw / 2) - 1, 'aberto')
  portaSala(p, rec, 'n', Math.floor(rw / 2), 'aberto')
  portaSala(p, rec, 's', Math.floor(rw / 2) - 1)
  portaSala(p, rec, 's', Math.floor(rw / 2))
  portaSala(p, corr, 'o', 1)
  portaSala(p, corr, 'l', 1)
  reservaPortas(p)
  for (const s of salas) {
    const t = s.tipo ?? 'necroterio'
    const fn = ALAS_DO_HOSPITAL[t] ?? ALAS_DO_HOSPITAL.necroterio
    fn?.(p, s)
    const nm = NOME_NO_HOSPITAL[t]
    if (nm) marca(p, nm, s.x + s.w / 2, s.y + (s.y < yc ? 0.5 : s.h - 0.5))
  }
  const tranc = r.pick(salas.filter((s) => s.y < yc))
  if (tranc) marca(p, traduz('Porta trancada'), tranc.x + tranc.w / 2, yc + 0.4, 'sangue')
  encosta(p, rec, 'balcao', 3, 1, { bloq: 'janela' })
  varios(p, rec, 'cadeira', 3, encosta)
  varios(p, rec, 'vaso', 1, encosta)
  naSala(p, rec, traduz('Plantonista'), 1)
  poe(p, traduz('Segurança'), [corr.x, corr.y, corr.w, corr.h], true)
  const py = yBot + hBot + 1
  for (let cx = 1; cx < C - 2; cx += 2) {
    if (cx >= rx - 1 && cx <= rx + rw) continue
    if (r.chance(0.6) && py + 2 <= R) obj(p, 'carro', cx, py, 1, 2, { bloq: 'janela', cor: r.um(CORES_CARRO) })
  }
  pjs(p, rx, R - 2, rw, 2)
  return p
}
