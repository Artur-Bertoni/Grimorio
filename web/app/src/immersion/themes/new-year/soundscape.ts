import type { Paisagem } from '@/immersion/soundscape'

const noiteDaVirada: Paisagem = (p) => {
  p.zumbido({ freqs: [87.3, 130.8, 174.6, 220], vol: 0.035, tipo: 'sine', corte: 560, onda: { taxa: 0.05, prof: 0.5 } })
  p.ruido({ cor: 'rosa', vol: 0.05, filtro: 'bandpass', freq: 520, q: 0.6, onda: { taxa: 0.13, prof: 0.4 } })
  p.vez({
    cada: [6, 15],
    vol: 0.08,
    faz(s, k) {
      s.chiado(0, 0.5, 0.12, 1800 + k * 900, 'bandpass', 8)
      s.chiado(0.62, 0.5, 0.7, 170 + k * 60, 'lowpass')
      s.nota(62, 0.62, 0.5, 0.5, 'sine', 40)
      for (let i = 0; i < 9; i++)
        s.chiado(0.95 + i * 0.075 + k * 0.03 * i, 0.03, 0.16 * (1 - i / 11), 3600 + i * 260, 'bandpass', 3)
    },
  })
  p.vez({
    cada: [10, 24],
    vol: 0.05,
    faz(s, k) {
      const f = 1560 + k * 500
      s.nota(f, 0, 1.1, 0.24, 'sine')
      s.nota(f * 1.5, 0.02, 0.8, 0.12, 'sine')
      s.nota(f * 2.76, 0, 0.3, 0.06, 'sine')
    },
  })
  p.vez({
    cada: [24, 52],
    vol: 0.05,
    faz(s) {
      s.acorde([174.6, 220, 261.6, 329.6], 0, 3.6, 0.18, 'sine', 0.5)
      s.acorde([196, 246.9, 293.7, 349.2], 2.6, 3.8, 0.16, 'sine', 0.5)
    },
  })
}

export default noiteDaVirada
