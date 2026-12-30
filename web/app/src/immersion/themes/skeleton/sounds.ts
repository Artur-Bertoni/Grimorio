import type { Som } from '@/motion/sounds'
import type { Receita, Sintetizador } from '@/immersion/types'

/* ---------- PECAS ---------- */

function osso(s: Sintetizador, ini: number, f = 1100, vol = 0.4): void {
  s.nota(f, ini, 0.06, vol, 'triangle', f * 0.75)
  s.nota(f * 2.7, ini, 0.03, vol * 0.4, 'sine')
  s.chiado(ini, 0.02, vol * 0.7, f * 2, 'bandpass', 3)
}

function chocalho(s: Sintetizador, ini: number, n: number, vol: number, passo = 0.05): void {
  for (let k = 0; k < n; k++)
    osso(s, ini + k * passo + (k % 3) * 0.009, 760 + ((k * 331) % 780), vol * (1 - k / (n * 1.6)))
}

function xilofone(s: Sintetizador, ini: number, f: number, vol = 0.3): void {
  s.nota(f, ini, 0.32, vol, 'triangle')
  s.nota(f * 3, ini, 0.1, vol * 0.4, 'sine')
  s.chiado(ini, 0.015, vol, 3200, 'bandpass', 2)
}

function tampa(s: Sintetizador, ini: number, dur: number, vol: number): void {
  s.chiado(ini, dur, vol, 340, 'bandpass', 1.5)
  s.nota(62, ini, dur, vol * 0.6, 'sawtooth', 48)
}

/* ---------- RECEITAS ---------- */

const sons: Partial<Record<Som, Receita>> = {
  dado(s) {
    chocalho(s, 0, 11, 0.5, 0.052)
  },
  cai(s) {
    osso(s, 0, 620, 0.7)
    osso(s, 0.07, 940, 0.35)
  },
  max(s) {
    ;[392, 466, 587, 784].forEach((f, k) => xilofone(s, k * 0.08, f, 0.32))
    s.acorde([98, 147, 196, 233], 0.34, 1, 0.42, 'sawtooth', 0.03)
    chocalho(s, 0.5, 8, 0.2)
  },
  min(s) {
    chocalho(s, 0, 16, 0.55, 0.045)
    s.nota(123, 0.2, 0.9, 0.4, 'triangle', 58)
  },
  pagina(s) {
    s.chiado(0, 0.24, 0.55, 1500, 'bandpass', 1)
  },
  abre(s) {
    osso(s, 0, 880, 0.22)
    osso(s, 0.06, 1170, 0.18)
  },
  fecha(s) {
    osso(s, 0, 700, 0.24)
  },
  revela(s) {
    tampa(s, 0, 0.6, 0.45)
    xilofone(s, 0.5, 587, 0.24)
    xilofone(s, 0.6, 784, 0.2)
  },
  capitulo(s) {
    tampa(s, 0, 1.3, 0.55)
    ;[196, 233, 294, 277].forEach((f, k) => xilofone(s, 0.9 + k * 0.2, f, 0.3))
    s.nota(49, 0.9, 1.6, 0.5, 'sine')
  },
  pedido(s) {
    osso(s, 0, 990, 0.35)
    osso(s, 0.12, 990, 0.35)
    osso(s, 0.24, 990, 0.3)
  },
  vez(s) {
    xilofone(s, 0, 587, 0.24)
    xilofone(s, 0.12, 440, 0.24)
  },
  solta(s) {
    osso(s, 0, 560, 0.4)
  },
  ping(s) {
    xilofone(s, 0, 1175, 0.26)
  },
  porta(s) {
    tampa(s, 0, 0.8, 0.6)
    osso(s, 0.76, 320, 0.6)
  },
  tique(s) {
    osso(s, 0, 1500, 0.09)
  },
  toque(s) {
    osso(s, 0, 1300, 0.12)
  },
  combate(s) {
    for (let k = 0; k < 4; k++) s.nota(73, k * 0.17, 0.16, 0.75, 'sine', 44)
    chocalho(s, 0.1, 12, 0.35, 0.055)
    s.acorde([98, 104, 147], 0.55, 0.9, 0.35, 'sawtooth', 0.04)
  },
  vitoria(s) {
    ;[392, 494, 587, 784, 988].forEach((f, k) => xilofone(s, k * 0.1, f, 0.28))
    s.acorde([196, 247, 294, 392], 0.5, 0.9, 0.3, 'triangle', 0.05)
  },
  dano(s) {
    s.chiado(0, 0.09, 1, 1300, 'bandpass', 2)
    osso(s, 0.01, 420, 0.8)
    osso(s, 0.08, 640, 0.35)
  },
  cura(s) {
    ;[392, 494, 587].forEach((f, k) => xilofone(s, k * 0.09, f, 0.18))
  },
  nivel(s) {
    chocalho(s, 0, 10, 0.3, 0.05)
    ;[294, 349, 392, 466, 587, 784].forEach((f, k) => xilofone(s, 0.5 + k * 0.085, f, 0.27))
    s.acorde([98, 196, 294, 392], 1.05, 1.1, 0.38, 'sawtooth', 0.05)
  },
  queda(s) {
    chocalho(s, 0, 20, 0.45, 0.06)
    s.nota(98, 0.9, 1.9, 0.4, 'triangle', 49)
    tampa(s, 1.6, 0.9, 0.5)
  },
  descanso(s) {
    s.acorde([98, 147, 196], 0, 1.8, 0.28, 'sine', 0.2)
    xilofone(s, 0.8, 587, 0.08)
    xilofone(s, 1.15, 466, 0.07)
  },
  mensagem(s) {
    osso(s, 0, 820, 0.3)
    osso(s, 0.1, 820, 0.3)
    xilofone(s, 0.24, 784, 0.16)
  },
  salvou(s) {
    osso(s, 0, 1400, 0.07)
  },
}

export default sons
