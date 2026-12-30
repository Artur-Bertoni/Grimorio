import type { Paisagem } from '@/immersion/soundscape'

const catacumba: Paisagem = (p) => {
  p.zumbido({ freqs: [49, 73.6, 98.4], vol: 0.05, tipo: 'sine', corte: 320, onda: { taxa: 0.04, prof: 0.6 } })
  p.ruido({ cor: 'marrom', vol: 0.16, filtro: 'lowpass', freq: 300, onda: { taxa: 0.07, prof: 0.4 } })
  p.ruido({ cor: 'branco', vol: 0.012, filtro: 'bandpass', freq: 1900, q: 0.7, onda: { taxa: 5.3, prof: 0.6 } })
  p.vez({
    cada: [4, 11],
    vol: 0.08,
    faz(s, k) {
      const n = 2 + Math.floor(k * 5)
      for (let i = 0; i < n; i++) {
        const f = 900 + ((i * 277) % 700)
        s.nota(f, i * (0.08 + k * 0.07), 0.05, 0.35, 'triangle', f * 0.8)
        s.chiado(i * (0.08 + k * 0.07), 0.02, 0.4, 2300, 'bandpass', 4)
      }
    },
  })
  p.vez({
    cada: [9, 22],
    vol: 0.09,
    faz(s, k) {
      s.nota(1100 + k * 500, 0, 0.12, 0.35, 'sine', 700)
      s.nota(1100 + k * 500, 0.32, 0.12, 0.12, 'sine', 700)
      s.nota(1100 + k * 500, 0.6, 0.12, 0.05, 'sine', 700)
    },
  })
  p.vez({
    cada: [26, 55],
    vol: 0.07,
    faz(s, k) {
      s.chiado(0, 2.6, 0.5, 420 + k * 160, 'bandpass', 5)
    },
  })
}

export default catacumba
