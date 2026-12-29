import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Elemento } from './map-geometry'

const api = vi.hoisted(() => ({ muda: vi.fn(() => Promise.resolve()), cria: vi.fn(() => Promise.resolve()) }))
const MP = vi.hoisted(() => ({ id: 1, els: [] as Elemento[] }))

vi.mock('./map-actions', () => ({ mudaElemento: api.muda, criaElemento: api.cria }))
vi.mock('./map-state', () => ({
  MP,
  mudou: vi.fn(),
  lado: () => 70,
  camadaDe: () => 'npcs',
  el: (id: number) => MP.els.find((e) => e.id === id) ?? null,
}))
vi.mock('@/features/sessions/session-state', () => ({ iniDe: () => ({ lista: [] }), mudaIni: vi.fn() }))

const { alternaMarca, duplica, efeitosDe, EFEITOS_PADRAO, somaVida, vidaAgora } = await import('./quick-state')

function token(): Elemento {
  return { id: 5, tipo: 'TOKEN', dados: { x: 10, y: 20, tam: 2, vida: 8, vidaMax: 10, usado: 3 } } as Elemento
}

beforeEach(() => {
  globalThis.window ??= globalThis as never
  vi.useFakeTimers()
  api.muda.mockClear()
  api.cria.mockClear()
  MP.els = [token()]
})

describe('ações rápidas', () => {
  it('a lista de efeitos vem da mesa, sem repetir nem aceitar cor inventada', () => {
    expect(efeitosDe(undefined)).toBe(EFEITOS_PADRAO)
    expect(efeitosDe([{ t: ' Lento ', c: 'ok' }, { t: 'Lento' }, { t: '' }, { t: 'Cego', c: 'x' }])).toEqual([
      { t: 'Lento', c: 'ok' },
      { t: 'Cego', c: 'aviso' },
    ])
    expect(efeitosDe([])).toEqual([])
  })

  it('o efeito liga e desliga', () => {
    const m = { t: 'Cego', c: 'aviso' }
    expect(alternaMarca([], m)).toEqual([m])
    expect(alternaMarca([m], m)).toEqual([])
  })

  it('cliques seguidos na vida viram uma gravação só, dentro do limite', async () => {
    const e = token()
    somaVida(e, -3)
    somaVida(e, -3)
    expect(vidaAgora(e)).toBe(2)
    somaVida(e, -5)
    await vi.advanceTimersByTimeAsync(500)
    expect(api.muda).toHaveBeenCalledTimes(1)
    expect(api.muda).toHaveBeenCalledWith(MP.els[0], { dados: { vida: 0 } })
  })

  it('a cópia nasce ao lado e sem o deslocamento gasto', () => {
    duplica(token())
    const [[corpo]] = api.cria.mock.calls as unknown as [[{ dados: Record<string, unknown> }]]
    expect(corpo.dados.x).toBe(150)
    expect(corpo.dados).not.toHaveProperty('usado')
  })
})
