import type { Paisagem } from '@/immersion/soundscape'

const dragao: Paisagem = (p) => {
  p.ruido({ cor: 'marrom', vol: 0.12, filtro: 'lowpass', freq: 140, onda: { taxa: 0.14, prof: 0.55 } })
  p.ruido({ cor: 'rosa', vol: 0.05, filtro: 'bandpass', freq: 700, q: 0.8, onda: { taxa: 0.3, prof: 0.4 } })
  p.vez({
    cada: [0.2, 1.1],
    vol: 0.12,
    faz(s, k) {
      s.chiado(0, 0.01 + k * 0.02, 0.5 + k * 0.5, 2400 + k * 2400, 'highpass')
    },
  })
  p.vez({
    cada: [14, 30],
    vol: 0.12,
    faz(s) {
      s.chiado(0, 2.2, 0.5, 320, 'lowpass')
      s.nota(62, 0.2, 2, 0.35, 'sine', 46)
    },
  })
  p.vez({
    cada: [20, 42],
    vol: 0.08,
    faz(s, k) {
      for (let i = 0; i < 3; i++) s.nota(2500 + k * 700 + i * 180, i * 0.09, 0.08, 0.3, 'sine')
    },
  })
}

export default dragao
