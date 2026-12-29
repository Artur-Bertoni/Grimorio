/* ---------- TIPOS ---------- */

export type MomentoDoMurmurio =
  'critico' | 'falha' | 'sessao' | 'combate' | 'fim-combate' | 'descanso' | 'nivel' | 'queda'

export const MOMENTOS_DO_MURMURIO: readonly MomentoDoMurmurio[] = [
  'critico',
  'falha',
  'sessao',
  'combate',
  'fim-combate',
  'descanso',
  'nivel',
  'queda',
]

export type Vogal = 'a' | 'E' | 'e' | 'i' | 'O' | 'o' | 'u' | 'm'

export type FonteDaVoz = 'voz' | 'sopro' | 'bipe'

export type Contorno = {
  graus: readonly number[]
  tempos: readonly number[]
  ritmo: number
  vol: number
  cor: -1 | 0 | 1
  sopro: number
  cai: number
  atraso: number
}

export type SalaDoMurmurio = { dur: number; mistura: number; escura: number }

export type VozMurmurio = {
  fonte: FonteDaVoz
  tom: number
  naipes: readonly number[]
  espalha: number
  largura: number
  registro: number
  vogais: string
  silaba: number
  vibrato: number
  vibratoHz?: number
  sopro: number
  folga: number
  consoante: number
  sala: SalaDoMurmurio
  banda?: readonly [number, number]
  anel?: { freq: number; mistura: number }
  aspereza?: number
  degrau?: boolean
  volume: number
  contornos?: Partial<Record<MomentoDoMurmurio, Partial<Contorno>>>
}

export type Silaba = { ini: number; dur: number; semitom: number; vogal: Vogal; vol: number; consoante: boolean }
export type PlanoDaVoz = { naipe: number; atraso: number; desafina: number; pan: number; silabas: Silaba[] }
export type Plano = { vozes: PlanoDaVoz[]; dur: number; contorno: Contorno }

/* ---------- LIMITES ---------- */

export const DUR_MIN = 0.8
export const DUR_MAX = 2
export const PISO_HZ = 40
export const TETO_HZ = 5800
export const MAX_VOZES = 6

/* ---------- VOGAIS ---------- */

export const FORMANTES: Record<Vogal, readonly [number, number, number]> = {
  a: [700, 1150, 2700],
  E: [550, 1750, 2550],
  e: [420, 1950, 2650],
  i: [300, 2200, 2950],
  O: [560, 880, 2550],
  o: [430, 780, 2550],
  u: [330, 640, 2450],
  m: [270, 1050, 2250],
}

export const GANHOS: Record<Vogal, readonly [number, number, number]> = {
  a: [1, 0.55, 0.28],
  E: [1, 0.5, 0.3],
  e: [1, 0.45, 0.3],
  i: [1, 0.35, 0.3],
  O: [1, 0.5, 0.2],
  o: [1, 0.45, 0.15],
  u: [1, 0.3, 0.1],
  m: [1, 0.12, 0.05],
}

const CLARAS = new Set<Vogal>(['a', 'E', 'e', 'i'])
const ESCURAS = new Set<Vogal>(['O', 'o', 'u', 'm'])

function ehVogal(ch: string): ch is Vogal {
  return ch in FORMANTES
}

export function vogaisDe(paleta: string): Vogal[] {
  const l = [...paleta].filter(ehVogal)
  return l.length ? l : ['a', 'o']
}

export function formantesDe(v: Vogal, escala: number): [number, number, number] {
  const [a, b, c] = FORMANTES[v]
  const k = Math.max(0.5, escala)
  return [Math.min(TETO_HZ, a * k), Math.min(TETO_HZ, b * k), Math.min(TETO_HZ, c * k)]
}

export function escolheVogal(paleta: Vogal[], cor: -1 | 0 | 1, antes: Vogal | null, sorte: () => number): Vogal {
  let l = paleta
  if (cor > 0) l = paleta.filter((v) => CLARAS.has(v))
  else if (cor < 0) l = paleta.filter((v) => ESCURAS.has(v))
  if (!l.length) l = paleta
  const outras = l.length > 1 && antes ? l.filter((v) => v !== antes) : l
  return outras[Math.floor(sorte() * outras.length) % outras.length] ?? 'a'
}

