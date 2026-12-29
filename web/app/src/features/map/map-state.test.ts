import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Elemento, Mapa } from './map-geometry'
import {
  MP,
  alternaSel,
  camadaDe,
  ehSel,
  levaCameras,
  marcaAtivo,
  movivel,
  ordenados,
  podaSel,
  rotaDoMapa,
  selecao,
  selecionados,
  selecionaIds,
  tiraLevaGuardada,
} from './map-state'

const app = vi.hoisted(() => ({ papel: 'MESTRE' as 'MESTRE' | 'JOGADOR', cid: 9 }))

vi.mock('@/shared/state/state', () => ({
  lojaApp: { get: () => app },
  vocabAgora: () => ({ V: (k: string) => k, Vm: (k: string) => k, vmin: (k: string) => k }),
}))
vi.mock('@/shared/layers/layers', () => ({ aviso: vi.fn() }))
vi.mock('@/motion/level', () => ({ nivelAgora: () => 'desligado' }))

function token(id: number, camada?: string, mais: Partial<Elemento> = {}): Elemento {
  return { id, tipo: 'TOKEN', camada, dados: { x: 0, y: 0 }, ...mais }
}

function mapa(id: number, mais: Partial<Mapa> = {}): Mapa {
  return { id, nome: 'm' + id, largura: 100, altura: 100, ativo: false, ...mais } as Mapa
}

beforeEach(() => {
  app.papel = 'MESTRE'
  MP.cid = null
  MP.els = [token(1, 'npcs'), token(2, 'cenario'), token(3, 'inventada')]
  MP.lista = []
  MP.mapa = null
  MP.ocultas = {}
  selecionaIds([])
})

describe('seleção', () => {
  it('um ou vários', () => {
    selecionaIds([2])
    expect(selecao()).toEqual([2])
    expect(MP.multi).toEqual([])
    selecionaIds([1, '2'])
    expect(selecao()).toEqual([1, 2])
    expect(ehSel(2)).toBe(true)
    expect(ehSel(3)).toBe(false)
  })

  it('alterna e solta o que saiu do mapa', () => {
    selecionaIds([1, 2])
    alternaSel(1)
    expect(selecao()).toEqual([2])
    alternaSel(3)
    expect(selecao()).toEqual([2, 3])
    MP.els = MP.els.filter((e) => e.id !== 3)
    podaSel()
    expect(selecao()).toEqual([2])
    expect(selecionados().map((e) => e.id)).toEqual([2])
  })
})

describe('camadas', () => {
  it('camada desconhecida vale como personagens', () => {
    expect(camadaDe(token(5, 'inventada'))).toBe('personagens')
    expect(camadaDe(token(5))).toBe('personagens')
  })

  it('desenha na ordem das camadas e pula a escondida', () => {
    expect(ordenados().map((e) => e.id)).toEqual([2, 3, 1])
    MP.ocultas = { cenario: true }
    expect(ordenados().map((e) => e.id)).toEqual([3, 1])
  })

  it('camada trancada prende o mestre e o jogador', () => {
    MP.mapa = mapa(1, { regras: { trancadas: ['cenario'] } })
    expect(movivel(token(2, 'cenario'))).toBe(false)
    expect(movivel(token(1, 'npcs'))).toBe(true)
    app.papel = 'JOGADOR'
    expect(movivel(token(1, 'npcs'))).toBe(false)
    expect(movivel(token(1, 'npcs', { podeMover: true }))).toBe(true)
    expect(movivel(token(2, 'cenario', { podeMover: true }))).toBe(false)
  })
})

describe('trancar tudo', () => {
  it('prende tudo menos personagens, NPCs e névoa', () => {
    MP.mapa = mapa(1, { regras: { trancaTudo: true } })
    const parede: Elemento = { id: 7, tipo: 'PAREDE', camada: 'cenario', dados: {} }
    expect(movivel(parede)).toBe(false)
    expect(movivel({ ...parede, tipo: 'DESENHO', camada: 'personagens' })).toBe(false)
    expect(movivel({ ...parede, tipo: 'FOG' })).toBe(true)
    expect(movivel(token(2, 'objetos'))).toBe(false)
    expect(movivel(token(1, 'npcs'))).toBe(true)
    expect(movivel(token(3, 'personagens'))).toBe(true)
    MP.mapa = mapa(1, { regras: { trancaTudo: false } })
    expect(movivel(parede)).toBe(true)
  })
})

describe('mapa ativo e endereço', () => {
  it('o mestre marca qual mapa está ativo sem recarregar', () => {
    MP.lista = [mapa(1, { ativo: true }), mapa(2)]
    MP.mapa = MP.lista[1] ?? null
    marcaAtivo(2)
    expect(MP.lista.map((m) => m.ativo)).toEqual([false, true])
    expect(MP.mapa?.ativo).toBe(true)
  })

  it('o endereço usa a campanha da conexão ou a aberta', () => {
    expect(rotaDoMapa('/eventos')).toBe('/api/c/9/mapas/eventos')
    MP.cid = 4
    expect(rotaDoMapa()).toBe('/api/c/4/mapas')
  })
})

describe('levar a visão', () => {
  it('guarda o levar para o mapa que ainda vai abrir, uma vez só', () => {
    MP.id = null
    levaCameras({ x: 1, y: 2, z: 2 }, 7)
    MP.id = 7
    expect(tiraLevaGuardada()).toEqual({ x: 1, y: 2, z: 2 })
    expect(tiraLevaGuardada()).toBeNull()
  })

  it('não vale em outro mapa nem depois de 15 s', () => {
    MP.id = 8
    levaCameras({ x: 1, y: 2, z: 2 }, 7)
    expect(tiraLevaGuardada()).toBeNull()
    vi.useFakeTimers()
    MP.id = 7
    levaCameras({ x: 1, y: 2, z: 2 }, 7)
    vi.advanceTimersByTime(16000)
    expect(tiraLevaGuardada()).toBeNull()
    vi.useRealTimers()
  })
})
