import type { Paisagem } from '@/immersion/soundscape'

const aco: Paisagem = (p) => {
  p.ruido({ cor: 'marrom', vol: 0.11, filtro: 'lowpass', freq: 320, onda: { taxa: 0.16, prof: 0.55 } })
  p.ruido({ cor: 'rosa', vol: 0.02, filtro: 'bandpass', freq: 900, q: 0.8, onda: { taxa: 0.16, prof: 0.6 } })
  p.zumbido({ freqs: [55, 82.4], vol: 0.03, tipo: 'triangle', corte: 220 })
  p.vez({
    cada: [0.15, 0.7],
    vol: 0.05,
    faz(s, k) {
      s.chiado(0, 0.012 + k * 0.02, 0.5, 1800 + k * 2600, 'bandpass', 3)
    },
  })
  p.vez({
    cada: [9, 20],
    vol: 0.09,
    faz(s, k) {
      const golpes = 3 + Math.round(k * 2)
      for (let i = 0; i < golpes; i++) {
        const t = i * 0.62
        const f = i % 2 ? 1.02 : 1
        s.chiado(t, 0.02, 0.45, 3200, 'bandpass', 3)
        s.nota(1180 * f, t, 0.9, 0.3, 'sine')
        s.nota(2790 * f, t, 0.5, 0.14, 'sine')
        s.nota(4430 * f, t, 0.25, 0.06, 'sine')
      }
    },
  })
  p.vez({
    cada: [26, 48],
    vol: 0.07,
    faz(s) {
      s.chiado(0, 1.8, 0.5, 4200, 'highpass')
      s.chiado(0.05, 1.2, 0.35, 1600, 'bandpass', 1.2)
    },
  })
}

export default aco
