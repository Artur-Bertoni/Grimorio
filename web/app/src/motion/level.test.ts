import { beforeEach, describe, expect, it, vi } from 'vitest'

const guardado = new Map<string, string>()

vi.stubGlobal('document', { documentElement: { dataset: {} } })
vi.mock('@/shared/state/store', async (original) => ({
  ...(await original<typeof import('@/shared/state/store')>()),
  lerLocal: (k: string) => guardado.get(k) ?? '',
  gravarLocal: (k: string, v: string) => (v ? guardado.set(k, v) : guardado.delete(k)),
}))

const { escolherIntensidade, intensidadeAgora, limitaIntensidade } = await import('./level')

describe('nivel de imersao', () => {
  beforeEach(() => {
    guardado.clear()
    limitaIntensidade(null)
  })

  it('o teto do monitor de quadros segura o nivel', () => {
    escolherIntensidade('epico')
    limitaIntensidade('equilibrado')
    expect(intensidadeAgora()).toBe('equilibrado')
  })

  it('a escolha da pessoa depois do teto vale', () => {
    limitaIntensidade('equilibrado')
    escolherIntensidade('epico')
    expect(intensidadeAgora()).toBe('epico')
  })
})
