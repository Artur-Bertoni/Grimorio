import { describe, expect, it, vi } from 'vitest'
import { gera, MOLDES } from './map-templates'
import type { Planta } from './templates/plan'

vi.mock('@/shared/state/state', () => ({
  vocabAgora: () => ({ V: (k: string) => k, Vm: (k: string) => k, vmin: (k: string) => k }),
}))

function retrato(p: Planta): string {
  return JSON.stringify(p, (k, v: unknown) => {
    if (k === 'r') return undefined
    return v instanceof Map ? [...v] : v
  })
}

describe('moldes de mapa', () => {
  it('há moldes com id único', () => {
    const ids = MOLDES.map((m) => m.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(MOLDES.map((m) => [m.id, m] as const))('%s sai igual com a mesma semente', (_, m) => {
    const a = gera(m, 4242)
    const b = gera(m, 4242)
    expect(a.cols).toBeGreaterThan(0)
    expect(a.rows).toBeGreaterThan(0)
    expect(a.semente).toBe(4242)
    expect(retrato(a)).toBe(retrato(b))
  })

  it('outra semente muda a planta', () => {
    const mudaram = MOLDES.filter((m) => retrato(gera(m, 1)) !== retrato(gera(m, 2)))
    expect(mudaram.length).toBeGreaterThan(MOLDES.length / 2)
  })
})
