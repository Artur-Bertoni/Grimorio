import type { Paisagem } from '@/immersion/soundscape'

const alien: Paisagem = (p) => {
  p.ruido({
    cor: 'marrom',
    vol: 0.1,
    filtro: 'bandpass',
    freq: 420,
    q: 1.6,
    onda: { taxa: 0.11, prof: 0.55, alvo: 'freq' },
  })
  p.ruido({ cor: 'rosa', vol: 0.035, filtro: 'highpass', freq: 2600, onda: { taxa: 0.04, prof: 0.5 } })
  p.zumbido({ freqs: [55, 82.4, 110.6], vol: 0.03, onda: { taxa: 0.07, prof: 0.45 } })
  p.vez({
    cada: [5, 12],
    vol: 0.08,
    faz(s) {
      s.nota(62, 0, 0.32, 0.6, 'sine', 48)
      s.nota(58, 0.36, 0.42, 0.45, 'sine', 44)
    },
  })
  p.vez({
    cada: [3, 8],
    vol: 0.1,
    faz(s, k) {
      const n = 2 + Math.floor(k * 4)
      for (let i = 0; i < n; i++) {
        const de = p.sorte(500, 1100)
        s.nota(de, i * p.sorte(0.06, 0.14), 0.09, 0.35, 'sine', de * p.sorte(1.6, 2.6))
      }
    },
  })
  p.vez({
    cada: [20, 45],
    vol: 0.09,
    faz(s) {
      s.nota(330, 0, 2.2, 0.35, 'triangle', 247)
      s.nota(494, 0.4, 1.8, 0.22, 'sine', 370)
      s.chiado(0, 1.6, 0.18, 1800, 'bandpass', 5)
    },
  })
}

export default alien
