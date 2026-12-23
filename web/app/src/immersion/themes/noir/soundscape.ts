import type { Paisagem } from '@/immersion/soundscape'

const noir: Paisagem = (p) => {
  p.ruido({ cor: 'branco', vol: 0.06, filtro: 'highpass', freq: 1200 })
  p.ruido({ cor: 'rosa', vol: 0.08, filtro: 'lowpass', freq: 600, onda: { taxa: 0.04, prof: 0.3 } })
  p.vez({
    cada: [0.08, 0.4],
    vol: 0.06,
    faz(s, k) {
      s.nota(1800 + k * 2500, 0, 0.02, 0.4, 'sine', 900)
    },
  })
  p.vez({
    cada: [25, 55],
    vol: 0.2,
    faz(s) {
      s.chiado(0, 2.8, 0.7, 90, 'lowpass')
      s.chiado(0.3, 2, 0.4, 160, 'lowpass')
    },
  })
}

export default noir
