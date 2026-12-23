import type { Paisagem } from '@/immersion/soundscape'

const abismo: Paisagem = (p) => {
  p.ruido({ cor: 'marrom', vol: 0.14, filtro: 'lowpass', freq: 300, onda: { taxa: 0.06, prof: 0.4, alvo: 'freq' } })
  p.zumbido({ freqs: [41, 61.5], vol: 0.04, onda: { taxa: 0.08, prof: 0.5 } })
  p.vez({
    cada: [2, 6],
    vol: 0.16,
    faz(s, k) {
      const n = 2 + Math.floor(k * 5)
      for (let i = 0; i < n; i++) {
        const de = p.sorte(320, 700)
        s.nota(de, i * p.sorte(0.05, 0.11), 0.07, 0.4, 'sine', de * 2.4)
      }
    },
  })
  p.vez({
    cada: [18, 40],
    vol: 0.12,
    faz(s) {
      s.nota(180, 0, 2.4, 0.4, 'sine', 120)
      s.nota(150, 1.2, 2.2, 0.3, 'sine', 210)
    },
  })
}

export default abismo
