import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function sussurro(s: Sintetizador, ini: number, dur: number, vol: number, f = 2200): void {
  s.chiado(ini, dur, vol, f, 'bandpass', 5)
  s.chiado(ini + dur * 0.3, dur * 0.6, vol * 0.7, f * 1.4, 'bandpass', 6)
}

function vidro(s: Sintetizador, ini: number, f: number, vol = 0.25, dur = 1): void {
  s.nota(f, ini, dur, vol, 'sine')
  s.nota(f * 1.007, ini, dur, vol * 0.8, 'sine')
  s.nota(f * 2.01, ini, dur * 0.4, vol * 0.2, 'sine')
}

function dissonante(s: Sintetizador, ini: number, base: number, dur: number, vol: number): void {
  s.acorde([base, base * 1.06, base * 1.5, base * 1.414], ini, dur, vol, 'sine', 0.06)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 6; k++) s.chiado(k * 0.075 + (k % 2) * 0.02, 0.05, 0.7, 1600 + k * 260, 'bandpass', 4)
  },
  cai(s) {
    s.chiado(0, 0.08, 0.8, 600, 'lowpass')
    vidro(s, 0, 988, 0.12, 0.4)
  },
  max(s) {
    sussurro(s, 0, 0.5, 0.35)
    vidro(s, 0.2, 659, 0.22, 1.4)
    vidro(s, 0.32, 988, 0.18, 1.2)
    s.acorde([330, 415, 494, 659], 0.35, 1, 0.5, 'triangle', 0.07)
  },
  min(s) {
    dissonante(s, 0, 147, 1, 0.45)
    sussurro(s, 0.1, 0.5, 0.3, 1400)
  },
  pagina(s) {
    s.chiado(0, 0.26, 0.6, 2400, 'highpass')
  },
  abre(s) {
    vidro(s, 0, 1319, 0.12, 0.5)
  },
  fecha(s) {
    s.chiado(0, 0.07, 0.4, 700, 'lowpass')
    vidro(s, 0.02, 880, 0.08, 0.3)
  },
  revela(s) {
    sussurro(s, 0, 0.4, 0.3)
    vidro(s, 0.15, 784, 0.2, 1)
  },
  capitulo(s) {
    s.nota(55, 0, 2.2, 0.4, 'sine')
    sussurro(s, 0.3, 1.2, 0.25)
    dissonante(s, 0.5, 220, 1.6, 0.4)
    vidro(s, 1, 880, 0.18, 1.4)
  },
  pedido(s) {
    vidro(s, 0, 1175, 0.22, 0.6)
  },
  vez(s) {
    vidro(s, 0, 659, 0.18, 0.4)
    vidro(s, 0.14, 880, 0.18, 0.4)
  },
  solta(s) {
    s.chiado(0, 0.06, 0.5, 900, 'lowpass')
  },
  ping(s) {
    vidro(s, 0, 1568, 0.2, 0.6)
  },
  porta(s) {
    s.nota(98, 0, 0.8, 0.4, 'sawtooth', 82)
    sussurro(s, 0.1, 0.6, 0.25, 1200)
  },
  tique(s) {
    vidro(s, 0, 2093, 0.05, 0.15)
  },
  toque(s) {
    vidro(s, 0, 1760, 0.07, 0.18)
  },
  combate(s) {
    s.nota(73, 0, 0.9, 0.7, 'sawtooth', 49)
    dissonante(s, 0.1, 196, 0.9, 0.45)
    sussurro(s, 0, 0.6, 0.4, 1600)
  },
  vitoria(s) {
    vidro(s, 0, 659, 0.2, 1)
    vidro(s, 0.12, 784, 0.18, 1)
    s.acorde([330, 392, 494, 659], 0.2, 1, 0.5, 'triangle', 0.08)
  },
  dano(s) {
    s.chiado(0, 0.1, 0.9, 1100, 'bandpass', 3)
    s.nota(110, 0, 0.25, 0.6, 'sawtooth', 65)
  },
  cura(s) {
    for (let k = 0; k < 4; k++) vidro(s, k * 0.09, 660 + k * 165, 0.1, 0.5)
  },
  nivel(s) {
    sussurro(s, 0, 0.6, 0.3)
    for (let k = 0; k < 5; k++) vidro(s, 0.2 + k * 0.08, 523 + k * 131, 0.1, 0.7)
    s.acorde([262, 330, 392, 523, 659], 0.4, 1.3, 0.55, 'triangle', 0.09)
  },
  queda(s) {
    dissonante(s, 0, 110, 2.4, 0.35)
    s.nota(196, 0.4, 1.2, 0.3, 'triangle')
    s.nota(165, 1, 1.4, 0.28, 'triangle')
    s.nota(98, 1.6, 2.2, 0.38, 'sine', 82)
  },
  descanso(s) {
    s.acorde([196, 247, 294], 0, 1.8, 0.35, 'sine', 0.25)
    vidro(s, 0.6, 1175, 0.08, 1)
  },
  mensagem(s) {
    sussurro(s, 0, 0.35, 0.3, 2600)
    vidro(s, 0.12, 1319, 0.15, 0.6)
  },
  salvou(s) {
    vidro(s, 0, 1568, 0.06, 0.25)
  },
}

export default sons
