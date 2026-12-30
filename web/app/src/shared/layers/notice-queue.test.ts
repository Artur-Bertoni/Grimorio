import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lojaTour } from '@/tour/state'
import { lojaFilaDeAvisos, mostraQuandoLivre, respondeNaEntrada, soltaAVez } from './notice-queue'

let conta = 100

function novaConta(): number {
  conta += 1
  lojaFilaDeAvisos.set({ naTela: null })
  return conta
}

beforeEach(() => {
  vi.useFakeTimers()
  lojaTour.set({ aberto: '', atual: null })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('fila dos avisos da entrada', () => {
  it('mostra só o mais importante e deixa os outros para a próxima entrada', () => {
    const uid = novaConta()
    const vistos: string[] = []
    respondeNaEntrada(uid, 'novidades', () => vistos.push('novidades'))
    respondeNaEntrada(uid, 'instalar', () => vistos.push('instalar'))
    expect(vistos).toEqual([])
    respondeNaEntrada(uid, 'pedidos', () => vistos.push('pedidos'))
    expect(vistos).toEqual(['pedidos'])
    respondeNaEntrada(uid, 'conquistas', () => vistos.push('conquistas'))
    soltaAVez('pedidos')
    vi.advanceTimersByTime(10000)
    expect(vistos).toEqual(['pedidos'])
  })

  it('não espera os menos importantes quando o primeiro da ordem já tem aviso', () => {
    const uid = novaConta()
    const vistos: string[] = []
    respondeNaEntrada(uid, 'pedidos', null)
    respondeNaEntrada(uid, 'agenda', null)
    respondeNaEntrada(uid, 'novidades', () => vistos.push('novidades'))
    expect(vistos).toEqual(['novidades'])
    expect(lojaFilaDeAvisos.get().naTela).toBe('novidades')
  })

  it('decide pelo prazo quando alguém não responde', () => {
    const uid = novaConta()
    const vistos: string[] = []
    respondeNaEntrada(uid, 'instalar', () => vistos.push('instalar'))
    vi.advanceTimersByTime(5000)
    expect(vistos).toEqual([])
    vi.advanceTimersByTime(2000)
    expect(vistos).toEqual(['instalar'])
  })

  it('o que chega tarde aparece se ninguém usou a vez', () => {
    const uid = novaConta()
    const vistos: string[] = []
    for (const k of ['pedidos', 'agenda', 'novidades', 'instalar', 'conquistas'] as const)
      respondeNaEntrada(uid, k, null)
    respondeNaEntrada(uid, 'conquistas', () => vistos.push('conquistas'))
    expect(vistos).toEqual(['conquistas'])
  })

  it('espera o guia fechar', () => {
    const uid = novaConta()
    const vistos: string[] = []
    lojaTour.set({ aberto: 'inicio-m' })
    respondeNaEntrada(uid, 'pedidos', () => vistos.push('pedidos'))
    expect(vistos).toEqual([])
    lojaTour.set({ aberto: '' })
    expect(vistos).toEqual(['pedidos'])
  })

  it('o pedido que chega durante o uso espera o aviso da tela fechar', () => {
    const uid = novaConta()
    const vistos: string[] = []
    respondeNaEntrada(uid, 'pedidos', null)
    respondeNaEntrada(uid, 'agenda', null)
    respondeNaEntrada(uid, 'novidades', () => vistos.push('novidades'))
    mostraQuandoLivre(uid, 'pedidos', () => vistos.push('pedido ao vivo'))
    expect(vistos).toEqual(['novidades'])
    soltaAVez('novidades')
    expect(vistos).toEqual(['novidades', 'pedido ao vivo'])
    mostraQuandoLivre(uid, 'pedidos', () => vistos.push('outro pedido'))
    expect(vistos).toEqual(['novidades', 'pedido ao vivo', 'outro pedido'])
  })
})
