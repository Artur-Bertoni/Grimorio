import type { Paisagem } from '@/immersion/soundscape'

const noitePolar: Paisagem = (p) => {
  p.zumbido({ freqs: [98, 146.8, 196], vol: 0.035, tipo: 'sine', corte: 620, onda: { taxa: 0.05, prof: 0.5 } })
  p.ruido({ cor: 'marrom', vol: 0.13, filtro: 'lowpass', freq: 420, onda: { taxa: 0.09, prof: 0.55 } })
  p.ruido({ cor: 'branco', vol: 0.009, filtro: 'highpass', freq: 5200, onda: { taxa: 0.16, prof: 0.6 } })
  p.vez({
    cada: [7, 16],
    vol: 0.06,
    faz(s, k) {
      const escala = [587, 659, 784, 880, 988, 1175]
      const de = Math.floor(k * 3)
      for (let i = 0; i < 4; i++) {
        const f = escala[(de + i * 2) % escala.length] ?? 587
        s.nota(f, i * 0.34, 1.3, 0.28, 'sine')
        s.nota(f * 4, i * 0.34, 0.35, 0.06, 'sine')
      }
    },
  })
  p.vez({
    cada: [16, 34],
    vol: 0.05,
    faz(s, k) {
      for (let i = 0; i < 9; i++) {
        const v = Math.sin((i / 8) * Math.PI) * 0.35
        s.chiado(i * 0.19, 0.05, v, 7200 + k * 900, 'bandpass', 6)
        s.nota(3100, i * 0.19, 0.07, v * 0.3, 'sine')
      }
    },
  })
  p.vez({
    cada: [20, 46],
    vol: 0.05,
    faz(s) {
      s.chiado(0, 0.7, 0.4, 900, 'bandpass', 1)
      s.nota(196, 0.4, 3.2, 0.3, 'sine')
      s.nota(392 * 1.19, 0.4, 2.2, 0.1, 'sine')
    },
  })
}

export default noitePolar
