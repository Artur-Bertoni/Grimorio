import type { Paisagem } from '@/immersion/soundscape'

const servidor: Paisagem = (p) => {
  p.zumbido({ freqs: [60, 120, 180.6], vol: 0.045, tipo: 'triangle', corte: 480, onda: { taxa: 0.06, prof: 0.3 } })
  p.ruido({ cor: 'marrom', vol: 0.14, filtro: 'lowpass', freq: 620 })
  p.ruido({ cor: 'rosa', vol: 0.02, filtro: 'bandpass', freq: 4200, q: 6, onda: { taxa: 0.05, prof: 0.5 } })
  p.vez({
    cada: [3, 9],
    vol: 0.06,
    faz(s, k) {
      const n = 3 + Math.floor(k * 7)
      for (let i = 0; i < n; i++) s.chiado(i * (0.07 + k * 0.05), 0.025, 0.5, 2400 + ((i * 613) % 1800), 'bandpass', 3)
    },
  })
  p.vez({
    cada: [11, 26],
    vol: 0.03,
    faz(s, k) {
      const n = 4 + Math.floor(k * 5)
      for (let i = 0; i < n; i++) s.nota(660 * ([1, 1.5, 2, 1.25][(i * 3) % 4] ?? 1), i * 0.075, 0.05, 0.5, 'square')
    },
  })
}

export default servidor
