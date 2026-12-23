import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function chiado(s: Sintetizador, ini: number, dur: number, vol: number): void {
  s.chiado(ini, dur, vol, 3200, 'highpass')
  s.chiado(ini, dur * 0.7, vol * 0.5, 1600, 'bandpass', 1.5)
}

function apito(s: Sintetizador, ini: number, dur: number, vol: number, f = 880): void {
  s.nota(f, ini, dur, vol, 'sine')
  s.nota(f * 1.26, ini, dur, vol * 0.7, 'sine')
  s.chiado(ini, dur, vol * 0.4, f * 2, 'bandpass', 8)
}

function catraca(s: Sintetizador, ini: number, n: number, vol = 0.4, passo = 0.05): void {
  for (let k = 0; k < n; k++) s.chiado(ini + k * passo, 0.015, vol, 2600, 'bandpass', 5)
}

function metal(s: Sintetizador, ini: number, vol = 0.4, f = 420): void {
  s.nota(f, ini, 0.35, vol, 'triangle')
  s.nota(f * 2.7, ini, 0.2, vol * 0.4, 'sine')
  s.chiado(ini, 0.04, vol, 1200, 'bandpass', 3)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    catraca(s, 0, 9, 0.5, 0.055)
  },
  cai(s) {
    metal(s, 0, 0.4, 330)
  },
  max(s) {
    catraca(s, 0, 6, 0.4, 0.04)
    apito(s, 0.25, 0.8, 0.22, 784)
    chiado(s, 0.25, 0.9, 0.35)
    s.acorde([392, 494, 587, 784], 0.4, 0.9, 0.45, 'triangle', 0.06)
  },
  min(s) {
    metal(s, 0, 0.5, 220)
    s.nota(110, 0.1, 0.5, 0.5, 'sawtooth', 70)
    chiado(s, 0.2, 0.4, 0.2)
  },
  pagina(s) {
    s.chiado(0, 0.22, 0.6, 2200, 'highpass')
  },
  abre(s) {
    catraca(s, 0, 3, 0.25, 0.04)
    chiado(s, 0.08, 0.12, 0.12)
  },
  fecha(s) {
    metal(s, 0, 0.25, 520)
  },
  revela(s) {
    catraca(s, 0, 4, 0.3)
    s.acorde([392, 523, 659], 0.2, 0.7, 0.45, 'triangle', 0.08)
  },
  capitulo(s) {
    apito(s, 0, 1.2, 0.2, 587)
    chiado(s, 0.1, 1.4, 0.3)
    s.acorde([147, 196, 247, 294], 0.5, 1.6, 0.6, 'triangle', 0.12)
  },
  pedido(s) {
    for (let k = 0; k < 3; k++) s.nota(1200, k * 0.12, k === 1 ? 0.18 : 0.06, 0.3, 'square')
  },
  vez(s) {
    metal(s, 0, 0.35, 660)
    metal(s, 0.14, 0.3, 880)
  },
  solta(s) {
    metal(s, 0, 0.3, 300)
  },
  ping(s) {
    metal(s, 0, 0.3, 1320)
  },
  porta(s) {
    catraca(s, 0, 8, 0.4, 0.06)
    chiado(s, 0.45, 0.3, 0.3)
  },
  tique(s) {
    s.chiado(0, 0.012, 0.35, 3000, 'bandpass', 6)
  },
  toque(s) {
    s.chiado(0, 0.014, 0.3, 2400, 'bandpass', 5)
  },
  combate(s) {
    apito(s, 0, 0.7, 0.25, 659)
    s.nota(73, 0, 0.6, 0.7, 'sawtooth', 55)
    chiado(s, 0.3, 0.6, 0.4)
    s.acorde([147, 175, 220], 0.2, 0.8, 0.5, 'sawtooth', 0.05)
  },
  vitoria(s) {
    chiado(s, 0, 0.6, 0.3)
    s.acorde([262, 330, 392, 523], 0.15, 1, 0.55, 'triangle', 0.08)
  },
  dano(s) {
    metal(s, 0, 0.5, 260)
    s.nota(110, 0, 0.2, 0.5, 'sine', 60)
  },
  cura(s) {
    for (let k = 0; k < 4; k++) s.nota(440 + k * 110, k * 0.08, 0.1, 0.28, 'triangle', 520 + k * 120)
  },
  nivel(s) {
    catraca(s, 0, 8, 0.35, 0.05)
    apito(s, 0.4, 0.6, 0.18, 880)
    s.acorde([392, 494, 587, 784, 988], 0.45, 1.2, 0.6, 'triangle', 0.09)
  },
  queda(s) {
    catraca(s, 0, 5, 0.3, 0.2)
    s.nota(196, 0.2, 1.1, 0.35, 'triangle')
    s.nota(165, 0.8, 1.2, 0.32, 'triangle')
    s.nota(110, 1.4, 2.4, 0.4, 'sine', 98)
  },
  descanso(s) {
    chiado(s, 0, 1.2, 0.12)
    s.acorde([196, 247, 294], 0.2, 1.6, 0.35, 'sine', 0.22)
  },
  mensagem(s) {
    for (let k = 0; k < 4; k++) s.nota(1000, k * 0.1, k % 2 ? 0.16 : 0.05, 0.25, 'square')
  },
  salvou(s) {
    s.chiado(0, 0.02, 0.35, 2800, 'bandpass', 5)
    s.chiado(0.06, 0.02, 0.25, 2200, 'bandpass', 5)
  },
}

export default sons
