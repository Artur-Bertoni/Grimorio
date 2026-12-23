import type { Paisagem } from '@/immersion/soundscape'

const pergaminho: Paisagem = (p) => {
  p.ruido({ cor: 'marrom', vol: 0.08, filtro: 'lowpass', freq: 220 })
  p.zumbido({ freqs: [130.8, 196], vol: 0.02, onda: { taxa: 0.08, prof: 0.4 } })
  p.vez({
    cada: [3, 8],
    vol: 0.18,
    faz(s, k) {
      const n = 3 + Math.floor(k * 4)
      for (let i = 0; i < n; i++) s.chiado(i * p.sorte(0.07, 0.12), 0.06, 0.4, 3600, 'highpass')
    },
  })
  p.vez({
    cada: [12, 26],
    vol: 0.2,
    faz(s) {
      s.chiado(0, 0.3, 0.5, 2400, 'highpass')
      s.chiado(0.05, 0.2, 0.3, 900, 'bandpass')
    },
  })
  p.vez({
    cada: [28, 55],
    vol: 0.16,
    faz(s) {
      s.nota(523, 0, 3, 0.4, 'sine')
      s.nota(1046, 0, 2, 0.15, 'sine')
    },
  })
}

export default pergaminho
