import type { Paisagem } from '@/immersion/soundscape'

const floresta: Paisagem = (p) => {
  p.ruido({ cor: 'rosa', vol: 0.11, filtro: 'bandpass', freq: 900, q: 0.6, onda: { taxa: 0.07, prof: 0.6 } })
  p.ruido({ cor: 'marrom', vol: 0.07, filtro: 'lowpass', freq: 260 })
  p.vez({
    cada: [2.5, 7],
    vol: 0.32,
    faz(s, k) {
      const n = 2 + Math.floor(k * 4)
      const base = 2600 + k * 1400
      for (let i = 0; i < n; i++) s.nota(base + p.sorte(-200, 200), i * 0.13, 0.09, 0.5, 'sine', base + 900)
    },
  })
  p.vez({
    cada: [14, 30],
    vol: 0.22,
    faz(s) {
      s.nota(740, 0, 0.25, 0.4, 'sine', 700)
      s.nota(587, 0.32, 0.35, 0.4, 'sine', 560)
    },
  })
  p.vez({
    cada: [9, 22],
    vol: 0.3,
    faz(s) {
      s.chiado(0, 0.04, 0.6, 1800, 'bandpass', 3)
      s.chiado(0.06, 0.03, 0.4, 1400, 'bandpass', 3)
    },
  })
}

export default floresta
