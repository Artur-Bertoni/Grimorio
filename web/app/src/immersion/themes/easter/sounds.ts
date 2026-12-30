import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function harpa(s: Sintetizador, ini: number, f: number, vol = 0.26, dur = 0.8): void {
  s.nota(f, ini, dur, vol, 'triangle')
  s.nota(f * 2, ini, dur * 0.5, vol * 0.3, 'sine')
  s.chiado(ini, 0.012, vol * 0.4, 2600, 'bandpass', 2)
}

function casca(s: Sintetizador, ini: number, vol = 0.4): void {
  s.chiado(ini, 0.03, vol, 3400, 'bandpass', 3)
  s.nota(1350, ini, 0.035, vol * 0.5, 'triangle', 900)
}

function piu(s: Sintetizador, ini: number, f = 2700, vol = 0.14): void {
  s.nota(f, ini, 0.07, vol, 'sine', f * 1.24)
  s.nota(f * 1.12, ini + 0.09, 0.08, vol, 'sine', f * 0.9)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 7; k++) casca(s, k * 0.075, 0.42 * (1 - k / 10))
  },
  cai(s) {
    s.chiado(0, 0.08, 0.5, 480, 'lowpass')
    casca(s, 0.02, 0.2)
  },
  max(s) {
    casca(s, 0, 0.6)
    casca(s, 0.09, 0.4)
    ;[587.3, 740, 880, 1174.7, 1480].forEach((f, k) => harpa(s, 0.14 + k * 0.08, f, 0.26, 1))
    s.acorde([293.7, 370, 440, 587.3], 0.5, 1.2, 0.26, 'triangle', 0.05)
    piu(s, 0.9)
  },
  min(s) {
    casca(s, 0, 0.6)
    ;[587.3, 554.4, 466.2].forEach((f, k) => harpa(s, 0.16 + k * 0.16, f, 0.24, 0.6))
  },
  pagina(s) {
    s.chiado(0, 0.2, 0.42, 2400, 'bandpass', 0.8)
  },
  abre(s) {
    harpa(s, 0, 740, 0.13, 0.35)
    harpa(s, 0.06, 988, 0.11, 0.4)
  },
  fecha(s) {
    harpa(s, 0, 740, 0.11, 0.3)
  },
  revela(s) {
    casca(s, 0, 0.35)
    ;[880, 1108.7, 1318.5].forEach((f, k) => harpa(s, 0.1 + k * 0.08, f, 0.18, 0.8))
  },
  capitulo(s) {
    ;[293.7, 370, 440, 587.3, 740, 880].forEach((f, k) => harpa(s, k * 0.13, f, 0.24, 1.2))
    s.acorde([293.7, 440, 587.3], 0.9, 1.4, 0.2, 'sine', 0.1)
    piu(s, 1.3)
    piu(s, 1.7, 3100, 0.1)
  },
  pedido(s) {
    piu(s, 0, 2500, 0.26)
    piu(s, 0.26, 2500, 0.26)
  },
  vez(s) {
    harpa(s, 0, 740, 0.24, 0.4)
    harpa(s, 0.12, 988, 0.24, 0.6)
  },
  solta(s) {
    s.chiado(0, 0.08, 0.4, 560, 'lowpass')
  },
  ping(s) {
    harpa(s, 0, 1174.7, 0.26, 0.8)
    piu(s, 0.14, 2900, 0.08)
  },
  porta(s) {
    s.chiado(0, 0.3, 0.35, 620, 'bandpass', 3)
    s.nota(150, 0.24, 0.16, 0.45, 'triangle', 105)
  },
  tique(s) {
    casca(s, 0, 0.08)
  },
  toque(s) {
    harpa(s, 0, 1480, 0.06, 0.14)
  },
  combate(s) {
    ;[110, 110, 146.8, 110].forEach((f, k) => {
      s.nota(f, k * 0.17, 0.16, 0.6, 'triangle', f * 0.75)
      s.chiado(k * 0.17, 0.05, 0.4, 900, 'bandpass', 2)
    })
    s.acorde([220, 277.2, 330], 0.68, 0.8, 0.32, 'sawtooth', 0.03)
  },
  vitoria(s) {
    ;[587.3, 740, 880, 1174.7].forEach((f, k) => harpa(s, k * 0.1, f, 0.26, 0.9))
    s.acorde([293.7, 370, 440, 587.3], 0.42, 1, 0.26, 'triangle', 0.05)
  },
  dano(s) {
    casca(s, 0, 0.8)
    s.chiado(0, 0.1, 0.7, 1200, 'bandpass', 1.4)
    s.nota(165, 0, 0.16, 0.55, 'triangle', 92)
  },
  cura(s) {
    ;[587.3, 740, 880, 1108.7].forEach((f, k) => harpa(s, k * 0.08, f, 0.16, 0.9))
  },
  nivel(s) {
    ;[293.7, 370, 440, 587.3, 740, 880, 1174.7].forEach((f, k) => harpa(s, k * 0.09, f, 0.25, 1))
    s.acorde([293.7, 440, 587.3, 740], 0.7, 1.4, 0.26, 'triangle', 0.05)
    piu(s, 1.1)
  },
  queda(s) {
    ;[587.3, 523.3, 440, 349.2].forEach((f, k) => harpa(s, k * 0.34, f, 0.2, 1))
  },
  descanso(s) {
    s.acorde([146.8, 220, 293.7, 370], 0, 2.1, 0.2, 'sine', 0.24)
    piu(s, 0.9, 2500, 0.05)
    piu(s, 1.6, 2200, 0.04)
  },
  mensagem(s) {
    piu(s, 0, 2700, 0.18)
    harpa(s, 0.2, 988, 0.16, 0.6)
  },
  salvou(s) {
    harpa(s, 0, 1480, 0.04, 0.18)
  },
}

export default sons
