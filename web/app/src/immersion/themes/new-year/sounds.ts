import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function taca(s: Sintetizador, ini: number, f = 1760, vol = 0.24, dur = 1): void {
  s.nota(f, ini, dur, vol, 'sine')
  s.nota(f * 1.51, ini, dur * 0.7, vol * 0.4, 'sine')
  s.nota(f * 2.76, ini, dur * 0.3, vol * 0.2, 'sine')
}

function estouro(s: Sintetizador, ini: number, vol = 0.6): void {
  s.nota(82, ini, 0.3, vol, 'sine', 42)
  s.chiado(ini, 0.32, vol * 0.8, 420, 'lowpass')
  for (let k = 0; k < 9; k++)
    s.chiado(ini + 0.16 + k * 0.045, 0.025, vol * 0.3 * (1 - k / 12), 3400 + ((k * 733) % 2200), 'bandpass', 3)
}

function rojao(s: Sintetizador, ini: number, dur = 0.42, vol = 0.18): void {
  s.nota(620, ini, dur, vol, 'sine', 1900)
  s.chiado(ini, dur, vol * 0.7, 2300, 'bandpass', 5)
}

function rolha(s: Sintetizador, ini: number, vol = 0.6): void {
  s.nota(310, ini, 0.07, vol, 'sine', 780)
  s.chiado(ini + 0.03, 0.3, vol * 0.4, 5200, 'highpass')
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 6; k++) {
      s.chiado(k * 0.085, 0.04, 0.5 * (1 - k / 9), 1100 + ((k * 210) % 600), 'bandpass', 2)
      s.nota(1900 + k * 90, k * 0.085, 0.06, 0.08, 'sine')
    }
  },
  cai(s) {
    s.chiado(0, 0.06, 0.6, 620, 'lowpass')
    taca(s, 0.03, 1560, 0.08, 0.4)
  },
  max(s) {
    rojao(s, 0, 0.4, 0.2)
    estouro(s, 0.42, 0.65)
    s.acorde([349.2, 440, 523.3, 698.5], 0.46, 1.3, 0.34, 'triangle', 0.03)
    taca(s, 0.6, 1397, 0.18, 1.1)
    estouro(s, 0.9, 0.3)
  },
  min(s) {
    rojao(s, 0, 0.5, 0.2)
    s.nota(520, 0.55, 0.5, 0.26, 'triangle', 170)
    s.chiado(0.6, 0.4, 0.35, 700, 'lowpass')
  },
  pagina(s) {
    s.chiado(0, 0.2, 0.45, 2600, 'bandpass', 0.8)
  },
  abre(s) {
    taca(s, 0, 1397, 0.09, 0.4)
    taca(s, 0.07, 1760, 0.08, 0.45)
  },
  fecha(s) {
    taca(s, 0, 1397, 0.08, 0.35)
  },
  revela(s) {
    rolha(s, 0, 0.45)
    ;[1047, 1319, 1568].forEach((f, k) => taca(s, 0.14 + k * 0.09, f, 0.13, 0.8))
  },
  capitulo(s) {
    for (let k = 0; k < 4; k++) {
      s.nota(220, k * 0.42, 1.2, 0.36, 'sine')
      s.nota(554, k * 0.42, 0.8, 0.12, 'sine')
      s.chiado(k * 0.42, 0.04, 0.4, 1300, 'bandpass', 3)
    }
    estouro(s, 1.7, 0.45)
    s.acorde([174.6, 261.6, 349.2, 440], 1.7, 1.1, 0.26, 'triangle', 0.04)
  },
  pedido(s) {
    taca(s, 0, 1760, 0.26, 0.6)
    taca(s, 0.2, 1760, 0.26, 0.6)
  },
  vez(s) {
    taca(s, 0, 1319, 0.2, 0.4)
    taca(s, 0.13, 1760, 0.2, 0.6)
  },
  solta(s) {
    s.chiado(0, 0.07, 0.45, 700, 'lowpass')
  },
  ping(s) {
    taca(s, 0, 2093, 0.24, 0.9)
  },
  porta(s) {
    s.chiado(0, 0.3, 0.4, 520, 'bandpass', 2)
    s.nota(120, 0.26, 0.2, 0.5, 'triangle', 80)
  },
  tique(s) {
    s.nota(2400, 0, 0.02, 0.07, 'square')
  },
  toque(s) {
    taca(s, 0, 2093, 0.06, 0.14)
  },
  combate(s) {
    estouro(s, 0, 0.5)
    estouro(s, 0.2, 0.4)
    ;[87, 87, 110, 87].forEach((f, k) => s.nota(f, 0.1 + k * 0.17, 0.16, 0.65, 'triangle', f * 0.75))
    s.acorde([174.6, 207.7, 261.6], 0.8, 0.8, 0.34, 'sawtooth', 0.03)
  },
  vitoria(s) {
    rolha(s, 0, 0.6)
    s.acorde([349.2, 440, 523.3, 698.5], 0.16, 1.2, 0.3, 'triangle', 0.06)
    estouro(s, 0.5, 0.4)
    estouro(s, 0.95, 0.3)
  },
  dano(s) {
    s.chiado(0, 0.1, 0.95, 1000, 'bandpass', 1.4)
    s.nota(130, 0, 0.18, 0.65, 'triangle', 70)
    s.nota(2500, 0.01, 0.12, 0.1, 'sine', 2100)
  },
  cura(s) {
    ;[1047, 1319, 1568, 2093].forEach((f, k) => taca(s, k * 0.08, f, 0.11, 0.8))
  },
  nivel(s) {
    rojao(s, 0, 0.42, 0.18)
    rojao(s, 0.16, 0.42, 0.14)
    estouro(s, 0.46, 0.5)
    estouro(s, 0.72, 0.38)
    ;[349.2, 440, 523.3, 698.5, 880].forEach((f, k) => s.nota(f, 0.5 + k * 0.09, 0.5, 0.24, 'triangle'))
    s.acorde([349.2, 523.3, 698.5, 880], 1, 1.3, 0.3, 'triangle', 0.04)
  },
  queda(s) {
    ;[349.2, 329.6, 293.7, 220].forEach((f, k) => s.nota(f, k * 0.36, 0.9, 0.24, 'sine'))
    s.chiado(1.3, 1.1, 0.35, 420, 'lowpass')
  },
  descanso(s) {
    s.acorde([174.6, 220, 261.6, 329.6], 0, 2.2, 0.2, 'sine', 0.26)
    taca(s, 1, 1319, 0.06, 1)
  },
  mensagem(s) {
    taca(s, 0, 1568, 0.2, 0.6)
    taca(s, 0.1, 2093, 0.16, 0.7)
  },
  salvou(s) {
    taca(s, 0, 2093, 0.04, 0.2)
  },
}

export default sons
