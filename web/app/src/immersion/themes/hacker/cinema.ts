import { cena, deQuem, doValor, peca, pecas } from '@/immersion/kit/stage'
import type { Rajada } from '@/immersion/types'

/* ---------- FIGURAS EM PIXEL ---------- */

const CADEADO = [
  '....11111....',
  '...1.....1...',
  '..1.......1..',
  '..1..........',
  '..1..........',
  '.22222222222.',
  '.22222222222.',
  '.22222.22222.',
  '.2222...2222.',
  '.22222.22222.',
  '.22222.22222.',
  '.22222222222.',
  '.22222222222.',
]
const SOBE = [
  '......1......',
  '.....111.....',
  '....11111....',
  '...1111111...',
  '..111111111..',
  '.....111.....',
  '......2......',
  '.....222.....',
  '....22222....',
  '...2222222...',
  '..222222222..',
  '.....222.....',
  '.....222.....',
]

function pixels(pai: HTMLElement, mapa: string[]): void {
  const grade = peca(pai, 'hk-pixels')
  const casas = mapa.join('')
  const lado = mapa.length
  pecas(grade, casas.length, (i) => {
    const x = i % lado
    const y = Math.floor(i / lado)
    const c = casas[i] ?? '.'
    return {
      '--c': c === '.' ? 'transparent' : c === '1' ? 'var(--gold2)' : 'var(--gold)', // NOSONAR
      '--d': String((((x * 73 + y * 131) % 97) / 97) * 0.3),
      '--v': c === '.' ? '0' : '1',
    }
  })
}

const BITS: Rajada = {
  n: 46,
  forma: 'pixel',
  cores: ['gold', 'gold2', 'blood2'],
  velocidade: [160, 480],
  vida: [0.5, 1.1],
  tamanho: [2, 5],
  gravidade: 0,
  arrasto: 2.2,
  espalha: 2.4,
  brilho: true,
}

/* ---------- CENAS ---------- */

export const critico = (rotulo: string) =>
  cena({
    nome: 'acesso',
    rotulo,
    sub: doValor,
    figura: (f) => pixels(f, CADEADO),
    entrada: 'dado',
    auge: { em: 0.44, som: 'max', cor: 'gold', rajada: BITS, revela: 'decodifica' },
  })

export const nivel = (rotulo: string) =>
  cena({
    nome: 'raiz',
    rotulo,
    sub: deQuem,
    figura: (f) => pixels(f, SOBE),
    entrada: 'dado',
    auge: {
      em: 0.44,
      som: 'nivel',
      cor: 'gold2',
      rajada: { ...BITS, gravidade: -160 },
      onde: 'base',
      revela: 'decodifica',
    },
  })
