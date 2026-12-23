import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

const MOEDAS = [2637, 3136, 2794, 3520, 2960, 3322]

function moeda(s: Sintetizador, ini: number, k = 0, vol = 0.22): void {
  const f = MOEDAS[k % MOEDAS.length] ?? 2800
  s.nota(f, ini, 0.09, vol, 'sine')
  s.nota(f * 1.48, ini + 0.004, 0.05, vol * 0.45, 'sine')
}

function batida(s: Sintetizador, ini: number, vol = 0.7): void {
  s.chiado(ini, 0.05, vol, 650, 'lowpass')
  s.nota(190, ini, 0.1, vol * 0.7, 'sine', 120)
}

function rangido(s: Sintetizador, ini: number, dur: number, vol: number, de = 150, ate = 105): void {
  s.nota(de, ini, dur, vol, 'sawtooth', ate)
  s.chiado(ini, dur, vol * 1.4, 1100, 'bandpass', 9)
}

function caneca(s: Sintetizador, ini: number, vol = 0.32): void {
  s.nota(1568, ini, 0.16, vol, 'sine')
  s.nota(2349, ini + 0.003, 0.11, vol * 0.6, 'sine')
  s.chiado(ini, 0.05, vol * 1.2, 3200, 'highpass')
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    for (let k = 0; k < 6; k++) s.chiado(k * 0.08 + (k % 2) * 0.015, 0.05, 0.9, 900 + k * 140, 'bandpass', 2)
  },
  cai(s) {
    batida(s, 0, 0.8)
    batida(s, 0.12, 0.35)
    batida(s, 0.19, 0.15)
  },
  max(s) {
    for (let k = 0; k < 7; k++) moeda(s, k * 0.06, k, 0.2 - k * 0.012)
    s.acorde([392, 494, 587, 784], 0.18, 0.8, 0.7, 'triangle', 0.05)
  },
  min(s) {
    rangido(s, 0, 0.38, 0.16, 170, 110)
    s.chiado(0.32, 0.14, 1, 380, 'lowpass')
    s.nota(98, 0.32, 0.35, 0.8, 'sine', 55)
  },
  pagina(s) {
    s.chiado(0, 0.22, 0.7, 2300, 'highpass')
  },
  abre(s) {
    rangido(s, 0, 0.16, 0.08, 210, 290)
  },
  fecha(s) {
    batida(s, 0, 0.45)
  },
  revela(s) {
    s.chiado(0, 0.3, 0.5, 1600, 'bandpass', 1.5)
    moeda(s, 0.18, 1, 0.16)
    s.acorde([392, 523, 659], 0.22, 0.7, 0.5, 'triangle', 0.1)
  },
  capitulo(s) {
    rangido(s, 0, 0.7, 0.14, 120, 85)
    s.chiado(0.2, 1.6, 0.22, 420, 'bandpass', 0.8)
    s.acorde([131, 196, 262, 330], 0.45, 1.5, 0.7, 'triangle', 0.12)
  },
  pedido(s) {
    s.nota(988, 0, 0.5, 0.35, 'sine')
    s.nota(2470, 0.002, 0.25, 0.1, 'sine')
  },
  vez(s) {
    batida(s, 0, 0.55)
    batida(s, 0.13, 0.55)
  },
  solta(s) {
    batida(s, 0, 0.5)
  },
  ping(s) {
    caneca(s, 0, 0.26)
  },
  porta(s) {
    rangido(s, 0, 0.5, 0.16, 125, 90)
    batida(s, 0.48, 0.6)
  },
  tique(s) {
    moeda(s, 0, 2, 0.1)
  },
  toque(s) {
    moeda(s, 0, 0, 0.12)
  },
  combate(s) {
    s.chiado(0, 0.22, 1, 280, 'lowpass')
    s.nota(82, 0, 0.5, 0.9, 'sine', 48)
    batida(s, 0.14, 0.7)
    s.acorde([147, 175, 220], 0.2, 0.8, 0.6, 'sawtooth', 0.05)
  },
  vitoria(s) {
    caneca(s, 0, 0.3)
    caneca(s, 0.09, 0.22)
    s.acorde([262, 330, 392, 523], 0.2, 1, 0.65, 'triangle', 0.08)
  },
  dano(s) {
    s.chiado(0, 0.09, 1, 950, 'bandpass', 3)
    s.nota(120, 0, 0.22, 0.8, 'sine', 60)
  },
  cura(s) {
    for (let k = 0; k < 4; k++) s.nota(380 + k * 90, k * 0.09, 0.08, 0.3, 'sine', 520 + k * 110)
  },
  nivel(s) {
    for (let k = 0; k < 5; k++) moeda(s, k * 0.07, k + 1, 0.16)
    s.acorde([392, 494, 587, 784, 988], 0.25, 1.2, 0.7, 'triangle', 0.09)
  },
  queda(s) {
    s.nota(220, 0, 1.1, 0.4, 'triangle')
    s.nota(196, 0.55, 1.1, 0.35, 'triangle')
    s.nota(165, 1.1, 1.3, 0.32, 'triangle')
    s.nota(110, 1.6, 2.2, 0.45, 'sine', 98)
  },
  descanso(s) {
    for (let k = 0; k < 6; k++) s.chiado(k * 0.17 + (k % 3) * 0.04, 0.02, 0.5, 2600, 'bandpass', 4)
    s.acorde([196, 247, 294], 0.1, 1.6, 0.4, 'sine', 0.22)
  },
  mensagem(s) {
    s.nota(1319, 0, 0.55, 0.3, 'sine')
    s.nota(3170, 0.002, 0.2, 0.06, 'sine')
  },
  salvou(s) {
    s.chiado(0, 0.08, 0.35, 3400, 'highpass')
  },
}

export default sons
