import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function harpa(s: Sintetizador, notas: number[], ini: number, passo: number, dur: number, vol: number): void {
  notas.forEach((f, i) => {
    s.nota(f, ini + i * passo, dur, vol, 'triangle')
    s.nota(f * 2, ini + i * passo, dur * 0.5, vol * 0.18, 'sine')
  })
}

function grilos(s: Sintetizador, ini: number, grupos: number, vol: number): void {
  for (let g = 0; g < grupos; g++) {
    for (let k = 0; k < 3; k++) s.nota(4200 + g * 40, ini + g * 0.34 + k * 0.045, 0.026, vol, 'sine')
  }
}

function coruja(s: Sintetizador, ini: number, vol: number): void {
  s.nota(392, ini, 0.32, vol, 'sine', 352)
  s.nota(370, ini + 0.42, 0.55, vol * 0.9, 'sine', 311)
}

/* ---------- RECEITAS ---------- */

export const sons: Partial<Record<Som, Receita>> = {
  cai(s) {
    s.chiado(0, 0.07, 0.7, 1400, 'bandpass')
    s.nota(1047, 0, 0.22, 0.18, 'sine', 988)
  },
  max(s) {
    harpa(s, [523, 659, 784, 988, 1319], 0, 0.07, 1.2, 0.5)
    s.nota(2637, 0.38, 0.9, 0.08, 'sine')
  },
  min(s) {
    harpa(s, [392, 311, 262], 0, 0.12, 0.9, 0.45)
    s.nota(196, 0.36, 1.1, 0.5, 'sine', 147)
  },
  pagina(s) {
    s.chiado(0, 0.24, 0.5, 3200, 'highpass')
  },
  abre(s) {
    s.nota(660, 0, 0.35, 0.24, 'triangle')
    s.nota(990, 0.05, 0.4, 0.12, 'sine')
  },
  fecha(s) {
    s.nota(784, 0, 0.3, 0.2, 'triangle')
    s.nota(523, 0.05, 0.35, 0.12, 'sine')
  },
  revela(s) {
    s.chiado(0, 0.5, 0.22, 3600, 'bandpass', 3)
    harpa(s, [659, 784, 988], 0.12, 0.1, 0.9, 0.4)
  },
  capitulo(s) {
    s.nota(131, 0, 2.2, 0.45, 'sine')
    harpa(s, [262, 392, 523, 659, 784], 0.1, 0.14, 1.6, 0.42)
    coruja(s, 1.3, 0.22)
  },
  pedido(s) {
    harpa(s, [784, 1047], 0, 0.14, 0.5, 0.4)
  },
  vez(s) {
    s.nota(784, 0, 0.3, 0.3, 'triangle')
    s.nota(1047, 0.1, 0.4, 0.24, 'triangle')
  },
  solta(s) {
    s.chiado(0, 0.05, 0.5, 900, 'lowpass')
    s.nota(1319, 0, 0.12, 0.08, 'sine')
  },
  ping(s) {
    s.nota(1319, 0, 0.25, 0.25, 'sine')
    s.nota(1976, 0.06, 0.3, 0.12, 'sine')
  },
  tique(s) {
    s.nota(2093, 0, 0.03, 0.1, 'sine')
  },
  toque(s) {
    s.nota(1760, 0, 0.06, 0.12, 'sine', 1568)
  },
  combate(s) {
    s.nota(98, 0, 1.4, 0.7, 'sine', 87)
    s.chiado(0, 0.6, 0.35, 300, 'lowpass')
    s.acorde([196, 233, 294], 0.12, 1, 0.5, 'triangle', 0.05)
    s.acorde([185, 233, 277], 0.6, 0.9, 0.4, 'triangle', 0.05)
  },
  vitoria(s) {
    harpa(s, [523, 659, 784, 1047], 0, 0.09, 1.1, 0.45)
    grilos(s, 0.7, 3, 0.05)
  },
  dano(s) {
    s.chiado(0, 0.1, 0.7, 500, 'lowpass')
    s.nota(147, 0, 0.3, 0.6, 'sine', 98)
    s.nota(1975, 0.02, 0.12, 0.06, 'sine')
  },
  cura(s) {
    harpa(s, [784, 988, 1175], 0, 0.05, 0.7, 0.32)
  },
  nivel(s) {
    harpa(s, [392, 494, 587, 784, 988, 1175, 1568], 0, 0.07, 1.3, 0.4)
  },
  queda(s) {
    s.nota(220, 0, 2.6, 0.4, 'sine', 196)
    harpa(s, [330, 262, 220, 165], 0.2, 0.45, 1.8, 0.32)
    coruja(s, 2.2, 0.16)
  },
  descanso(s) {
    grilos(s, 0, 5, 0.05)
    harpa(s, [262, 330, 392, 523], 0.2, 0.18, 1.6, 0.3)
  },
  mensagem(s) {
    coruja(s, 0, 0.32)
    s.nota(1568, 0.9, 0.5, 0.08, 'sine')
  },
  salvou(s) {
    s.nota(1568, 0, 0.14, 0.07, 'sine')
  },
}
