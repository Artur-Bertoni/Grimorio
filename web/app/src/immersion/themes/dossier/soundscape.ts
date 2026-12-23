import type { Paisagem } from '@/immersion/soundscape'

const dossie: Paisagem = (p) => {
  p.zumbido({ freqs: [60, 120], vol: 0.015 })
  p.ruido({ cor: 'rosa', vol: 0.04, filtro: 'lowpass', freq: 400 })
  let tique = false
  p.vez({
    cada: [1, 1],
    vol: 0.05,
    faz(s) {
      tique = !tique
      s.nota(tique ? 2400 : 2000, 0, 0.015, 0.4, 'square')
    },
  })
  p.vez({
    cada: [6, 16],
    vol: 0.14,
    faz(s, k) {
      const n = 5 + Math.floor(k * 9)
      let t = 0
      for (let i = 0; i < n; i++) {
        s.chiado(t, 0.015, 0.5, 2500, 'bandpass', 2)
        t += p.sorte(0.07, 0.14)
      }
      if (k > 0.6) s.nota(1760, t + 0.1, 0.8, 0.3, 'sine')
    },
  })
  p.vez({
    cada: [18, 35],
    vol: 0.12,
    faz(s) {
      s.chiado(0, 0.25, 0.3, 2000, 'highpass')
    },
  })
}

export default dossie
