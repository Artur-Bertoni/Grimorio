import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

const MOEDAS = [2794, 3136, 2960, 3520, 2637, 3322]

function moeda(s: Sintetizador, ini: number, k = 0, vol = 0.2): void {
  const f = MOEDAS[k % MOEDAS.length] ?? 3000
  s.nota(f, ini, 0.1, vol, 'sine')
  s.nota(f * 1.5, ini + 0.004, 0.06, vol * 0.45, 'sine')
}

function sino(s: Sintetizador, ini: number, f: number, vol = 0.3, dur = 1.2): void {
  s.nota(f, ini, dur, vol, 'sine')
  s.nota(f * 2.76, ini, dur * 0.5, vol * 0.25, 'sine')
  s.nota(f * 5.4, ini, dur * 0.25, vol * 0.1, 'sine')
}

function tranca(s: Sintetizador, ini: number, vol = 0.5): void {
  s.chiado(ini, 0.03, vol, 2400, 'bandpass', 6)
  s.chiado(ini + 0.06, 0.03, vol * 0.8, 1800, 'bandpass', 6)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 6; k++) moeda(s, k * 0.07 + (k % 2) * 0.015, k, 0.08)
  },
  cai(s) {
    moeda(s, 0, 0, 0.22)
    moeda(s, 0.09, 2, 0.12)
    moeda(s, 0.15, 4, 0.06)
  },
  max(s) {
    for (let k = 0; k < 9; k++) moeda(s, k * 0.05, k, 0.18 - k * 0.012)
    sino(s, 0.2, 784, 0.25, 1.4)
    s.acorde([523, 659, 784, 1047], 0.25, 1, 0.5, 'triangle', 0.06)
  },
  min(s) {
    s.nota(330, 0, 0.3, 0.4, 'triangle', 220)
    s.nota(247, 0.18, 0.5, 0.35, 'triangle', 165)
    moeda(s, 0.05, 3, 0.06)
  },
  pagina(s) {
    s.chiado(0, 0.2, 0.6, 2800, 'highpass')
  },
  abre(s) {
    tranca(s, 0, 0.3)
  },
  fecha(s) {
    s.chiado(0, 0.05, 0.5, 900, 'lowpass')
    tranca(s, 0.02, 0.2)
  },
  revela(s) {
    sino(s, 0, 1047, 0.25, 1)
    s.acorde([523, 659, 784], 0.1, 0.8, 0.45, 'triangle', 0.1)
  },
  capitulo(s) {
    sino(s, 0, 392, 0.35, 2)
    sino(s, 0.5, 523, 0.25, 1.8)
    s.acorde([196, 262, 330, 392], 0.6, 1.6, 0.6, 'triangle', 0.12)
  },
  pedido(s) {
    sino(s, 0, 1319, 0.25, 0.7)
  },
  vez(s) {
    moeda(s, 0, 1, 0.2)
    moeda(s, 0.14, 3, 0.2)
  },
  solta(s) {
    moeda(s, 0, 5, 0.18)
  },
  ping(s) {
    sino(s, 0, 1568, 0.2, 0.6)
  },
  porta(s) {
    tranca(s, 0, 0.5)
    s.nota(160, 0.12, 0.5, 0.35, 'sawtooth', 130)
    s.chiado(0.12, 0.5, 0.25, 900, 'bandpass', 6)
  },
  tique(s) {
    moeda(s, 0, 2, 0.08)
  },
  toque(s) {
    moeda(s, 0, 0, 0.1)
  },
  combate(s) {
    s.chiado(0, 0.2, 0.9, 380, 'lowpass')
    s.nota(98, 0, 0.5, 0.8, 'sine', 55)
    sino(s, 0.1, 392, 0.3, 1)
    s.acorde([196, 233, 294], 0.2, 0.8, 0.5, 'sawtooth', 0.05)
  },
  vitoria(s) {
    sino(s, 0, 784, 0.25, 1.2)
    sino(s, 0.12, 988, 0.2, 1.1)
    s.acorde([392, 494, 587, 784], 0.2, 1, 0.55, 'triangle', 0.08)
  },
  dano(s) {
    s.chiado(0, 0.09, 1, 1300, 'bandpass', 4)
    s.nota(150, 0, 0.22, 0.7, 'sine', 80)
  },
  cura(s) {
    for (let k = 0; k < 4; k++) sino(s, k * 0.08, 880 + k * 220, 0.12, 0.6)
  },
  nivel(s) {
    for (let k = 0; k < 6; k++) moeda(s, k * 0.06, k + 1, 0.14)
    sino(s, 0.3, 523, 0.3, 1.6)
    s.acorde([392, 494, 587, 784, 988], 0.3, 1.2, 0.6, 'triangle', 0.09)
  },
  queda(s) {
    sino(s, 0, 220, 0.35, 2.2)
    s.nota(196, 0.8, 1.2, 0.3, 'triangle')
    s.nota(165, 1.4, 1.4, 0.28, 'triangle')
    s.nota(131, 2, 2.2, 0.35, 'sine', 110)
  },
  descanso(s) {
    for (let k = 0; k < 5; k++) moeda(s, k * 0.22, k, 0.06)
    s.acorde([262, 330, 392], 0.2, 1.6, 0.35, 'sine', 0.22)
  },
  mensagem(s) {
    tranca(s, 0, 0.25)
    sino(s, 0.08, 1175, 0.2, 0.7)
  },
  salvou(s) {
    moeda(s, 0, 1, 0.09)
  },
}

export default sons
