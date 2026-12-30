import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function tecla(s: Sintetizador, ini: number, vol = 0.5, f = 2600): void {
  s.chiado(ini, 0.018, vol, f, 'bandpass', 2)
  s.nota(f * 0.12, ini, 0.03, vol * 0.35, 'triangle')
}

function bipe(s: Sintetizador, ini: number, f: number, vol = 0.16, dur = 0.06): void {
  s.nota(f, ini, dur, vol, 'square')
  s.nota(f * 2, ini, dur * 0.7, vol * 0.25, 'sine')
}

function dados(s: Sintetizador, ini: number, n: number, base: number, vol = 0.1, passo = 0.035): void {
  for (let k = 0; k < n; k++) bipe(s, ini + k * passo, base * (1 + ((k * 7) % 5) * 0.25), vol, passo * 0.8)
}

function grave(s: Sintetizador, ini: number, f: number, dur: number, vol: number): void {
  s.nota(f, ini, dur, vol, 'sawtooth', f * 0.5)
  s.nota(f * 0.5, ini, dur, vol, 'sine')
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    dados(s, 0, 12, 520, 0.09, 0.045)
  },
  cai(s) {
    tecla(s, 0, 0.8, 1500)
    bipe(s, 0.05, 440, 0.12)
  },
  max(s) {
    dados(s, 0, 9, 880, 0.09)
    s.acorde([440, 554, 659, 880], 0.34, 0.8, 0.26, 'square', 0.045)
    grave(s, 0.34, 110, 0.7, 0.35)
  },
  min(s) {
    for (let k = 0; k < 3; k++) bipe(s, k * 0.16, 196, 0.24, 0.12)
    s.chiado(0.42, 0.4, 0.4, 1200, 'bandpass', 1)
  },
  pagina(s) {
    for (let k = 0; k < 4; k++) tecla(s, k * 0.035, 0.35, 2200 + k * 300)
  },
  abre(s) {
    bipe(s, 0, 660, 0.1)
    bipe(s, 0.05, 990, 0.1)
  },
  fecha(s) {
    bipe(s, 0, 660, 0.09)
    bipe(s, 0.05, 440, 0.09)
  },
  revela(s) {
    dados(s, 0, 14, 740, 0.07, 0.028)
    s.nota(1320, 0.42, 0.5, 0.18, 'triangle')
  },
  capitulo(s) {
    grave(s, 0, 73, 1.4, 0.4)
    dados(s, 0.2, 20, 440, 0.07, 0.05)
    s.acorde([220, 330, 440], 1.25, 0.9, 0.22, 'square', 0.06)
  },
  pedido(s) {
    bipe(s, 0, 880, 0.16, 0.09)
    bipe(s, 0.13, 880, 0.16, 0.09)
  },
  vez(s) {
    bipe(s, 0, 587, 0.15, 0.08)
    bipe(s, 0.1, 880, 0.15, 0.12)
  },
  solta(s) {
    tecla(s, 0, 0.6, 1800)
  },
  ping(s) {
    s.nota(1480, 0, 0.5, 0.22, 'sine')
    s.nota(1480, 0.18, 0.4, 0.1, 'sine')
  },
  porta(s) {
    s.chiado(0, 0.3, 0.4, 800, 'bandpass', 2)
    bipe(s, 0.28, 740, 0.14, 0.1)
  },
  tique(s) {
    tecla(s, 0, 0.16, 3200)
  },
  toque(s) {
    tecla(s, 0, 0.24, 2700)
  },
  combate(s) {
    for (let k = 0; k < 3; k++) {
      s.nota(740, k * 0.28, 0.13, 0.2, 'sawtooth')
      s.nota(554, k * 0.28 + 0.13, 0.13, 0.2, 'sawtooth')
    }
    grave(s, 0, 65, 1, 0.45)
  },
  vitoria(s) {
    ;[440, 554, 659, 880].forEach((f, k) => bipe(s, k * 0.09, f, 0.16, 0.09))
    s.acorde([440, 554, 659, 880], 0.4, 0.8, 0.22, 'triangle', 0.03)
  },
  dano(s) {
    s.chiado(0, 0.12, 0.9, 1800, 'bandpass', 1)
    s.nota(330, 0, 0.18, 0.3, 'square', 82)
  },
  cura(s) {
    ;[523, 659, 784, 1047].forEach((f, k) => bipe(s, k * 0.07, f, 0.1, 0.07))
  },
  nivel(s) {
    dados(s, 0, 16, 440, 0.08, 0.04)
    ;[440, 554, 659, 880, 1109].forEach((f, k) => bipe(s, 0.64 + k * 0.08, f, 0.15, 0.1))
    s.acorde([440, 554, 659, 880], 1.08, 1, 0.24, 'square', 0.04)
  },
  queda(s) {
    s.nota(440, 0, 1.6, 0.26, 'square', 55)
    s.chiado(0.9, 1, 0.25, 900, 'lowpass')
    bipe(s, 2, 220, 0.14, 0.5)
  },
  descanso(s) {
    s.acorde([110, 165, 220], 0, 1.7, 0.22, 'triangle', 0.18)
    bipe(s, 1.1, 440, 0.06, 0.2)
  },
  mensagem(s) {
    for (let k = 0; k < 5; k++) tecla(s, k * 0.055, 0.3)
    bipe(s, 0.32, 990, 0.14, 0.12)
  },
  salvou(s) {
    bipe(s, 0, 1175, 0.05, 0.04)
  },
}

export default sons
