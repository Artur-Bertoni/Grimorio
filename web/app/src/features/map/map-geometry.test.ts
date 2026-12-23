import { describe, expect, it } from 'vitest'
import {
  afinaTraco,
  arred,
  arredPts,
  dentroPoli,
  distCasas,
  distTexto,
  distTrilha,
  encaixa,
  encaixaPonto,
  escalaDe,
  fmt,
  formaAberta,
  iniciais,
  ladoDe,
  limita,
  livreTrecho,
  num,
  ptsRetangulo,
  trechosDe,
  type Elemento,
  type Grade,
  type Pt,
} from './map-geometry'

const QUADRADO: Grade = { tipo: 'quadrado', tam: 70 }

function parede(id: number, pts: Pt[], kind = 'parede', aberta = false): Elemento {
  return { id, tipo: 'PAREDE', dados: { kind, pts, aberta } }
}

describe('números', () => {
  it('num cai no padrão quando não é número finito', () => {
    expect(num('3', 0)).toBe(3)
    expect(num('x', 5)).toBe(5)
    expect(num(Infinity, 1)).toBe(1)
  })

  it('arredonda a um décimo e formata com vírgula', () => {
    expect(arred(1.26)).toBe(1.3)
    expect(arredPts([[1.04, 2.06]])).toEqual([[1, 2.1]])
    expect(fmt(1.5)).toBe('1,5')
    expect(fmt(2)).toBe('2')
    expect(limita(12, 0, 10)).toBe(10)
    expect(limita(-1, 0, 10)).toBe(0)
  })
})

describe('grade', () => {
  it('o lado tem piso e padrão', () => {
    expect(ladoDe({ tam: 4 })).toBe(8)
    expect(ladoDe({})).toBe(70)
  })

  it('a escala aceita vírgula e recusa o que não serve', () => {
    expect(escalaDe({ escala: '1,5' })).toBe(1.5)
    expect(escalaDe({ escala: 'x' })).toBe(1)
    expect(escalaDe({ escala: -1 })).toBe(1)
  })

  it('o token encaixa no centro da casa, e o de 2 casas no canto entre elas', () => {
    expect(encaixa(10, 10, 1, QUADRADO)).toEqual({ x: 35, y: 35 })
    expect(encaixa(100, 10, 1, QUADRADO)).toEqual({ x: 105, y: 35 })
    expect(encaixa(100, 100, 2, QUADRADO)).toEqual({ x: 70, y: 70 })
    expect(encaixa(13, 17, 1, { tipo: 'nenhum' })).toEqual({ x: 13, y: 17 })
  })

  it('o ponto encaixa no cruzamento mais perto, respeitando o deslocamento', () => {
    expect(encaixaPonto(40, 100, QUADRADO)).toEqual({ x: 70, y: 70 })
    expect(encaixaPonto(40, 100, { ...QUADRADO, ox: 10, oy: 10 })).toEqual({ x: 10, y: 80 })
  })
})

describe('distância', () => {
  it('conta a diagonal como a regra escolhida', () => {
    expect(distCasas(0, 0, 210, 140, QUADRADO)).toBe(4)
    expect(distCasas(0, 0, 210, 140, { ...QUADRADO, diagonal: '1' })).toBe(3)
    expect(distCasas(0, 0, 210, 140, { ...QUADRADO, diagonal: 'eu' })).toBeCloseTo(Math.hypot(3, 2))
  })

  it('o trajeto soma as pernas e nunca dá menos que a reta', () => {
    const t: Pt[] = [
      [0, 0],
      [70, 0],
      [70, 70],
    ]
    expect(distTrilha(t, QUADRADO)).toBe(2)
  })

  it('o texto leva a unidade, a escala e as casas', () => {
    expect(distTexto(2, { unidade: 'm', escala: 1.5 })).toBe('3 m · 2 casas')
    expect(distTexto(1, {})).toBe('1 · 1 casa')
  })
})

describe('formas', () => {
  it('linha e traço livre são abertos', () => {
    expect(formaAberta('linha')).toBe(true)
    expect(formaAberta('livre')).toBe(true)
    expect(formaAberta('retangulo')).toBe(false)
  })

  it('o retângulo sai dos dois cantos', () => {
    expect(
      ptsRetangulo([
        [0, 0],
        [2, 3],
      ]),
    ).toEqual([
      [0, 0],
      [2, 0],
      [2, 3],
      [0, 3],
    ])
  })

  it('sabe se o ponto está dentro do polígono', () => {
    const q: Pt[] = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ]
    expect(dentroPoli(5, 5, q)).toBe(true)
    expect(dentroPoli(15, 5, q)).toBe(false)
  })

  it('o traço longo é afinado para 100 pontos, com as pontas', () => {
    const pts: Pt[] = Array.from({ length: 250 }, (_, i) => [i, i * 2])
    const fino = afinaTraco(pts)
    expect(fino).toHaveLength(100)
    expect(fino[0]).toEqual([0, 0])
    expect(fino.at(-1)).toEqual([249, 498])
    expect(afinaTraco(pts.slice(0, 10))).toHaveLength(10)
  })

  it('as iniciais são duas, em maiúscula', () => {
    expect(iniciais('ana maria souza')).toBe('AM')
    expect(iniciais('  zé  ')).toBe('Z')
    expect(iniciais('')).toBe('?')
  })
})

describe('paredes e visão', () => {
  const els: Elemento[] = [
    parede(1, [
      [0, 0],
      [10, 0],
      [10, 10],
    ]),
    parede(
      2,
      [
        [20, 0],
        [20, 10],
      ],
      'porta',
      true,
    ),
    parede(
      3,
      [
        [30, 0],
        [30, 10],
      ],
      'janela',
    ),
    { id: 4, tipo: 'TOKEN', dados: { x: 5, y: 5 } },
  ]

  it('porta aberta não barra e janela só não barra a visão', () => {
    expect(trechosDe(els, false)).toEqual([
      [0, 0, 10, 0],
      [10, 0, 10, 10],
      [30, 0, 30, 10],
    ])
    expect(trechosDe(els, true)).toEqual([
      [0, 0, 10, 0],
      [10, 0, 10, 10],
    ])
  })

  it('a linha que cruza a parede não passa', () => {
    const t = trechosDe(
      [
        parede(1, [
          [5, -5],
          [5, 5],
        ]),
      ],
      true,
    )
    expect(livreTrecho(t, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(false)
    expect(livreTrecho(t, { x: 0, y: 10 }, { x: 10, y: 10 })).toBe(true)
  })
})
