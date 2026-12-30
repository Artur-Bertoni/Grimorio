import type { Paisagem } from '@/immersion/soundscape'

const noiteDeOutubro: Paisagem = (p) => {
  p.zumbido({ freqs: [65.4, 92.5, 130.8], vol: 0.045, tipo: 'sine', corte: 380, onda: { taxa: 0.05, prof: 0.6 } })
  p.ruido({ cor: 'marrom', vol: 0.15, filtro: 'bandpass', freq: 380, q: 0.7, onda: { taxa: 0.11, prof: 0.7 } })
  p.ruido({ cor: 'rosa', vol: 0.012, filtro: 'bandpass', freq: 4300, q: 5, onda: { taxa: 7.5, prof: 0.9 } })
  p.vez({
    cada: [12, 28],
    vol: 0.07,
    faz(s, k) {
      const f = 340 + k * 60
      s.nota(f, 0, 0.42, 0.4, 'sine', f * 0.94)
      s.nota(f, 0.62, 0.16, 0.3, 'sine')
      s.nota(f, 0.84, 0.7, 0.4, 'sine', f * 0.88)
    },
  })
  p.vez({
    cada: [8, 19],
    vol: 0.05,
    faz(s, k) {
      for (let i = 0; i < 7; i++) s.chiado(i * 0.07, 0.035, 0.4 * (1 - i / 9), 1700 + k * 900, 'bandpass', 3)
    },
  })
  p.vez({
    cada: [20, 44],
    vol: 0.05,
    faz(s, k) {
      s.nota(130.8 + k * 20, 0, 3.4, 0.25, 'triangle', 123)
      s.nota(185 + k * 28, 0.5, 2.8, 0.16, 'triangle', 196)
      s.chiado(0.2, 2.2, 0.25, 640, 'bandpass', 7)
    },
  })
}

export default noiteDeOutubro
