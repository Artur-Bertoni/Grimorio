import { describe, expect, it } from 'vitest'
import { emPedacos, leVtt, tipoDaImagem } from './map-import'

const arquivo = (mais: Record<string, unknown> = {}) =>
  JSON.stringify({
    format: 0.3,
    resolution: { map_origin: { x: 1, y: 2 }, map_size: { x: 10, y: 8 }, pixels_per_grid: 70 },
    line_of_sight: [
      [
        { x: 1, y: 2 },
        { x: 3, y: 2 },
        { x: 3, y: 4.5 },
      ],
    ],
    portals: [
      {
        bounds: [
          { x: 3, y: 5 },
          { x: 4, y: 5 },
        ],
        closed: true,
      },
    ],
    image: 'iVBORw0KGgo=',
    ...mais,
  })

describe('mapa pronto de outro programa', () => {
  it('tira a origem e passa de casa para pixel', () => {
    const m = leVtt(arquivo())
    expect(m).toMatchObject({ casa: 70, colunas: 10, linhas: 8, paredes: 1, portas: 1, cortadas: 0 })
    expect(m?.elementos[0]?.dados).toEqual({
      kind: 'porta',
      aberta: false,
      pts: [
        [140, 210],
        [210, 210],
      ],
    })
    expect(m?.elementos[1]?.dados.pts).toEqual([
      [0, 0],
      [140, 0],
      [140, 175],
    ])
  })

  it('porta aberta continua aberta', () => {
    const m = leVtt(
      arquivo({
        portals: [
          {
            closed: false,
            bounds: [
              { x: 3, y: 5 },
              { x: 4, y: 5 },
            ],
          },
        ],
      }),
    )
    expect(m?.elementos[0]?.dados.aberta).toBe(true)
  })

  it('recusa o que nao e mapa ou nao tem imagem', () => {
    expect(leVtt('oi')).toBeNull()
    expect(leVtt('{}')).toBeNull()
    expect(leVtt(arquivo({ image: '' }))).toBeNull()
  })

  it('linha comprida vira pedacos que se tocam', () => {
    const partes = emPedacos([0, 1, 2, 3, 4], 3)
    expect(partes).toEqual([
      [0, 1, 2],
      [2, 3, 4],
    ])
  })

  it('corta o que passa do limite e avisa quanto', () => {
    const linha = [
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ]
    const m = leVtt(arquivo({ line_of_sight: Array.from({ length: 1200 }, () => linha), portals: [] }))
    expect(m?.elementos).toHaveLength(990)
    expect(m?.cortadas).toBe(210)
  })

  it('reconhece o formato da imagem', () => {
    expect(tipoDaImagem('iVBORw0')).toBe('image/png')
    expect(tipoDaImagem('UklGRabc')).toBe('image/webp')
    expect(tipoDaImagem('xxxx')).toBe('')
  })
})
