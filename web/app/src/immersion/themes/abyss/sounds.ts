import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- SONAR, AGUA ABAFADA E CASCO ---------- */

function pulso(s: Sintetizador, f: number, ini: number, vol: number): void {
  s.nota(f, ini, 1.1, vol, 'sine')
  s.nota(f, ini + 0.42, 0.9, vol * 0.35, 'sine')
  s.nota(f, ini + 0.8, 0.7, vol * 0.12, 'sine')
}

function casco(s: Sintetizador, ini: number, vol: number): void {
  s.nota(96, ini, 0.8, vol * 0.5, 'sawtooth', 72)
  s.chiado(ini + 0.05, 0.6, vol * 0.45, 330, 'bandpass', 9)
}

export const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 6; k++)
      s.nota(380 + Math.random() * 520, k * 0.07 + Math.random() * 0.02, 0.07, 0.3, 'sine', 700 + Math.random() * 500)
  },
  cai(s) {
    s.chiado(0, 0.14, 1, 380, 'lowpass')
    s.nota(150, 0, 0.18, 0.55, 'sine', 85)
  },
  max(s) {
    pulso(s, 1175, 0, 0.5)
    s.acorde([587, 880, 1175, 1568], 0.25, 1.3, 0.55, 'sine', 0.12)
  },
  min(s) {
    casco(s, 0, 1)
    s.nota(62, 0.45, 0.7, 0.8, 'sine', 45)
  },
  pagina(s) {
    s.chiado(0, 0.3, 0.7, 1100, 'lowpass')
  },
  abre(s) {
    s.chiado(0, 0.28, 0.7, 520, 'lowpass')
    s.nota(260, 0, 0.22, 0.25, 'sine', 390)
  },
  fecha(s) {
    s.chiado(0, 0.22, 0.6, 380, 'lowpass')
    s.nota(390, 0, 0.2, 0.22, 'sine', 240)
  },
  revela(s) {
    s.chiado(0, 0.5, 0.4, 900, 'lowpass')
    s.acorde([659, 988, 1319], 0.1, 0.9, 0.45, 'sine', 0.12)
  },
  capitulo(s) {
    pulso(s, 1046, 0, 0.45)
    s.nota(65, 0, 2.2, 0.8, 'sine', 55)
    s.nota(98, 0.3, 1.8, 0.4, 'triangle')
    s.chiado(0, 1.6, 0.3, 240, 'lowpass')
  },
  pedido(s) {
    pulso(s, 880, 0, 0.45)
    s.nota(1320, 0.18, 0.4, 0.3, 'sine')
  },
  vez(s) {
    s.nota(784, 0, 0.5, 0.35, 'sine')
    s.nota(523, 0.15, 0.6, 0.3, 'sine')
  },
  solta(s) {
    s.chiado(0, 0.08, 0.8, 420, 'lowpass')
    s.nota(200, 0, 0.1, 0.4, 'sine', 120)
  },
  ping(s) {
    pulso(s, 1175, 0, 0.4)
  },
  porta(s) {
    casco(s, 0, 0.8)
    s.nota(60, 0.5, 0.2, 0.5, 'sine', 45)
  },
  tique(s) {
    s.nota(1400, 0, 0.03, 0.15, 'sine')
  },
  toque(s) {
    s.nota(620, 0, 0.07, 0.16, 'sine', 980)
  },
  combate(s) {
    s.nota(55, 0, 1.6, 0.9, 'sine', 48)
    s.nota(110, 0, 1.2, 0.4, 'triangle', 82)
    s.chiado(0, 1.2, 0.5, 220, 'lowpass')
    casco(s, 0.2, 0.6)
    pulso(s, 740, 0.5, 0.35)
  },
  vitoria(s) {
    s.acorde([392, 587, 784, 988], 0, 1.4, 0.5, 'sine', 0.15)
    s.chiado(0, 0.6, 0.25, 1600, 'bandpass', 3)
  },
  dano(s) {
    s.chiado(0, 0.2, 1, 260, 'lowpass')
    s.nota(90, 0, 0.35, 0.8, 'sine', 50)
  },
  cura(s) {
    s.acorde([523, 784, 1047], 0, 0.9, 0.4, 'sine', 0.1)
    s.chiado(0, 0.4, 0.3, 1800, 'bandpass', 4)
  },
  nivel(s) {
    pulso(s, 880, 0, 0.3)
    ;[440, 659, 880, 1319].forEach((f, i) => s.nota(f, 0.1 + i * 0.14, 1.2, 0.45, 'sine'))
  },
  queda(s) {
    s.nota(196, 0, 2.4, 0.5, 'sine', 98)
    s.nota(147, 0.5, 2, 0.35, 'sine', 73)
    s.chiado(0.2, 1.4, 0.3, 260, 'bandpass', 10)
  },
  descanso(s) {
    s.acorde([220, 330, 440], 0, 2, 0.3, 'sine', 0.3)
    s.chiado(0, 1.6, 0.2, 500, 'lowpass')
  },
  mensagem(s) {
    pulso(s, 988, 0, 0.32)
    s.nota(1319, 0.18, 0.5, 0.22, 'sine')
  },
  salvou(s) {
    s.nota(880, 0, 0.18, 0.2, 'sine')
    s.nota(880, 0.2, 0.14, 0.07, 'sine')
  },
}
