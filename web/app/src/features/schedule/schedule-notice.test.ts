import { describe, expect, it } from 'vitest'
import { avisoDaAgenda, chaveDoAviso, type Proximo } from './schedule-notice'

const AGORA = Date.UTC(2027, 0, 1, 12)
const HORA = 3_600_000

const p = (id: number, horas: number, o: Partial<Proximo> = {}): Proximo => ({
  id,
  campanhaId: 1,
  campanha: 'A Cripta',
  titulo: 'Sessão ' + id,
  quando: new Date(AGORA + horas * HORA).toISOString(),
  minha: '',
  mestre: false,
  ...o,
})

describe('aviso da agenda', () => {
  it('data nova sem resposta avisa o jogador uma vez, e de novo quando chega perto', () => {
    const longe = p(1, 200)
    expect(avisoDaAgenda([longe], [], AGORA)).toBe(longe)
    const visto = [chaveDoAviso(longe, AGORA)]
    expect(avisoDaAgenda([longe], visto, AGORA)).toBeNull()
    expect(avisoDaAgenda([longe], visto, AGORA + 170 * HORA)).toBe(longe)
  })
  it('quem mestra ou ja respondeu so e avisado perto', () => {
    expect(avisoDaAgenda([p(1, 200, { mestre: true }), p(2, 200, { minha: 'vou' })], [], AGORA)).toBeNull()
    expect(avisoDaAgenda([p(1, 20, { mestre: true })], [], AGORA)?.id).toBe(1)
  })
  it('quem nao vai fica em paz, e remarcar avisa de novo', () => {
    expect(avisoDaAgenda([p(1, 5, { minha: 'nao' })], [], AGORA)).toBeNull()
    const antes = chaveDoAviso(p(1, 20), AGORA)
    expect(avisoDaAgenda([p(1, 30)], [antes], AGORA)?.id).toBe(1)
  })
})
