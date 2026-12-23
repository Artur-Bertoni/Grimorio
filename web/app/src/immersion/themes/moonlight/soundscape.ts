import type { Paisagem } from '@/immersion/soundscape'

const luar: Paisagem = (p) => {
  p.ruido({ cor: 'rosa', vol: 0.06, filtro: 'lowpass', freq: 700, onda: { taxa: 0.05, prof: 0.5 } })
  p.vez({
    cada: [0.6, 1.6],
    vol: 0.08,
    faz(s, k) {
      const f = 4400 + k * 300
      for (let i = 0; i < 3; i++) s.nota(f, i * 0.045, 0.03, 0.4, 'sine')
    },
  })
  p.vez({
    cada: [15, 35],
    vol: 0.14,
    faz(s) {
      s.nota(392, 0, 0.35, 0.4, 'sine', 370)
      s.nota(392, 0.55, 0.25, 0.3, 'sine', 360)
      s.nota(370, 0.85, 0.6, 0.35, 'sine', 330)
    },
  })
}

export default luar
