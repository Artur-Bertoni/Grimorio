import type { Paisagem } from '@/immersion/soundscape'

const ARPEJO = [880, 1046, 1318, 1568]

const neon: Paisagem = (p) => {
  p.zumbido({ freqs: [60], vol: 0.02, tipo: 'square', corte: 200, onda: { taxa: 0.3, prof: 0.3 } })
  p.ruido({ cor: 'rosa', vol: 0.06, filtro: 'lowpass', freq: 500, onda: { taxa: 0.03, prof: 0.3 } })
  p.zumbido({ freqs: [220, 261.6, 329.6], vol: 0.014, onda: { taxa: 0.1, prof: 0.4 } })
  p.vez({
    cada: [6, 14],
    vol: 0.06,
    faz(s, k) {
      const n = 3 + Math.floor(k * 2)
      for (let i = 0; i < n; i++) s.nota(ARPEJO[i % ARPEJO.length] ?? 880, i * 0.11, 0.1, 0.4, 'square')
    },
  })
}

export default neon
