import type { Paisagem } from '@/immersion/soundscape'

const PENTATONICA = [1047, 1175, 1319, 1568, 1760]

const veu: Paisagem = (p) => {
  p.zumbido({ freqs: [440, 442.5, 659], vol: 0.02, onda: { taxa: 0.2, prof: 0.5 } })
  p.ruido({
    cor: 'rosa',
    vol: 0.05,
    filtro: 'bandpass',
    freq: 1800,
    q: 4,
    onda: { taxa: 0.1, prof: 0.5, alvo: 'freq' },
  })
  p.vez({
    cada: [5, 12],
    vol: 0.12,
    faz(s, k) {
      const n = 2 + Math.floor(k * 3)
      for (let i = 0; i < n; i++)
        s.nota(PENTATONICA[Math.floor(p.sorte(0, PENTATONICA.length))] ?? 1319, i * 0.25, 2.2, 0.4, 'sine')
    },
  })
  p.vez({
    cada: [15, 35],
    vol: 0.12,
    faz(s) {
      s.chiado(0, 1.2, 0.4, 3000, 'bandpass', 6)
    },
  })
}

export default veu
