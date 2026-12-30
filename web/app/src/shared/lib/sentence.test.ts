import { expect, it } from 'vitest'
import { comMaiuscula } from './sentence'

it('toda frase começa em maiúscula, sem mexer no resto', () => {
  expect(comMaiuscula('pedidos demais em pouco tempo; tente')).toBe('Pedidos demais em pouco tempo; tente')
  expect(comMaiuscula('é preciso um nome')).toBe('É preciso um nome')
  expect(comMaiuscula('3 imagens')).toBe('3 imagens')
  expect(comMaiuscula('')).toBe('')
})
