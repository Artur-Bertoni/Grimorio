import type { Paisagem } from '@/immersion/soundscape'

const mar: Paisagem = (p) => {
  p.ruido({ cor: 'marrom', vol: 0.3, filtro: 'lowpass', freq: 420, onda: { taxa: 0.09, prof: 0.65 } })
  p.ruido({ cor: 'rosa', vol: 0.05, filtro: 'bandpass', freq: 1500, q: 0.8, onda: { taxa: 0.13, prof: 0.8 } })
  p.ruido({ cor: 'rosa', vol: 0.03, filtro: 'highpass', freq: 3200, onda: { taxa: 0.07, prof: 0.7 } })
  p.vez({
    cada: [6, 14],
    vol: 0.12,
    faz(s, k) {
      const f = 150 + k * 60
      s.nota(f, 0, 0.5, 0.3, 'sawtooth', f * 1.25)
      s.chiado(0, 0.45, 0.35, 700 + k * 300, 'bandpass', 9)
    },
  })
  p.vez({
    cada: [18, 40],
    vol: 0.05,
    faz(s, k) {
      const f = 1500 + k * 300
      for (let i = 0; i < 3; i++) s.nota(f, i * 0.32, 0.22, 0.35, 'triangle', f * 0.72)
    },
  })
  p.vez({
    cada: [24, 48],
    vol: 0.09,
    faz(s) {
      s.nota(622, 0, 2.4, 0.4, 'sine')
      s.nota(1571, 0, 1.2, 0.14, 'sine')
      s.nota(622, 0.55, 2.2, 0.3, 'sine')
    },
  })
}

export default mar
