import type { Paisagem } from '@/immersion/soundscape'

const aco: Paisagem = (p) => {
  p.zumbido({ freqs: [48, 96.5], vol: 0.05, tipo: 'triangle', corte: 300 })
  p.ruido({ cor: 'marrom', vol: 0.07, filtro: 'lowpass', freq: 400 })
  p.ruido({ cor: 'rosa', vol: 0.012, filtro: 'bandpass', freq: 2500, q: 2 })
  p.vez({
    cada: [8, 18],
    vol: 0.08,
    faz(s) {
      s.nota(1320, 0, 0.9, 0.4, 'sine')
    },
  })
  p.vez({
    cada: [10, 25],
    vol: 0.1,
    faz(s, k) {
      s.nota(220 + k * 80, 0, 1.2, 0.4, 'triangle')
      s.nota(587 + k * 100, 0, 0.8, 0.2, 'sine')
    },
  })
}

export default aco