export function escalaDosFormantes(voz: VozMurmurio, semitons: number): number {
  return voz.registro * 2 ** (semitons / (voz.fonte === 'sopro' ? 36 : 120))
}

/* ---------- CONTORNOS ---------- */

export const CONTORNOS: Record<MomentoDoMurmurio, Contorno> = {
  critico: {
    graus: [0, 4, 7, 12],
    tempos: [0.8, 0.8, 1, 2.6],
    ritmo: 1,
    vol: 1,
    cor: 1,
    sopro: 0,
    cai: 0,
    atraso: 0.18,
  },
  falha: {
    graus: [3, 2, 0, -2, -5],
    tempos: [1, 0.9, 1, 1.2, 2.6],
    ritmo: 1.15,
    vol: 0.85,
    cor: -1,
    sopro: 0.1,
    cai: 1.5,
    atraso: 0.25,
  },
  sessao: {
    graus: [0, 0, 5, 7, 5, 7],
    tempos: [0.8, 0.8, 1, 1.2, 0.9, 2.6],
    ritmo: 1.1,
    vol: 0.8,
    cor: 0,
    sopro: 0,
    cai: 0,
    atraso: 0.35,
  },
  combate: {
    graus: [0, 1, 0, 1, 3, 1, 0],
    tempos: [0.6, 0.6, 0.6, 0.6, 0.9, 0.7, 1.8],
    ritmo: 0.85,
    vol: 0.95,
    cor: -1,
    sopro: 0.05,
    cai: 0.5,
    atraso: 0.3,
  },
  'fim-combate': {
    graus: [7, 5, 4, 2, 0],
    tempos: [0.9, 0.8, 0.9, 1, 2.6],
    ritmo: 1.1,
    vol: 0.75,
    cor: 1,
    sopro: 0.05,
    cai: 0,
    atraso: 0.3,
  },
  descanso: {
    graus: [0, 2, 4, 2, 0],
    tempos: [1.2, 1, 1.2, 1, 2.8],
    ritmo: 1.45,
    vol: 0.55,
    cor: 0,
    sopro: 0.2,
    cai: 0.5,
    atraso: 0.4,
  },
  nivel: {
    graus: [0, 2, 4, 5, 7, 9, 12],
    tempos: [0.6, 0.6, 0.6, 0.6, 0.6, 0.8, 2.4],
    ritmo: 0.85,
    vol: 0.9,
    cor: 1,
    sopro: 0,
    cai: 0,
    atraso: 0.25,
  },
  queda: {
    graus: [0, -1, -3, -5, -7],
    tempos: [1.2, 1, 1.1, 1.2, 2.8],
    ritmo: 1.6,
    vol: 0.6,
    cor: -1,
    sopro: 0.15,
    cai: 2,
    atraso: 0.5,
  },
}

export function ehMomentoDoMurmurio(x: unknown): x is MomentoDoMurmurio {
  return typeof x === 'string' && x in CONTORNOS
}

export function contornoDe(voz: VozMurmurio, m: MomentoDoMurmurio): Contorno {
  return { ...CONTORNOS[m], ...voz.contornos?.[m] }
}

function somaTempos(c: Contorno): number {
  const n = Math.min(c.graus.length, c.tempos.length)
  let s = 0
  for (let i = 0; i < n; i++) s += c.tempos[i] ?? 0
  return s
}

export function duracaoDe(c: Contorno, silaba: number): number {
  const bruto = somaTempos(c) * silaba * c.ritmo
  return Math.min(DUR_MAX, Math.max(DUR_MIN, bruto))
}

export function hzDe(tom: number, semitons: number): number {
  return Math.max(PISO_HZ, tom * 2 ** (semitons / 12))
}

/* ---------- PLANO ---------- */

