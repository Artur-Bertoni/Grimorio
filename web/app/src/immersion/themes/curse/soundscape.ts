import type { Paisagem } from '@/immersion/soundscape'

const maldicao: Paisagem = (p) => {
  p.zumbido({ freqs: [55, 58.3, 82.4], vol: 0.04, tipo: 'sine', corte: 400, onda: { taxa: 0.05, prof: 0.6 } })
  p.ruido({
    cor: 'rosa',
    vol: 0.04,
    filtro: 'bandpass',
    freq: 1800,
    q: 4,
    onda: { taxa: 0.11, prof: 0.7, alvo: 'freq' },
  })
  p.ruido({ cor: 'marrom', vol: 0.06, filtro: 'lowpass', freq: 220 })
  p.vez({
    cada: [5, 14],
    vol: 0.1,
    faz(s, k) {
      const f = 1800 + k * 1400
      s.chiado(0, 0.7, 0.4, f, 'bandpass', 6)
      s.chiado(0.25, 0.5, 0.3, f * 1.3, 'bandpass', 7)
    },
  })
  p.vez({
    cada: [16, 34],
    vol: 0.08,
    faz(s, k) {
      const f = 660 + k * 440
      s.nota(f, 0, 2, 0.35, 'sine')
      s.nota(f * 1.007, 0, 2, 0.3, 'sine')
    },
  })
}

export default maldicao
