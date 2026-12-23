import type { Som } from '@/motion/sounds'
import type { Receita } from '@/immersion/types'

const sons: Partial<Record<Som, Receita>> = {
  toque(s) {
    s.nota(1400, 0, 0.035, 0.14, 'square', 1100)
  },
  tique(s) {
    s.nota(2200, 0, 0.02, 0.1, 'square')
  },
  abre(s) {
    s.nota(330, 0, 0.12, 0.25, 'sawtooth', 990)
    s.chiado(0.02, 0.05, 0.3, 3500, 'bandpass', 6)
  },
  fecha(s) {
    s.nota(880, 0, 0.1, 0.22, 'sawtooth', 300)
    s.chiado(0, 0.04, 0.25, 2500, 'bandpass', 6)
  },
  dado(s) {
    for (let k = 0; k < 6; k++) s.nota(800 + ((k * 487) % 1500), k * 0.06, 0.03, 0.25, 'square')
    s.chiado(0, 0.36, 0.25, 4000, 'highpass')
  },
  cai(s) {
    s.nota(330, 0, 0.08, 0.4, 'square', 165)
    s.chiado(0, 0.05, 0.5, 900, 'lowpass')
  },
  max(s) {
    for (const [i, f] of [523, 784, 1047, 1568].entries()) s.nota(f, i * 0.06, 0.22, 0.5, 'square')
    s.nota(2093, 0.26, 0.45, 0.35, 'sawtooth')
    s.chiado(0, 0.05, 0.4, 4000, 'highpass')
  },
  min(s) {
    s.nota(440, 0, 0.35, 0.7, 'sawtooth', 110)
    s.chiado(0.05, 0.12, 0.6, 1200, 'bandpass', 4)
    s.chiado(0.2, 0.08, 0.5, 2400, 'bandpass', 4)
    s.nota(98, 0.18, 0.4, 0.6, 'square', 55)
  },
  combate(s) {
    s.nota(660, 0, 0.22, 0.45, 'square', 880)
    s.nota(660, 0.26, 0.22, 0.45, 'square', 880)
    s.nota(60, 0, 0.6, 0.5, 'sawtooth', 50)
    s.chiado(0, 0.15, 0.6, 180, 'lowpass')
    s.acorde([147, 220, 294], 0.5, 0.6, 0.45, 'sawtooth', 0.05)
  },
  vitoria(s) {
    s.acorde([392, 523, 659, 784], 0, 0.8, 0.6, 'square', 0.07)
  },
  mensagem(s) {
    s.nota(1200, 0, 0.05, 0.3, 'square')
    s.nota(1800, 0.06, 0.05, 0.3, 'square')
    s.nota(1500, 0.12, 0.12, 0.3, 'sine', 2000)
    s.chiado(0, 0.18, 0.2, 3000, 'bandpass', 3)
  },
  dano(s) {
    s.chiado(0, 0.14, 0.9, 700, 'bandpass', 2)
    s.nota(180, 0, 0.22, 0.7, 'sawtooth', 60)
    s.nota(60, 0.05, 0.25, 0.35, 'sawtooth')
  },
  cura(s) {
    s.acorde([523, 784, 1047], 0, 0.5, 0.5, 'sine', 0.05)
    s.nota(1568, 0.15, 0.4, 0.25, 'triangle')
  },
  nivel(s) {
    for (const [i, f] of [392, 523, 659, 784, 1047, 1319].entries()) s.nota(f, i * 0.07, 0.18, 0.45, 'square')
    s.acorde([523, 784, 1047], 0.45, 1, 0.5, 'sawtooth', 0)
  },
  queda(s) {
    s.nota(220, 0, 2.2, 0.5, 'sine', 110)
    s.nota(110, 0.2, 2, 0.35, 'triangle', 55)
    s.chiado(0, 0.5, 0.2, 600, 'lowpass')
  },
  descanso(s) {
    s.acorde([262, 392, 523], 0, 1.6, 0.3, 'sine', 0.2)
  },
  capitulo(s) {
    s.nota(55, 0, 1.4, 0.5, 'sawtooth', 110)
    s.acorde([220, 330, 440], 0.3, 1.2, 0.4, 'square', 0.12)
    s.chiado(0, 0.1, 0.3, 4000, 'highpass')
  },
  revela(s) {
    s.chiado(0, 0.3, 0.4, 2500, 'bandpass', 2)
    for (const [i, f] of [784, 1047, 1319].entries()) s.nota(f, 0.08 + i * 0.08, 0.3, 0.4, 'square')
  },
  vez(s) {
    s.nota(880, 0, 0.06, 0.35, 'square')
    s.nota(1320, 0.08, 0.12, 0.35, 'square')
  },
  ping(s) {
    s.nota(1760, 0, 0.1, 0.3, 'sine')
    s.nota(2640, 0.06, 0.18, 0.2, 'sine')
  },
  pedido(s) {
    s.nota(990, 0, 0.1, 0.4, 'square')
    s.nota(1320, 0.12, 0.18, 0.4, 'square')
  },
  porta(s) {
    s.chiado(0, 0.35, 0.6, 1200, 'bandpass', 1.5)
    s.nota(160, 0, 0.35, 0.3, 'sawtooth', 90)
  },
  solta(s) {
    s.nota(240, 0, 0.07, 0.35, 'square', 140)
    s.chiado(0, 0.04, 0.4, 700, 'lowpass')
  },
  pagina(s) {
    s.chiado(0, 0.14, 0.5, 3200, 'highpass')
    s.nota(1800, 0, 0.03, 0.12, 'square')
  },
}

export default sons
