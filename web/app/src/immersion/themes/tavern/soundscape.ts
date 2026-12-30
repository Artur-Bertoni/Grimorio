import type { Paisagem } from '@/immersion/soundscape'
import { brinde, danca, fala, palmas, riso } from './crowd'

const taverna: Paisagem = (p) => {
  /* ---------- A SALA E A LAREIRA ---------- */
  p.ruido({ cor: 'rosa', vol: 0.05, filtro: 'bandpass', freq: 480, q: 0.8, onda: { taxa: 0.15, prof: 0.4 } })
  p.ruido({ cor: 'marrom', vol: 0.06, filtro: 'lowpass', freq: 160 })
  p.vez({
    cada: [0.15, 0.9],
    vol: 0.11,
    faz(s, k) {
      s.chiado(0, 0.012 + k * 0.02, 0.5 + k * 0.5, 2000 + k * 3000, 'highpass')
    },
  })

  /* ---------- GENTE CONVERSANDO, RINDO E BRINDANDO ---------- */
  for (let i = 0; i < 4; i++) p.cena({ cada: [0.5, 2.6], faz: (e) => fala(e, 0.5) })
  p.cena({ cada: [11, 24], faz: (e, k) => riso(e, 0.3, 2 + Math.floor(k * 3)) })
  p.cena({ cada: [20, 40], faz: (e) => brinde(e, 0.17) })
  p.vez({
    cada: [5, 13],
    vol: 0.09,
    faz(s, k) {
      s.nota(2100 + k * 600, 0, 0.25, 0.4, 'sine')
      s.nota(3150 + k * 800, 0.01, 0.18, 0.2, 'sine')
    },
  })
  p.vez({
    cada: [12, 26],
    vol: 0.08,
    faz(s) {
      s.nota(180, 0, 0.5, 0.4, 'triangle', 140)
    },
  })

  /* ---------- O ALAUDE NO CANTO ---------- */
  p.cena({ cada: [6, 12], primeira: 1.5, faz: (e) => danca(e, 0.15) })
  p.cena({ cada: [46, 80], faz: (e) => palmas(e, 0.16) })
}

export default taverna
