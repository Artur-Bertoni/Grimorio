import type { Paisagem } from '@/immersion/soundscape'

const taverna: Paisagem = (p) => {
  p.ruido({ cor: 'rosa', vol: 0.12, filtro: 'bandpass', freq: 550, q: 0.8, onda: { taxa: 0.15, prof: 0.4 } })
  p.ruido({ cor: 'rosa', vol: 0.07, filtro: 'bandpass', freq: 300, q: 1, onda: { taxa: 0.09, prof: 0.5 } })
  p.ruido({ cor: 'marrom', vol: 0.06, filtro: 'lowpass', freq: 160 })
  p.vez({
    cada: [0.15, 0.9],
    vol: 0.14,
    faz(s, k) {
      s.chiado(0, 0.012 + k * 0.02, 0.5 + k * 0.5, 2000 + k * 3000, 'highpass')
    },
  })
  p.vez({
    cada: [4, 11],
    vol: 0.16,
    faz(s, k) {
      s.nota(2100 + k * 600, 0, 0.25, 0.4, 'sine')
      s.nota(3150 + k * 800, 0.01, 0.18, 0.2, 'sine')
    },
  })
  p.vez({
    cada: [12, 26],
    vol: 0.1,
    faz(s) {
      s.nota(180, 0, 0.5, 0.4, 'triangle', 140)
    },
  })
}

export default taverna
