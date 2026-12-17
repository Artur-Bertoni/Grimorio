import type { Som } from '../../../motion/sounds'
import type { Receita, Sintetizador } from '../../types'

/* ---------- PECAS ---------- */

function pulso(s: Sintetizador, t: number, v: number): void {
  s.nota(64, t, 0.18, v, 'sine', 46)
  s.chiado(t, 0.07, v * 0.45, 170, 'lowpass')
  s.nota(58, t + 0.2, 0.16, v * 0.7, 'sine', 44)
}

function gota(s: Sintetizador, t: number, v: number, f = 760): void {
  s.nota(f, t, 0.08, v, 'sine', f * 2.1)
  s.nota(f * 1.5, t + 0.05, 0.12, v * 0.25, 'sine', f * 1.2)
}

function sussurro(s: Sintetizador, t: number, dur: number, v: number): void {
  s.chiado(t, dur, v, 2300, 'bandpass', 5)
  s.chiado(t + dur * 0.3, dur * 0.8, v * 0.7, 3300, 'bandpass', 7)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  max(s) {
    pulso(s, 0, 0.9)
    s.nota(196, 0.1, 0.9, 0.5, 'triangle', 392)
    s.acorde([392, 466, 587], 0.35, 0.9, 0.5, 'sine', 0.07)
    gota(s, 0.8, 0.45, 900)
  },
  min(s) {
    s.nota(98, 0, 0.6, 0.9, 'sine', 49)
    s.chiado(0, 0.25, 0.6, 260, 'lowpass')
    gota(s, 0.45, 0.35, 420)
  },
  cai(s) {
    s.chiado(0, 0.08, 1, 520, 'lowpass')
    s.nota(150, 0, 0.14, 0.55, 'sine', 80)
  },
  abre(s) {
    gota(s, 0, 0.35, 620)
    s.chiado(0, 0.22, 0.18, 900, 'lowpass')
  },
  fecha(s) {
    gota(s, 0, 0.3, 480)
    s.nota(110, 0.02, 0.16, 0.3, 'sine', 70)
  },
  toque(s) {
    s.nota(820, 0, 0.05, 0.16, 'sine', 1300)
  },
  tique(s) {
    s.nota(1100, 0, 0.03, 0.12, 'sine', 1500)
  },
  combate(s) {
    pulso(s, 0, 1)
    pulso(s, 0.55, 1)
    pulso(s, 1, 1)
    s.nota(73, 0, 1.6, 0.6, 'triangle', 55)
    s.chiado(0.1, 0.9, 0.4, 320, 'lowpass')
    s.acorde([147, 175, 208], 0.3, 1.2, 0.45, 'sawtooth', 0.12)
  },
  vitoria(s) {
    pulso(s, 0, 0.6)
    pulso(s, 0.9, 0.45)
    s.acorde([220, 262, 330, 440], 0.2, 1.6, 0.45, 'sine', 0.14)
  },
  dano(s) {
    pulso(s, 0, 0.8)
    s.chiado(0, 0.14, 0.9, 380, 'lowpass')
    gota(s, 0.25, 0.3, 520)
  },
  cura(s) {
    s.acorde([330, 415, 494], 0, 0.9, 0.4, 'sine', 0.09)
    pulso(s, 0.1, 0.35)
  },
  nivel(s) {
    pulso(s, 0, 0.9)
    s.acorde([262, 311, 392, 523, 622], 0.2, 1.4, 0.55, 'sine', 0.1)
    gota(s, 1, 0.35, 1100)
  },
  queda(s) {
    pulso(s, 0, 0.8)
    pulso(s, 1.1, 0.55)
    pulso(s, 2.5, 0.3)
    s.nota(110, 0.3, 3, 0.45, 'sine', 82)
    s.nota(131, 0.8, 2.6, 0.3, 'sine', 98)
    sussurro(s, 1.6, 1.6, 0.25)
  },
  descanso(s) {
    pulso(s, 0, 0.45)
    pulso(s, 1.4, 0.3)
    s.acorde([196, 247, 294], 0.3, 1.5, 0.35, 'sine', 0.3)
  },
  mensagem(s) {
    sussurro(s, 0, 0.7, 0.55)
    gota(s, 0.55, 0.25, 700)
  },
  revela(s) {
    sussurro(s, 0, 0.5, 0.4)
    gota(s, 0.25, 0.4, 680)
    s.nota(294, 0.3, 0.8, 0.35, 'sine', 330)
  },
  capitulo(s) {
    sussurro(s, 0, 1.2, 0.4)
    pulso(s, 0.2, 0.9)
    pulso(s, 1.2, 0.7)
    s.nota(98, 0.2, 2.2, 0.6, 'sine', 92)
    s.nota(147, 0.5, 1.8, 0.35, 'triangle', 147)
  },
  pedido(s) {
    pulso(s, 0, 0.6)
    gota(s, 0.3, 0.4, 860)
  },
  vez(s) {
    gota(s, 0, 0.35, 600)
    gota(s, 0.16, 0.35, 800)
  },
  ping(s) {
    gota(s, 0, 0.4, 900)
    gota(s, 0.22, 0.18, 900)
  },
  solta(s) {
    s.chiado(0, 0.06, 0.7, 420, 'lowpass')
    gota(s, 0.02, 0.2, 380)
  },
  salvou(s) {
    gota(s, 0, 0.22, 540)
  },
}

export default sons
