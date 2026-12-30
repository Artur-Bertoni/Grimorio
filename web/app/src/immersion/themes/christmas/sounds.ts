import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function celesta(s: Sintetizador, ini: number, f: number, vol = 0.28, dur = 0.7): void {
  s.nota(f, ini, dur, vol, 'sine')
  s.nota(f * 4, ini, dur * 0.3, vol * 0.25, 'sine')
  s.nota(f * 2.01, ini, dur * 0.5, vol * 0.18, 'triangle')
}

function guizo(s: Sintetizador, ini: number, vol = 0.3): void {
  s.chiado(ini, 0.05, vol, 7600, 'bandpass', 5)
  s.nota(3300, ini, 0.08, vol * 0.35, 'sine')
  s.nota(4150, ini + 0.006, 0.07, vol * 0.25, 'sine')
}

function guizos(s: Sintetizador, ini: number, n: number, vol = 0.3, passo = 0.13): void {
  for (let k = 0; k < n; k++) guizo(s, ini + k * passo, vol * (k % 2 ? 0.6 : 1))
}

function sino(s: Sintetizador, ini: number, f: number, vol = 0.4): void {
  s.nota(f, ini, 1.9, vol, 'sine')
  s.nota(f * 2, ini, 1.3, vol * 0.45, 'sine')
  s.nota(f * 2.4, ini, 1, vol * 0.3, 'sine')
  s.nota(f * 5.1, ini, 0.3, vol * 0.12, 'sine')
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    guizos(s, 0, 5, 0.3, 0.09)
    for (let k = 0; k < 5; k++) s.chiado(k * 0.1, 0.05, 0.5, 900 + k * 130, 'bandpass', 2)
  },
  cai(s) {
    s.chiado(0, 0.09, 0.7, 520, 'lowpass')
    guizo(s, 0.04, 0.16)
  },
  max(s) {
    guizos(s, 0, 8, 0.24, 0.11)
    ;[523, 659, 784, 1047, 1319].forEach((f, k) => celesta(s, k * 0.09, f, 0.26, 1))
    sino(s, 0.46, 523, 0.34)
  },
  min(s) {
    ;[523, 494, 440, 370].forEach((f, k) => celesta(s, k * 0.17, f, 0.24, 0.6))
    s.chiado(0.62, 0.35, 0.5, 700, 'lowpass')
  },
  pagina(s) {
    s.chiado(0, 0.2, 0.45, 2300, 'bandpass', 0.8)
  },
  abre(s) {
    celesta(s, 0, 784, 0.12, 0.35)
    celesta(s, 0.07, 1047, 0.11, 0.4)
  },
  fecha(s) {
    celesta(s, 0, 784, 0.11, 0.3)
  },
  revela(s) {
    guizos(s, 0, 4, 0.14, 0.1)
    ;[659, 784, 1047].forEach((f, k) => celesta(s, 0.16 + k * 0.1, f, 0.2, 0.9))
  },
  capitulo(s) {
    sino(s, 0, 392, 0.4)
    sino(s, 0.6, 523, 0.34)
    ;[784, 988, 1175, 1568].forEach((f, k) => celesta(s, 1.05 + k * 0.12, f, 0.18, 1))
  },
  pedido(s) {
    guizos(s, 0, 4, 0.34, 0.12)
  },
  vez(s) {
    celesta(s, 0, 784, 0.24)
    celesta(s, 0.13, 1047, 0.24)
  },
  solta(s) {
    s.chiado(0, 0.08, 0.45, 640, 'lowpass')
  },
  ping(s) {
    celesta(s, 0, 1319, 0.28, 0.9)
    guizo(s, 0, 0.12)
  },
  porta(s) {
    s.chiado(0, 0.4, 0.4, 480, 'bandpass', 2)
    guizos(s, 0.24, 3, 0.2, 0.1)
  },
  tique(s) {
    guizo(s, 0, 0.05)
  },
  toque(s) {
    celesta(s, 0, 1568, 0.07, 0.16)
  },
  combate(s) {
    guizos(s, 0, 10, 0.3, 0.085)
    ;[98, 98, 123, 98].forEach((f, k) => s.nota(f, k * 0.17, 0.16, 0.6, 'triangle', f * 0.8))
    s.acorde([196, 233, 294], 0.68, 0.8, 0.34, 'sawtooth', 0.03)
  },
  vitoria(s) {
    guizos(s, 0, 9, 0.2, 0.12)
    ;[523, 659, 784, 1047].forEach((f, k) => sino(s, k * 0.15, f, 0.24))
  },
  dano(s) {
    s.chiado(0, 0.12, 0.9, 1600, 'highpass')
    ;[2100, 2650, 3400].forEach((f, k) => s.nota(f, k * 0.025, 0.14, 0.14, 'sine', f * 0.85))
    s.nota(150, 0, 0.18, 0.5, 'triangle', 80)
  },
  cura(s) {
    ;[659, 784, 988, 1319].forEach((f, k) => celesta(s, k * 0.08, f, 0.15, 0.8))
  },
  nivel(s) {
    guizos(s, 0, 12, 0.2, 0.11)
    ;[392, 494, 587, 784, 988, 1175].forEach((f, k) => celesta(s, 0.25 + k * 0.1, f, 0.22, 1))
    sino(s, 0.95, 392, 0.36)
    s.acorde([392, 494, 587, 784], 1, 1.4, 0.22, 'triangle', 0.05)
  },
  queda(s) {
    ;[440, 392, 330, 294].forEach((f, k) => celesta(s, k * 0.34, f, 0.2, 1))
    s.chiado(1.2, 1.4, 0.4, 420, 'lowpass')
  },
  descanso(s) {
    s.acorde([196, 247, 294, 392], 0, 2.2, 0.2, 'sine', 0.24)
    ;[784, 659, 587].forEach((f, k) => celesta(s, 0.9 + k * 0.32, f, 0.09, 1.1))
  },
  mensagem(s) {
    guizos(s, 0, 2, 0.24, 0.1)
    celesta(s, 0.2, 1047, 0.2, 0.7)
  },
  salvou(s) {
    celesta(s, 0, 1568, 0.05, 0.22)
  },
}

export default sons
