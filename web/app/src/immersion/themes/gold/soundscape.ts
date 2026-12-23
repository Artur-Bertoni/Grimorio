import type { Paisagem } from '@/immersion/soundscape'

const ouro: Paisagem = (p) => {
  p.ruido({ cor: 'rosa', vol: 0.05, filtro: 'bandpass', freq: 900, q: 0.6, onda: { taxa: 0.05, prof: 0.4 } })
  p.zumbido({ freqs: [131, 196, 262], vol: 0.025, tipo: 'sine', corte: 900, onda: { taxa: 0.04, prof: 0.5 } })
  p.vez({
    cada: [3, 9],
    vol: 0.1,
    faz(s, k) {
      const f = 2600 + k * 900
      s.nota(f, 0, 0.09, 0.4, 'sine')
      s.nota(f * 1.5, 0.004, 0.06, 0.15, 'sine')
    },
  })
  p.vez({
    cada: [12, 26],
    vol: 0.08,
    faz(s, k) {
      const f = 784 + k * 400
      s.nota(f, 0, 1.4, 0.35, 'sine')
      s.nota(f * 2.76, 0, 0.6, 0.08, 'sine')
    },
  })
}

export default ouro
