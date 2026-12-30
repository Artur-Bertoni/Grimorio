import type { Paisagem } from '@/immersion/soundscape'

const manhaNoCampo: Paisagem = (p) => {
  p.zumbido({ freqs: [146.8, 220, 293.7], vol: 0.028, tipo: 'sine', corte: 800, onda: { taxa: 0.06, prof: 0.5 } })
  p.ruido({ cor: 'rosa', vol: 0.05, filtro: 'bandpass', freq: 900, q: 0.5, onda: { taxa: 0.1, prof: 0.6 } })
  p.vez({
    cada: [3, 9],
    vol: 0.05,
    faz(s, k) {
      const f = 2300 + k * 1500
      const n = 2 + Math.floor(k * 4)
      for (let i = 0; i < n; i++) s.nota(f + (i % 2) * 260, i * 0.12, 0.08, 0.3, 'sine', f * (i % 2 ? 0.86 : 1.18))
    },
  })
  p.vez({
    cada: [11, 24],
    vol: 0.04,
    faz(s, k) {
      for (let i = 0; i < 14; i++)
        s.nota(196 + (i % 3) * 7, i * 0.1, 0.12, 0.2 * Math.sin((i / 13) * Math.PI), 'sawtooth', 200 + k * 10)
    },
  })
  p.vez({
    cada: [12, 28],
    vol: 0.05,
    faz(s, k) {
      const escala = [587.3, 659.3, 740, 880, 987.8]
      for (let i = 0; i < 5; i++) s.nota(escala[(Math.floor(k * 5) + i * 2) % 5] ?? 587, i * 0.26, 0.9, 0.2, 'triangle')
    },
  })
}

export default manhaNoCampo
