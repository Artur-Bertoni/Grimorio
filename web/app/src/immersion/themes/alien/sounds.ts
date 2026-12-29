import type { Som } from '@/motion/sounds'
import type { Receita } from '@/immersion/types'

const sons: Partial<Record<Som, Receita>> = {
  toque(s) {
    s.nota(900, 0, 0.05, 0.14, 'sine', 1300)
  },
  tique(s) {
    s.nota(1600, 0, 0.03, 0.1, 'sine', 2100)
  },
  abre(s) {
    s.nota(220, 0, 0.22, 0.3, 'sine', 440)
    s.chiado(0, 0.2, 0.2, 900, 'bandpass', 3)
  },
  fecha(s) {
    s.nota(440, 0, 0.18, 0.26, 'sine', 196)
    s.chiado(0, 0.14, 0.18, 700, 'bandpass', 3)
  },
  dado(s) {
    for (let k = 0; k < 5; k++) s.nota(420 + ((k * 337) % 700), k * 0.07, 0.06, 0.22, 'sine', 900 + k * 90)
    s.chiado(0, 0.32, 0.2, 1400, 'bandpass', 2)
  },
  cai(s) {
    s.nota(260, 0, 0.14, 0.4, 'sine', 110)
    s.chiado(0, 0.08, 0.4, 500, 'lowpass')
  },
  max(s) {
    s.acorde([392, 587, 784, 1175], 0, 0.9, 0.45, 'sine', 0.07)
    s.nota(1568, 0.3, 0.7, 0.28, 'triangle', 1760)
    s.chiado(0.05, 0.5, 0.2, 3200, 'bandpass', 4)
  },
  min(s) {
    s.nota(330, 0, 0.7, 0.6, 'triangle', 92)
    s.nota(311, 0.05, 0.7, 0.4, 'sine', 87)
    s.chiado(0.1, 0.4, 0.4, 420, 'lowpass')
  },
  combate(s) {
    s.nota(55, 0, 0.9, 0.6, 'sawtooth', 70)
    s.nota(62, 0.5, 0.5, 0.5, 'sine', 46)
    s.chiado(0, 0.8, 0.4, 260, 'lowpass')
    s.acorde([147, 208, 277], 0.3, 1, 0.35, 'triangle', 0.09)
  },
  vitoria(s) {
    s.acorde([294, 440, 587, 740], 0, 1, 0.5, 'sine', 0.09)
  },
  mensagem(s) {
    s.nota(740, 0, 0.18, 0.3, 'sine', 988)
    s.nota(988, 0.16, 0.24, 0.26, 'sine', 1319)
    s.chiado(0, 0.3, 0.12, 2400, 'bandpass', 4)
  },
  dano(s) {
    s.chiado(0, 0.2, 0.7, 500, 'bandpass', 2)
    s.nota(160, 0, 0.3, 0.6, 'triangle', 70)
  },
  cura(s) {
    s.acorde([440, 659, 880], 0, 0.7, 0.4, 'sine', 0.06)
    s.chiado(0, 0.5, 0.12, 2600, 'bandpass', 3)
  },
  nivel(s) {
    for (const [i, f] of [294, 392, 494, 587, 784].entries()) s.nota(f, i * 0.09, 0.4, 0.38, 'sine', f * 1.02)
    s.acorde([587, 880, 1175], 0.5, 1.2, 0.4, 'triangle', 0.05)
  },
  queda(s) {
    s.nota(196, 0, 2.4, 0.45, 'sine', 98)
    s.nota(147, 0.3, 2.1, 0.32, 'triangle', 73)
    s.chiado(0, 1.2, 0.14, 400, 'lowpass')
  },
  descanso(s) {
    s.acorde([220, 330, 440], 0, 1.8, 0.28, 'sine', 0.25)
  },
  capitulo(s) {
    s.nota(55, 0, 1.6, 0.5, 'sine', 82)
    s.acorde([220, 330, 494], 0.35, 1.3, 0.35, 'triangle', 0.14)
    s.chiado(0, 1, 0.16, 1600, 'bandpass', 3)
  },
  revela(s) {
    s.chiado(0, 0.4, 0.3, 1800, 'bandpass', 3)
    for (const [i, f] of [587, 784, 988].entries()) s.nota(f, 0.1 + i * 0.1, 0.35, 0.32, 'sine')
  },
  vez(s) {
    s.nota(587, 0, 0.12, 0.32, 'sine', 740)
    s.nota(880, 0.12, 0.18, 0.3, 'sine')
  },
  ping(s) {
    s.nota(1319, 0, 0.16, 0.28, 'sine', 1175)
    s.nota(1976, 0.08, 0.24, 0.16, 'sine')
  },
  pedido(s) {
    s.nota(659, 0, 0.14, 0.36, 'sine', 784)
    s.nota(988, 0.14, 0.22, 0.34, 'sine')
  },
  porta(s) {
    s.chiado(0, 0.5, 0.5, 600, 'bandpass', 1.4)
    s.nota(120, 0, 0.5, 0.3, 'sine', 80)
  },
  solta(s) {
    s.nota(300, 0, 0.1, 0.32, 'sine', 160)
    s.chiado(0, 0.06, 0.3, 600, 'lowpass')
  },
  pagina(s) {
    s.chiado(0, 0.18, 0.35, 1800, 'bandpass', 1.5)
  },
}

export default sons
