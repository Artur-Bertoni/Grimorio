import type { Paisagem } from '@/immersion/soundscape'

const sangue: Paisagem = (p) => {
  p.zumbido({
    freqs: [55, 55.7],
    vol: 0.06,
    tipo: 'sawtooth',
    corte: 180,
    onda: { taxa: 0.05, prof: 0.08, alvo: 'freq' },
  })
  p.ruido({ cor: 'marrom', vol: 0.07, filtro: 'lowpass', freq: 120, onda: { taxa: 0.05, prof: 0.5 } })
  p.vez({
    cada: [1.4, 1.5],
    vol: 0.18,
    faz(s) {
      s.nota(62, 0, 0.14, 0.5, 'sine', 45)
      s.nota(58, 0.22, 0.16, 0.35, 'sine', 42)
    },
  })
  p.vez({
    cada: [6, 14],
    vol: 0.14,
    faz(s, k) {
      s.nota(1400 + k * 500, 0, 0.08, 0.4, 'sine', 600)
    },
  })
  p.vez({
    cada: [20, 40],
    vol: 0.16,
    faz(s) {
      s.nota(98, 0, 4, 0.4, 'sine')
      s.nota(196, 0, 3, 0.15, 'sine')
    },
  })
}

export default sangue
