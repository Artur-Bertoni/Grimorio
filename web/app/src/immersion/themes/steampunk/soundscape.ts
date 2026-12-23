import type { Paisagem } from '@/immersion/soundscape'

const vapor: Paisagem = (p) => {
  p.zumbido({ freqs: [55, 110], vol: 0.035, tipo: 'triangle', corte: 260 })
  p.ruido({ cor: 'marrom', vol: 0.08, filtro: 'lowpass', freq: 260, onda: { taxa: 0.5, prof: 0.25 } })
  p.ruido({ cor: 'rosa', vol: 0.02, filtro: 'highpass', freq: 3000, onda: { taxa: 0.08, prof: 0.6 } })
  p.vez({
    cada: [0.9, 1.1],
    vol: 0.08,
    faz(s, k) {
      s.chiado(0, 0.012, 0.5, 2400 + k * 600, 'bandpass', 5)
    },
  })
  p.vez({
    cada: [9, 20],
    vol: 0.1,
    faz(s) {
      s.chiado(0, 1.2, 0.5, 3200, 'highpass')
      s.chiado(0, 0.9, 0.3, 1500, 'bandpass', 1.5)
    },
  })
  p.vez({
    cada: [25, 50],
    vol: 0.06,
    faz(s, k) {
      const f = 587 + k * 200
      s.nota(f, 0, 1.1, 0.35, 'sine')
      s.nota(f * 1.26, 0, 1.1, 0.25, 'sine')
    },
  })
}

export default vapor