function sequenciaComum(paleta: Vogal[], c: Contorno, n: number, sorte: () => number): Vogal[] {
  const l: Vogal[] = []
  let antes: Vogal | null = null
  for (let j = 0; j < n; j++) {
    antes = escolheVogal(paleta, c.cor, antes, sorte)
    l.push(antes)
  }
  return l
}

function panDe(i: number, n: number, largura: number): number {
  if (n < 2) return 0
  return Math.max(-1, Math.min(1, (-1 + (2 * i) / (n - 1)) * largura))
}

type Base = { voz: VozMurmurio; c: Contorno; n: number; k: number; paleta: Vogal[]; comum: Vogal[] }

type Parte = { j: number; p: number; ini: number; dur: number; antes: Vogal | null }

function parteDaSilaba(b: Base, solta: boolean, x: Parte, sorte: () => number): Silaba {
  const { voz, c, n, paleta, comum } = b
  const vogal: Vogal = solta || x.p > 0 ? escolheVogal(paleta, c.cor, x.antes, sorte) : (comum[x.j] ?? 'a')
  const desvio = solta ? (sorte() - 0.5) * voz.folga * 3 : 0
  const chance = x.j === 0 && x.p === 0 ? voz.consoante * 0.5 : voz.consoante
  return {
    ini: x.ini,
    dur: x.dur,
    semitom: (c.graus[x.j] ?? 0) + desvio,
    vogal,
    vol: (0.85 + sorte() * 0.15) * (x.j === n - 1 ? 1 : 0.92),
    consoante: sorte() < chance,
  }
}

function silabasDaVoz(b: Base, solta: boolean, sorte: () => number): Silaba[] {
  const l: Silaba[] = []
  let t = 0
  let antes: Vogal | null = null
  for (let j = 0; j < b.n; j++) {
    const d = (b.c.tempos[j] ?? 1) * b.k
    const partes = solta && j < b.n - 1 && d > 0.12 ? 2 : 1
    for (let p = 0; p < partes; p++) {
      const s = parteDaSilaba(b, solta, { j, p, ini: t, dur: d / partes, antes }, sorte)
      antes = s.vogal
      l.push(s)
      t += d / partes
    }
  }
  return l
}

export function planeja(voz: VozMurmurio, m: MomentoDoMurmurio, sorte: () => number): Plano {
  const c = contornoDe(voz, m)
  const n = Math.min(c.graus.length, c.tempos.length)
  const dur = duracaoDe(c, voz.silaba)
  const soma = somaTempos(c) || 1
  const paleta = vogaisDe(voz.vogais)
  const base: Base = { voz, c, n, k: dur / soma, paleta, comum: sequenciaComum(paleta, c, n, sorte) }
  const naipes = voz.naipes.length ? voz.naipes.slice(0, MAX_VOZES) : [0]
  const solta = voz.folga > 0.6
  const vozes = naipes.map((naipe, i): PlanoDaVoz => ({
    naipe,
    atraso: i === 0 ? 0 : sorte() * (0.012 + voz.folga * 0.14),
    desafina: (sorte() * 2 - 1) * voz.espalha,
    pan: panDe(i, naipes.length, voz.largura),
    silabas: silabasDaVoz(base, solta, sorte),
  }))
  return { vozes, dur, contorno: c }
}

/* ---------- CONFERENCIA ---------- */

export function extremosDoPlano(voz: VozMurmurio, p: Plano): { grave: number; agudo: number; formante: number } {
  let grave = Infinity
  let agudo = 0
  let formante = 0
  for (const v of p.vozes)
    for (const s of v.silabas) {
      const semi = v.naipe + s.semitom
      grave = Math.min(grave, voz.tom * 2 ** ((semi - p.contorno.cai) / 12))
      agudo = Math.max(agudo, voz.tom * 2 ** (semi / 12))
      formante = Math.max(formante, FORMANTES[s.vogal][2] * escalaDosFormantes(voz, semi))
    }
  return { grave, agudo, formante }
}
